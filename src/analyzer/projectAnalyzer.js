import fs from 'fs';
import path from 'path';
import { globSync } from 'glob';
import chalk from 'chalk';

export async function runAnalysis(rootDir) {
  const packageJsons = globSync('**/package.json', {
    cwd: rootDir,
    ignore: ['**/node_modules/**', '**/dist/**', '**/build/**'],
    absolute: true
  });

  if (packageJsons.length === 0) {
    console.log(chalk.red('❌ No package.json found in the directory!'));
    return null;
  }

  let frontendPath = null;
  let backendPath = null;
  let isTypeScript = false;

  // 1. Identify Frontend and Backend
  for (const pkgPath of packageJsons) {
    const pkgContent = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
    const dir = path.dirname(pkgPath);
    const deps = { ...pkgContent.dependencies, ...pkgContent.devDependencies };

    const isFe = deps['react'] || deps['next'] || deps['vite'] || deps['vue'] || deps['svelte'];
    const isBe = deps['express'] || deps['mongoose'] || deps['koa'] || deps['fastify'] || deps['mongodb'];

    if (isFe && !frontendPath) {
      frontendPath = dir;
    } else if (isBe && !backendPath) {
      backendPath = dir;
    }

    // Check if typescript is installed in either folder
    if (deps['typescript']) {
      isTypeScript = true;
    }
  }

  // Fallback check for tsconfig.json to detect TypeScript
  const tsconfigs = globSync('**/tsconfig.json', {
    cwd: rootDir,
    ignore: ['**/node_modules/**'],
    absolute: true
  });
  if (tsconfigs.length > 0) {
    isTypeScript = true;
  }

  // Sibling detection disabled to prevent scanning unrelated sibling folders outside the workspace
  /*
  if (frontendPath && !backendPath) {
    // Try to find a sibling server folder
    const parentDir = path.dirname(frontendPath);
    const siblings = fs.readdirSync(parentDir);
    for (const sib of siblings) {
      const fullPath = path.join(parentDir, sib);
      if (fs.statSync(fullPath).isDirectory() && sib.toLowerCase().includes('server') || sib.toLowerCase().includes('backend')) {
        backendPath = fullPath;
        break;
      }
    }
  }
  */

  console.log(chalk.green(`✓ Found Frontend: ${frontendPath ? chalk.bold(path.relative(rootDir, frontendPath)) : chalk.yellow('Not Found')}`));
  console.log(chalk.green(`✓ Found Backend: ${backendPath ? chalk.bold(path.relative(rootDir, backendPath)) : chalk.yellow('Not Found')}`));
  console.log(chalk.green(`✓ TypeScript Support: ${isTypeScript ? chalk.bold.blue('Yes') : chalk.bold.yellow('No')}`));

  // If neither found, we can't analyze a MERN app
  if (!frontendPath && !backendPath) {
    console.log(chalk.red('❌ Could not classify frontend or backend.'));
    return null;
  }

  // 2. Scan Backend components (Middlewares, Schemas, API endpoints, Env vars)
  const backendStats = {
    endpoints: [],
    middlewares: [],
    schemas: [],
    envVars: [],
    missingEnvVars: []
  };

  if (backendPath) {
    const backendFiles = globSync('**/*.{js,ts}', {
      cwd: backendPath,
      ignore: ['**/node_modules/**', '**/dist/**', '**/build/**', '**/tests/**', '**/coverage/**'],
      absolute: true
    });

    // Check backend env variables
    let envConfig = {};
    const envPath = path.join(backendPath, '.env');
    if (fs.existsSync(envPath)) {
      const envContent = fs.readFileSync(envPath, 'utf8');
      envContent.split('\n').forEach(line => {
        const parts = line.split('=');
        if (parts.length >= 2) {
          envConfig[parts[0].trim()] = parts[1].trim();
        }
      });
    }

    for (const filePath of backendFiles) {
      const content = fs.readFileSync(filePath, 'utf8');
      const relPath = path.relative(backendPath, filePath);

      // Detect env vars (process.env.VARIABLE_NAME)
      const envRegex = /process\.env\.([a-zA-Z0-9_]+)/g;
      let match;
      while ((match = envRegex.exec(content)) !== null) {
        const envVar = match[1];
        if (!backendStats.envVars.includes(envVar)) {
          backendStats.envVars.push(envVar);
          // Check if it is missing in the actual .env
          if (!envConfig[envVar] && envVar !== 'NODE_ENV' && envVar !== 'PORT') {
            backendStats.missingEnvVars.push(envVar);
          }
        }
      }

      // Detect Middlewares
      if (relPath.includes('middleware') || filePath.toLowerCase().includes('middleware')) {
        const name = path.basename(filePath);
        backendStats.middlewares.push({ name, path: relPath });
      }

      // Detect Mongoose Schemas
      if (content.includes('mongoose.Schema') || content.includes('new Schema') || relPath.includes('models/')) {
        const name = path.basename(filePath);
        backendStats.schemas.push({ name, path: relPath });
      }

      // Detect Endpoints (Routes)
      // Look for express router patterns like router.get('/path', ...) or app.post('/path', ...)
      const routeRegex = /(router|app)\.(get|post|put|delete|patch)\s*\(\s*['"`]([^'"`]+)['"`]/g;
      let routeMatch;
      while ((routeMatch = routeRegex.exec(content)) !== null) {
        const method = routeMatch[2].toUpperCase();
        const routePath = routeMatch[3];
        // Avoid duplicates
        if (!backendStats.endpoints.some(e => e.method === method && e.path === routePath)) {
          backendStats.endpoints.push({ method, path: routePath, file: relPath });
        }
      }
    }
  }

  // 3. Scan Frontend components (React Components, Custom Hooks)
  const frontendStats = {
    components: [],
    hooks: []
  };

  if (frontendPath) {
    const frontendFiles = globSync('**/*.{js,jsx,ts,tsx}', {
      cwd: frontendPath,
      ignore: ['**/node_modules/**', '**/dist/**', '**/build/**', '**/tests/**', '**/coverage/**'],
      absolute: true
    });

    for (const filePath of frontendFiles) {
      const content = fs.readFileSync(filePath, 'utf8');
      const relPath = path.relative(frontendPath, filePath);
      const fileName = path.basename(filePath);

      // Detect Custom Hooks (starts with 'use', camelCase)
      if (fileName.startsWith('use') && (fileName.endsWith('.js') || fileName.endsWith('.ts'))) {
        frontendStats.hooks.push({ name: fileName, path: relPath });
      }

      // Detect React components
      // Very basic heuristic: capital letter start, jsx/tsx extension, or imports react/defines component
      const isCapitalized = /^[A-Z]/.test(fileName);
      const isReactComponent = isCapitalized && 
        (fileName.endsWith('.jsx') || fileName.endsWith('.tsx') || content.includes('export default') || content.includes('import React')) &&
        !fileName.includes('.stories.') && 
        !fileName.includes('.test.') && 
        !fileName.includes('.spec.');
      
      if (isReactComponent && !relPath.includes('node_modules')) {
        frontendStats.components.push({ name: fileName, path: relPath });
      }
    }
  }

  // Print results
  console.log(chalk.blue(`\n📊 Scanned Project Stats:`));
  console.log(chalk.gray(`- Backend: Found ${chalk.bold(backendStats.endpoints.length)} endpoints, ${chalk.bold(backendStats.middlewares.length)} middlewares, ${chalk.bold(backendStats.schemas.length)} schemas.`));
  console.log(chalk.gray(`- Frontend: Found ${chalk.bold(frontendStats.components.length)} components, ${chalk.bold(frontendStats.hooks.length)} hooks.`));
  
  if (backendStats.missingEnvVars.length > 0) {
    console.log(chalk.yellow(`\n🛡️ Environmental Scan & Diagnostics:`));
    for (const envVar of backendStats.missingEnvVars) {
      console.log(chalk.yellow(`⚠️  Missing env variable: ${chalk.bold(envVar)}`));
    }
    console.log(chalk.gray(`👉 Please configure these in your .env before running tests.`));
  } else {
    console.log(chalk.green(`\n🛡️ Environmental Scan: All env variables are satisfied.`));
  }

  return {
    config: {
      projectType: 'MERN',
      isTypeScript,
      frontend: {
        path: frontendPath ? (path.relative(rootDir, frontendPath) || ".") : null,
        components: frontendStats.components,
        hooks: frontendStats.hooks
      },
      backend: {
        path: backendPath ? (path.relative(rootDir, backendPath) || ".") : null,
        endpoints: backendStats.endpoints,
        middlewares: backendStats.middlewares,
        schemas: backendStats.schemas,
        envVars: backendStats.envVars,
        missingEnvVars: backendStats.missingEnvVars
      }
    },
    rawStats: {
      backend: backendStats,
      frontend: frontendStats
    }
  };
}
