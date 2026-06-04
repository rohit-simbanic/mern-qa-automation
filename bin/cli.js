#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import fs from 'fs';
import path from 'path';
import { runAnalysis } from '../src/analyzer/projectAnalyzer.js';
import { generateSurface } from '../src/generator/surfaceGenerator.js';
import { startDashboard } from '../src/dashboard/server.js';
import { runTests } from '../src/runner/testRunner.js';
import { killProcessOnPort } from '../src/diagnostics/preflightChecks.js';

const program = new Command();

program
  .name('mern-qa')
  .description('Automated Testing Framework for MERN & React applications')
  .version('1.0.0');

// Init Command
program
  .command('init')
  .description('Analyze the MERN project and generate configuration and testing surface')
  .option('-y, --yes', 'Automatically confirm and generate test surface without prompting')
  .action(async (options) => {
    console.log(chalk.blue.bold('\n🔍 Analyzing MERN project directory...'));
    const analysis = await runAnalysis(process.cwd());
    
    if (!analysis) {
      console.log(chalk.red('\n❌ Analysis failed or directory is invalid.'));
      process.exit(1);
    }

    // Save configuration
    const configPath = path.join(process.cwd(), 'mern-qa.json');
    fs.writeFileSync(configPath, JSON.stringify(analysis.config, null, 2));
    console.log(chalk.green(`\n💾 Saved configuration to ${chalk.bold('mern-qa.json')}`));

    // If --yes option is provided, generate immediately
    if (options.yes) {
      console.log(chalk.yellow('\n⚡ Automatically generating test surface...'));
      await generateSurface(process.cwd(), analysis.config);
      console.log(chalk.green.bold('\n🎉 Test surface generated successfully! Run `npx mern-qa ui` to open dashboard.'));
      process.exit(0);
    }

    // Otherwise prompt
    console.log(chalk.cyan(`\n? Do you want to generate the test surface? (Y/n)`));
    process.stdin.once('data', async (data) => {
      const input = data.toString().trim().toLowerCase();
      if (input === '' || input === 'y' || input === 'yes') {
        console.log(chalk.yellow('\n⚡ Generating test surface...'));
        await generateSurface(process.cwd(), analysis.config);
        console.log(chalk.green.bold('\n🎉 Test surface generated successfully!'));
        console.log(chalk.blue(`👉 Run ${chalk.bold('npx mern-qa ui')} to open the Web Dashboard.`));
        console.log(chalk.blue(`👉 Run ${chalk.bold('npx mern-qa run')} to execute tests in CLI.`));
      } else {
        console.log(chalk.yellow('\n⚠️ Cancelled surface generation. You can always run it later with `npx mern-qa init --yes`.'));
      }
      process.exit(0);
    });
  });

// UI Dashboard Command
program
  .command('ui')
  .description('Start the Local Web Dashboard')
  .option('-p, --port <number>', 'Port to run the dashboard on', '9000')
  .action(async (options) => {
    const port = parseInt(options.port, 10);
    console.log(chalk.blue.bold('\n🚀 Starting Local Web Dashboard server...'));
    await startDashboard(port);
  });

// Run Command
program
  .command('run')
  .description('Run automated tests')
  .option('--only <type>', 'Type of tests to run (unit, api, e2e, security, load)')
  .action(async (options) => {
    console.log(chalk.blue.bold('\n🏃 Initiating Test Runner...'));
    await runTests(process.cwd(), options.only);
  });

// Utility command to kill process on port
program
  .command('kill-port <port>')
  .description('Kill process occupied on the specified port')
  .action(async (port) => {
    const portNum = parseInt(port, 10);
    const result = await killProcessOnPort(portNum);
    if (result) {
      console.log(chalk.green(`Successfully killed process on port ${portNum}`));
    } else {
      console.log(chalk.red(`No active process found or failed to kill process on port ${portNum}`));
    }
    process.exit(0);
  });

program.parse(process.argv);
