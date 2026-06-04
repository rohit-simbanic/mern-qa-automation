import express from 'express';
import { WebSocketServer } from 'ws';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import chalk from 'chalk';

import { runAnalysis } from '../analyzer/projectAnalyzer.js';
import { generateSurface } from '../generator/surfaceGenerator.js';
import { runTests } from '../runner/testRunner.js';
import { isPortFree, checkMongoDBConnection } from '../diagnostics/preflightChecks.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function startDashboard(port = 9000) {
  return new Promise((resolve) => {
    const app = express();
    const server = http.createServer(app);
    const wss = new WebSocketServer({ server });

    app.use(express.json());
    app.use(express.static(path.join(__dirname, 'public')));

    // Status Check API
    app.get('/api/project-status', async (req, res) => {
      const rootDir = process.cwd();
      const configPath = path.join(rootDir, 'mern-qa.json');
      const hasConfig = fs.existsSync(configPath);
      let config = null;

      if (hasConfig) {
        config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
      }

      // Check system ports & MongoDB
      const isMongoRunning = await checkMongoDBConnection(27017);
      const isFePortFree = await isPortFree(3000);
      const isBePortFree = await isPortFree(5000);

      res.json({
        hasConfig,
        config,
        services: {
          mongo: isMongoRunning ? 'online' : 'offline',
          frontendPort: isFePortFree ? 'free' : 'busy',
          backendPort: isBePortFree ? 'free' : 'busy'
        }
      });
    });

    // Run Analysis API
    app.post('/api/analyze', async (req, res) => {
      console.log(chalk.blue('Dashboard triggered project analysis...'));
      const analysis = await runAnalysis(process.cwd());
      if (analysis) {
        fs.writeFileSync(path.join(process.cwd(), 'mern-qa.json'), JSON.stringify(analysis.config, null, 2));
        res.json({ success: true, config: analysis.config });
      } else {
        res.status(500).json({ success: false, error: 'Analysis failed' });
      }
    });

    // Generate Surface API
    app.post('/api/generate-surface', async (req, res) => {
      const configPath = path.join(process.cwd(), 'mern-qa.json');
      if (!fs.existsSync(configPath)) {
        return res.status(400).json({ success: false, error: 'No config found. Run analysis first.' });
      }
      
      const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
      console.log(chalk.blue('Dashboard triggered test surface generation...'));
      await generateSurface(process.cwd(), config);
      res.json({ success: true });
    });

    // WebSocket test runner routing
    wss.on('connection', (ws) => {
      console.log(chalk.green('Dashboard Web client connected to WebSocket.'));

      ws.on('message', async (message) => {
        try {
          const parsed = JSON.parse(message);
          if (parsed.action === 'run-tests') {
            const type = parsed.type === 'all' ? null : parsed.type;
            ws.send(JSON.stringify({ type: 'status', message: '⚡ Starting test suite executor...', status: 'info' }));
            
            // Run tests and stream logs directly to socket
            await runTests(process.cwd(), type, ws);
          }
        } catch (e) {
          ws.send(JSON.stringify({ type: 'status', message: `❌ Socket Error: ${e.message}`, status: 'error' }));
        }
      });

      ws.on('close', () => {
        console.log(chalk.yellow('Dashboard Web client disconnected.'));
      });
    });

    server.listen(port, () => {
      console.log(chalk.green.bold(`\n💻 Local Web Dashboard is running!`));
      console.log(chalk.cyan.bold(`👉 Open your browser at: `) + chalk.underline.white.bold(`http://localhost:${port}`));
      console.log(chalk.gray(`Press Ctrl+C to terminate dashboard server.\n`));
      resolve(server);
    });
  });
}
