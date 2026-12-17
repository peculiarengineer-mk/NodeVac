#!/usr/bin/env node

import yargs from 'yargs';
import { hideBin } from 'yargs/helpers';
import chalk from 'chalk';
import ora from 'ora';
import { ServiceFactory } from '../core/factories/ServiceFactory';
import { 
  formatBytes, 
  formatDuration, 
  sortResults,
  createPatternFromExtensions,
  createIgnorePatterns,
  getCommonPatterns
} from './utils';
import { FilterOptions, ScanResult } from './types';

const argv = yargs(hideBin(process.argv))
  .command('scan [path]', 'Scan filesystem with patterns', {
    path: {
      describe: 'Base path to scan',
      type: 'string',
      default: process.cwd()
    },
    pattern: {
      describe: 'Glob patterns to match',
      type: 'array',
      alias: 'p',
      default: ['**/*']
    },
    ignore: {
      describe: 'Patterns to ignore',
      type: 'array',
      alias: 'i',
      default: []
    },
    type: {
      describe: 'Predefined pattern type',
      type: 'string',
      choices: Object.keys(getCommonPatterns()),
      alias: 't'
    },
    ext: {
      describe: 'File extensions to scan',
      type: 'array',
      alias: 'e'
    },
    deep: {
      describe: 'Maximum depth to scan',
      type: 'number',
      alias: 'd'
    },
    'only-files': {
      describe: 'Only scan files',
      type: 'boolean',
      default: false
    },
    'only-dirs': {
      describe: 'Only scan directories',
      type: 'boolean',
      default: false
    },
    'show-hidden': {
      describe: 'Include hidden files',
      type: 'boolean',
      default: false
    },
    'min-size': {
      describe: 'Minimum file size in bytes',
      type: 'number'
    },
    'max-size': {
      describe: 'Maximum file size in bytes',
      type: 'number'
    },
    sort: {
      describe: 'Sort results by',
      type: 'string',
      choices: ['name', 'size', 'modified', 'created', 'extension'],
      default: 'name'
    },
    limit: {
      describe: 'Limit number of results',
      type: 'number',
      alias: 'l'
    },
    stats: {
      describe: 'Show statistics',
      type: 'boolean',
      default: false,
      alias: 's'
    },
    json: {
      describe: 'Output as JSON',
      type: 'boolean',
      default: false,
      alias: 'j'
    },
    verbose: {
      describe: 'Verbose output',
      type: 'boolean',
      default: false,
      alias: 'v'
    }
  })
  .command('find-duplicates [path]', 'Find duplicate files by size', {
    path: {
      describe: 'Base path to scan',
      type: 'string',
      default: process.cwd()
    }
  })
  .command('analyze [path]', 'Analyze directory structure', {
    path: {
      describe: 'Base path to analyze',
      type: 'string',
      default: process.cwd()
    }
  })
  .help()
  .alias('help', 'h')
  .version()
  .alias('version', 'V')
  .argv as any;

async function main() {
  const command = argv._[0] || 'scan';
  
  switch (command) {
    case 'scan':
      await scanCommand(argv);
      break;
    case 'find-duplicates':
      await findDuplicatesCommand(argv);
      break;
    case 'analyze':
      await analyzeCommand(argv);
      break;
    default:
      await scanCommand(argv);
  }
}

async function scanCommand(args: any) {
  const spinner = ora('Initializing scanner...').start();
  
  try {
    let patterns = args.pattern as string[];
    
    if (args.type) {
      patterns = getCommonPatterns()[args.type];
    } else if (args.ext) {
      patterns = createPatternFromExtensions(args.ext);
    }
    
    const ignorePatterns = args.ignore.length > 0 
      ? createIgnorePatterns(args.ignore)
      : createIgnorePatterns([]);
    
    // Use ServiceFactory to get Scanner service
    const serviceFactory = ServiceFactory.getInstance({
      basePath: args.path,
      scanner: {
        // Pass configuration through service factory
      }
    });
    const scannerService = serviceFactory.getScanner();
    
    spinner.text = 'Scanning filesystem...';
    
    const results = await scannerService.scan(patterns, (progress) => {
      if (progress.percentage > 0) {
        spinner.text = `Scanning: ${progress.percentage.toFixed(1)}% complete`;
      }
    });
    
    spinner.succeed(`Scan complete! Found ${results.length} items`);
    
    let filtered = results;
    
    const filterOptions: FilterOptions = {};
    if (args['min-size']) filterOptions.minSize = args['min-size'];
    if (args['max-size']) filterOptions.maxSize = args['max-size'];
    if (!args['show-hidden']) filterOptions.excludeHidden = true;
    
    if (Object.keys(filterOptions).length > 0) {
      filtered = await scannerService.filter(results, filterOptions);
      if (filtered.length !== results.length) {
        console.log(chalk.yellow(`Filtered to ${filtered.length} items`));
      }
    }
    
    const sorted = sortResults(filtered, args.sort, true);
    const limited = args.limit ? sorted.slice(0, args.limit) : sorted;
    
    if (args.json) {
      console.log(JSON.stringify(limited, null, 2));
    } else {
      displayResults(limited, args.verbose);
    }
    
    if (args.stats) {
      await displayStats(scannerService, filtered);
    }
    
  } catch (error) {
    spinner.fail(`Error: ${error}`);
    process.exit(1);
  }
}

async function findDuplicatesCommand(args: any) {
  const spinner = ora('Scanning for duplicates...').start();
  
  try {
    const serviceFactory = ServiceFactory.getInstance({
      basePath: args.path
    });
    const scannerService = serviceFactory.getScanner();
    
    const results = await scannerService.scan(['**/*']);
    spinner.text = 'Analyzing duplicates...';
    
    const duplicates = await scannerService.findDuplicates(results);
    spinner.succeed(`Found ${duplicates.size} groups of potential duplicates`);
    
    for (const [key, files] of duplicates) {
      const size = files[0].size || 0;
      console.log(chalk.yellow(`\nPotential duplicates (${formatBytes(size)}):`));
      for (const file of files) {
        console.log(`  ${chalk.gray('→')} ${file.path}`);
      }
    }
    
    const totalWasted = Array.from(duplicates.values())
      .reduce((acc, files) => {
        const size = files[0].size || 0;
        return acc + (size * (files.length - 1));
      }, 0);
    
    console.log(chalk.red(`\nTotal wasted space: ${formatBytes(totalWasted)}`));
    
  } catch (error) {
    spinner.fail(`Error: ${error}`);
    process.exit(1);
  }
}

async function analyzeCommand(args: any) {
  const spinner = ora('Analyzing directory structure...').start();
  
  try {
    const serviceFactory = ServiceFactory.getInstance({
      basePath: args.path
    });
    const scannerService = serviceFactory.getScanner();
    
    const results = await scannerService.scan(['**/*']);
    spinner.succeed('Analysis complete!');
    
    const stats = await scannerService.getStats(results);
    const files = results.filter(r => r.isFile);
    const dirs = results.filter(r => r.isDirectory);
    
    console.log(chalk.bold('\n📊 Directory Analysis:'));
    console.log(chalk.gray('─'.repeat(50)));
    
    console.log(`${chalk.cyan('Total Items:')} ${results.length}`);
    console.log(`  ${chalk.green('Files:')} ${files.length}`);
    console.log(`  ${chalk.blue('Directories:')} ${dirs.length}`);
    
    console.log(`\n${chalk.cyan('Size Statistics:')}`);
    console.log(`  ${chalk.gray('Total:')} ${formatBytes(stats.totalSize)}`);
    console.log(`  ${chalk.gray('Average:')} ${formatBytes(stats.averageSize)}`);
    
    if (stats.largestFile) {
      console.log(`  ${chalk.gray('Largest:')} ${stats.largestFile.name} (${formatBytes(stats.largestFile.size || 0)})`);
    }
    
    if (stats.smallestFile) {
      console.log(`  ${chalk.gray('Smallest:')} ${stats.smallestFile.name} (${formatBytes(stats.smallestFile.size || 0)})`);
    }
    
    console.log(`\n${chalk.cyan('File Types:')}`);
    const sortedExtensions = Array.from(stats.filesByExtension.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);
    
    for (const [ext, count] of sortedExtensions) {
      const percentage = ((count / files.length) * 100).toFixed(1);
      console.log(`  ${chalk.gray(ext.padEnd(10))} ${count.toString().padStart(5)} files (${percentage}%)`);
    }
    
    console.log(`\n${chalk.cyan('Depth Distribution:')}`);
    const sortedDepths = Array.from(stats.depthDistribution.entries())
      .sort((a, b) => a[0] - b[0]);
    
    for (const [depth, count] of sortedDepths) {
      const bar = '█'.repeat(Math.ceil((count / results.length) * 50));
      console.log(`  ${chalk.gray(`Level ${depth}:`.padEnd(10))} ${bar} ${count}`);
    }
    
  } catch (error) {
    spinner.fail(`Error: ${error}`);
    process.exit(1);
  }
}

function displayResults(results: ScanResult[], verbose: boolean) {
  if (results.length === 0) {
    console.log(chalk.yellow('No results found'));
    return;
  }
  
  console.log(chalk.bold(`\n📁 Scan Results:\n`));
  
  for (const result of results) {
    const icon = result.isDirectory ? '📁' : '📄';
    const size = result.isFile && result.size ? chalk.gray(`(${formatBytes(result.size)})`) : '';
    
    if (verbose) {
      console.log(`${icon} ${result.path} ${size}`);
      if (result.modified) {
        console.log(`   ${chalk.gray('Modified:')} ${result.modified.toLocaleString()}`);
      }
    } else {
      console.log(`${icon} ${result.name} ${size}`);
    }
  }
}

async function displayStats(scannerService: any, results: ScanResult[]) {
  const stats = await scannerService.getStats(results);
  
  console.log(chalk.bold('\n📈 Statistics:'));
  console.log(chalk.gray('─'.repeat(30)));
  console.log(`Total Size: ${formatBytes(stats.totalSize)}`);
  console.log(`Files: ${results.filter(r => r.isFile).length}`);
  console.log(`Directories: ${results.filter(r => r.isDirectory).length}`);
  
  if (stats.filesByExtension.size > 0) {
    console.log('\nTop Extensions:');
    const sorted = Array.from(stats.filesByExtension.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    
    for (const [ext, count] of sorted) {
      console.log(`  ${ext}: ${count} files`);
    }
  }
}

main().catch(error => {
  console.error(chalk.red(`Fatal error: ${error}`));
  process.exit(1);
});