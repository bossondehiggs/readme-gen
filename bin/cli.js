#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import ora from 'ora';
import fs from 'fs';
import path from 'path';
import { analyzeProject, generateReadme } from '../lib/analyzer.js';
import { cloneGitHubRepo, isGitHubUrl, cleanupTemp } from '../lib/github.js';

const EXIT_CODES = {
  SUCCESS: 0,
  ERROR: 1,
  INVALID_INPUT: 2,
  UNSUPPORTED: 3,
  NETWORK_ERROR: 4
};

const program = new Command();

program
  .name('readme-gen')
  .description('AI-powered CLI that analyzes codebases and generates professional README files')
  .version('1.0.0')
  .argument('<path>', 'Local directory path or GitHub repository URL')
  .option('-o, --output <file>', 'Output file path', 'README.md')
  .option('--overwrite', 'Overwrite existing README without prompting', false)
  .option('--dry-run', 'Preview generated README without writing to file', false)
  .option('--format <type>', 'Output format: markdown, html', 'markdown')
  .action(async (inputPath, options) => {
    const spinner = ora('Analyzing project...').start();
    let tempDir = null;
    
    try {
      let projectPath = inputPath;
      
      // Handle GitHub URLs
      if (isGitHubUrl(inputPath)) {
        spinner.text = 'Cloning GitHub repository...';
        try {
          tempDir = await cloneGitHubRepo(inputPath);
          projectPath = tempDir;
        } catch (err) {
          spinner.fail(chalk.red('Failed to clone repository'));
          console.error(chalk.yellow(err.message));
          process.exit(EXIT_CODES.NETWORK_ERROR);
        }
      }
      
      // Validate path exists
      if (!fs.existsSync(projectPath)) {
        spinner.fail(chalk.red(`Path does not exist: ${projectPath}`));
        process.exit(EXIT_CODES.INVALID_INPUT);
      }
      
      // Check if it's a directory
      const stats = fs.statSync(projectPath);
      if (!stats.isDirectory()) {
        spinner.fail(chalk.red('Path must be a directory'));
        process.exit(EXIT_CODES.INVALID_INPUT);
      }
      
      // Analyze the project
      spinner.text = 'Detecting languages and dependencies...';
      const analysis = await analyzeProject(projectPath);
      
      if (!analysis.languages.length) {
        spinner.warn(chalk.yellow('No recognized programming languages detected'));
      }
      
      // Generate README
      spinner.text = 'Generating README...';
      const readme = generateReadme(analysis, inputPath);
      
      // Dry run - just print
      if (options.dryRun) {
        spinner.succeed(chalk.green('README generated (dry run)'));
        console.log('\n' + chalk.dim('─'.repeat(60)) + '\n');
        console.log(readme);
        console.log('\n' + chalk.dim('─'.repeat(60)));
        if (tempDir) cleanupTemp(tempDir);
        process.exit(EXIT_CODES.SUCCESS);
      }
      
      // Determine output path
      const outputPath = path.isAbsolute(options.output) 
        ? options.output 
        : path.join(process.cwd(), options.output);
      
      // Check if file exists
      if (fs.existsSync(outputPath) && !options.overwrite) {
        spinner.warn(chalk.yellow(`File exists: ${outputPath}`));
        console.log(chalk.dim('Use --overwrite to replace existing file'));
        if (tempDir) cleanupTemp(tempDir);
        process.exit(EXIT_CODES.ERROR);
      }
      
      // Write file
      fs.writeFileSync(outputPath, readme, 'utf8');
      spinner.succeed(chalk.green(`README generated: ${outputPath}`));
      
      // Print summary
      console.log('\n' + chalk.bold('📊 Analysis Summary:'));
      console.log(chalk.dim('  Languages: ') + analysis.languages.join(', '));
      console.log(chalk.dim('  Files analyzed: ') + analysis.fileCount);
      console.log(chalk.dim('  Dependencies: ') + analysis.dependencyCount);
      
      if (tempDir) cleanupTemp(tempDir);
      process.exit(EXIT_CODES.SUCCESS);
      
    } catch (err) {
      spinner.fail(chalk.red('Error generating README'));
      console.error(chalk.red(err.message));
      if (tempDir) cleanupTemp(tempDir);
      process.exit(EXIT_CODES.ERROR);
    }
  });

program.parse();
