#!/usr/bin/env node

import yargs from 'yargs';
import { hideBin } from 'yargs/helpers';
import chalk from 'chalk';
import ora from 'ora';
import inquirer from 'inquirer';
import { DeletionAgent } from './DeletionAgent';
import { SafetyManager } from './SafetyManager';
import { RecoveryManager } from './RecoveryManager';
import { DeletionTarget } from './types';
import path from 'path';

const agent = new DeletionAgent();
const recovery = new RecoveryManager();

const argv = yargs(hideBin(process.argv))
  .command('delete [paths..]', 'Delete files or directories safely', {
    paths: {
      describe: 'Paths to delete',
      type: 'array',
      demandOption: true
    },
    'dry-run': {
      describe: 'Show what would be deleted without deleting',
      type: 'boolean',
      default: false,
      alias: 'd'
    },
    force: {
      describe: 'Force deletion without confirmation',
      type: 'boolean',
      default: false,
      alias: 'f'
    },
    recursive: {
      describe: 'Delete directories recursively',
      type: 'boolean',
      default: false,
      alias: 'r'
    },
    pattern: {
      describe: 'Use glob pattern for deletion',
      type: 'string',
      alias: 'p'
    },
    interactive: {
      describe: 'Confirm each deletion',
      type: 'boolean',
      default: false,
      alias: 'i'
    }
  })
  .command('recover [path]', 'Recover deleted files from trash', {
    path: {
      describe: 'Original path of deleted file',
      type: 'string',
      demandOption: true
    },
    all: {
      describe: 'Show all recoverable files',
      type: 'boolean',
      default: false
    }
  })
  .command('cleanup [directory]', 'Clean up old or large files', {
    directory: {
      describe: 'Directory to clean',
      type: 'string',
      default: process.cwd()
    },
    'older-than': {
      describe: 'Delete files older than N days',
      type: 'number',
      alias: 'o'
    },
    'larger-than': {
      describe: 'Delete files larger than N MB',
      type: 'number',
      alias: 'l'
    },
    duplicates: {
      describe: 'Remove duplicate files',
      type: 'boolean',
      default: false
    },
    'keep-strategy': {
      describe: 'Strategy for keeping duplicates',
      type: 'string',
      choices: ['newest', 'oldest', 'largest', 'smallest'],
      default: 'newest'
    }
  })
  .command('empty-trash', 'Empty the system trash/recycle bin')
  .command('history', 'Show deletion history')
  .command('stats', 'Show deletion statistics')
  .help()
  .alias('help', 'h')
  .version()
  .alias('version', 'v')
  .argv as any;

async function main() {
  const command = argv._[0];

  switch (command) {
    case 'delete':
      await deleteCommand(argv);
      break;
    case 'recover':
      await recoverCommand(argv);
      break;
    case 'cleanup':
      await cleanupCommand(argv);
      break;
    case 'empty-trash':
      await emptyTrashCommand();
      break;
    case 'history':
      await historyCommand();
      break;
    case 'stats':
      await statsCommand();
      break;
    default:
      console.log(chalk.yellow('No command specified. Use --help for usage information.'));
  }
}

async function deleteCommand(args: any) {
  const spinner = ora('Preparing deletion...').start();

  try {
    let paths: string[] = args.paths || [];

    // Handle pattern-based deletion
    if (args.pattern) {
      spinner.text = 'Scanning with pattern...';
      const batch = await agent.deleteWithPattern(
        args.pattern,
        process.cwd(),
        {
          dryRun: args['dry-run'],
          force: args.force,
          recursive: args.recursive
        }
      );
      
      displayBatchResults(batch, args['dry-run']);
      spinner.succeed('Operation complete');
      return;
    }

    // Validate paths
    const validPaths: string[] = [];
    for (const p of paths) {
      const validation = SafetyManager.validatePath(p);
      if (validation.valid) {
        validPaths.push(p);
      } else {
        spinner.warn(`Skipped ${p}: ${validation.reason}`);
      }
    }

    if (validPaths.length === 0) {
      spinner.fail('No valid paths to delete');
      return;
    }

    // Perform safety checks
    spinner.text = 'Performing safety checks...';
    const targets = await agent['identifyTargets'](validPaths, { recursive: args.recursive });
    const safetyChecks = await Promise.all(
      targets.map(t => SafetyManager.assessSafety(t))
    );

    // Display safety report
    spinner.stop();
    console.log(SafetyManager.generateSafetyReport(safetyChecks));

    // Handle interactive mode
    if (args.interactive && !args['dry-run']) {
      const toDelete = await interactiveSelection(targets, safetyChecks);
      if (toDelete.length === 0) {
        console.log(chalk.yellow('No files selected for deletion'));
        return;
      }
      paths = toDelete;
    }

    // Confirm deletion if not forced
    if (!args.force && !args['dry-run'] && !args.interactive) {
      const confirm = await confirmDeletion(targets);
      if (!confirm) {
        console.log(chalk.yellow('Deletion cancelled'));
        return;
      }
    }

    // Execute deletion
    spinner.start('Deleting files...');
    const batch = await agent.delete(
      paths,
      {
        dryRun: args['dry-run'],
        force: args.force,
        recursive: args.recursive,
        verbose: true
      },
      (current, total, item) => {
        spinner.text = `Deleting ${current}/${total}: ${path.basename(item)}`;
      }
    );

    spinner.succeed('Deletion complete');
    displayBatchResults(batch, args['dry-run']);

    // Track deletions for recovery
    if (!args['dry-run']) {
      for (const result of batch.results) {
        if (result.success) {
          await recovery.trackDeletion(result.path, result);
        }
      }
    }

  } catch (error) {
    spinner.fail(`Error: ${error}`);
    process.exit(1);
  }
}

async function recoverCommand(args: any) {
  const spinner = ora('Checking recovery options...').start();

  try {
    if (args.all) {
      spinner.stop();
      const recoverable = await recovery.listRecoverable();
      
      if (recoverable.length === 0) {
        console.log(chalk.yellow('No recoverable items found'));
        return;
      }

      console.log(chalk.bold('\n♻️  Recoverable Items:\n'));
      recoverable.forEach((info, index) => {
        console.log(`${index + 1}. ${info.originalPath}`);
        console.log(`   Deleted: ${info.deletedAt.toLocaleString()}`);
        console.log(`   Size: ${formatSize(info.size)}`);
        if (info.expiresAt) {
          console.log(`   Expires: ${info.expiresAt.toLocaleString()}`);
        }
        console.log();
      });

      const { indices } = await inquirer.prompt([
        {
          type: 'input',
          name: 'indices',
          message: 'Enter item numbers to recover (comma-separated):',
          validate: (input) => {
            if (!input) return 'Please enter at least one number';
            return true;
          }
        }
      ]);

      const selected = indices.split(',').map((i: string) => parseInt(i.trim()) - 1);
      const toRecover = selected
        .filter((i: number) => i >= 0 && i < recoverable.length)
        .map((i: number) => recoverable[i].originalPath);

      if (toRecover.length > 0) {
        spinner.start('Recovering files...');
        const results = await recovery.recoverMultiple(toRecover);
        spinner.succeed('Recovery complete');

        for (const [path, success] of results) {
          if (success) {
            console.log(chalk.green(`✅ Recovered: ${path}`));
          } else {
            console.log(chalk.red(`❌ Failed to recover: ${path}`));
          }
        }
      }

    } else {
      spinner.text = `Attempting to recover ${args.path}...`;
      const success = await recovery.recover(args.path);
      
      if (success) {
        spinner.succeed(`Successfully recovered: ${args.path}`);
      } else {
        spinner.fail(`Failed to recover: ${args.path}`);
        console.log(chalk.yellow('File may not be in trash or is not recoverable'));
      }
    }

  } catch (error) {
    spinner.fail(`Error: ${error}`);
    process.exit(1);
  }
}

async function cleanupCommand(args: any) {
  const spinner = ora('Analyzing directory...').start();

  try {
    let batch;

    if (args.duplicates) {
      spinner.text = 'Finding duplicate files...';
      batch = await agent.cleanupDuplicates(
        args.directory,
        args['keep-strategy']
      );
    } else if (args['older-than']) {
      spinner.text = `Finding files older than ${args['older-than']} days...`;
      batch = await agent.cleanupOldFiles(
        args.directory,
        args['older-than'],
        { dryRun: true }
      );
    } else if (args['larger-than']) {
      const sizeInBytes = args['larger-than'] * 1024 * 1024;
      spinner.text = `Finding files larger than ${args['larger-than']} MB...`;
      batch = await agent.cleanupBySize(
        args.directory,
        sizeInBytes,
        { dryRun: true }
      );
    } else {
      spinner.fail('Please specify cleanup criteria (--older-than, --larger-than, or --duplicates)');
      return;
    }

    spinner.stop();
    displayBatchResults(batch, true);

    if (batch.targets.length > 0) {
      const { proceed } = await inquirer.prompt([
        {
          type: 'confirm',
          name: 'proceed',
          message: 'Proceed with deletion?',
          default: false
        }
      ]);

      if (proceed) {
        spinner.start('Cleaning up...');
        const realBatch = await agent.delete(
          batch.targets.map(t => t.path),
          { recursive: true }
        );
        spinner.succeed('Cleanup complete');
        displayBatchResults(realBatch, false);
      }
    }

  } catch (error) {
    spinner.fail(`Error: ${error}`);
    process.exit(1);
  }
}

async function emptyTrashCommand() {
  const spinner = ora('Checking trash size...').start();

  try {
    const size = await recovery.getTrashSize();
    spinner.stop();

    console.log(chalk.bold(`\n🗑️  Trash Size: ${formatSize(size)}\n`));

    const { confirm } = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'confirm',
        message: 'Are you sure you want to empty the trash? This cannot be undone.',
        default: false
      }
    ]);

    if (confirm) {
      spinner.start('Emptying trash...');
      const success = await recovery.emptyTrash();
      
      if (success) {
        spinner.succeed('Trash emptied successfully');
      } else {
        spinner.fail('Failed to empty trash');
      }
    } else {
      console.log(chalk.yellow('Operation cancelled'));
    }

  } catch (error) {
    spinner.fail(`Error: ${error}`);
    process.exit(1);
  }
}

async function historyCommand() {
  const history = agent.getHistory();

  console.log(chalk.bold('\n📜 Deletion History:\n'));
  console.log(chalk.gray('═'.repeat(60)));

  if (history.batches.length === 0) {
    console.log(chalk.yellow('No deletion history found'));
    return;
  }

  console.log(`Total Deleted: ${history.totalDeleted} items`);
  console.log(`Total Recovered: ${history.totalRecovered} items`);
  console.log(`Total Size: ${formatSize(history.totalSize)}`);
  console.log(`Last Operation: ${history.lastOperation.toLocaleString()}`);

  console.log(chalk.bold('\nRecent Batches:'));
  console.log(chalk.gray('─'.repeat(60)));

  const recentBatches = history.batches.slice(-5).reverse();
  
  recentBatches.forEach((batch, index) => {
    const duration = batch.endTime 
      ? batch.endTime.getTime() - batch.startTime.getTime()
      : 0;

    console.log(`\n${index + 1}. ${batch.startTime.toLocaleString()}`);
    console.log(`   Items: ${batch.targets.length} | Success: ${batch.successCount} | Failed: ${batch.failureCount}`);
    console.log(`   Size: ${formatSize(batch.totalSize)} | Duration: ${duration}ms`);
    
    if (batch.options.dryRun) {
      console.log(chalk.gray('   (Dry run - no actual deletion)'));
    }
  });

  console.log('\n' + recovery.generateRecoveryReport());
}

async function statsCommand() {
  const spinner = ora('Calculating statistics...').start();

  try {
    const stats = await agent.getStats();
    const trashSize = await recovery.getTrashSize();
    
    spinner.succeed('Statistics loaded');

    console.log(chalk.bold('\n📊 Deletion Statistics:\n'));
    console.log(chalk.gray('═'.repeat(60)));

    console.log(`Files Deleted: ${stats.filesDeleted.toLocaleString()}`);
    console.log(`Directories Deleted: ${stats.directoriesDeleted.toLocaleString()}`);
    console.log(`Total Size Freed: ${formatSize(stats.totalSize)}`);
    console.log(`Total Operation Time: ${formatDuration(stats.duration)}`);
    console.log(`Errors Encountered: ${stats.errors}`);
    console.log(`Items Skipped (Safety): ${stats.skipped}`);
    console.log(`\nCurrent Trash Size: ${formatSize(trashSize)}`);

    if (stats.filesDeleted > 0) {
      const avgSize = stats.totalSize / stats.filesDeleted;
      const avgTime = stats.duration / (stats.filesDeleted + stats.directoriesDeleted);
      
      console.log(chalk.gray('\n' + '─'.repeat(60)));
      console.log('Averages:');
      console.log(`  File Size: ${formatSize(avgSize)}`);
      console.log(`  Time per Item: ${avgTime.toFixed(2)}ms`);
    }

  } catch (error) {
    spinner.fail(`Error: ${error}`);
    process.exit(1);
  }
}

async function interactiveSelection(
  targets: DeletionTarget[],
  safetyChecks: any[]
): Promise<string[]> {
  const choices = targets.map((target, index) => {
    const safety = safetyChecks[index];
    const status = safety.safe 
      ? chalk.green('✓')
      : safety.requiresConfirmation 
        ? chalk.yellow('!')
        : chalk.red('✗');
    
    return {
      name: `${status} ${target.path} (${formatSize(target.size)})`,
      value: target.path,
      checked: safety.safe && !safety.requiresConfirmation
    };
  });

  const { selected } = await inquirer.prompt([
    {
      type: 'checkbox',
      name: 'selected',
      message: 'Select files to delete:',
      choices,
      pageSize: 15
    }
  ]);

  return selected;
}

async function confirmDeletion(targets: DeletionTarget[]): Promise<boolean> {
  const totalSize = targets.reduce((sum, t) => sum + t.size, 0);
  
  console.log(chalk.yellow('\n⚠️  Deletion Summary:'));
  console.log(`  Files: ${targets.filter(t => t.type === 'file').length}`);
  console.log(`  Directories: ${targets.filter(t => t.type === 'directory').length}`);
  console.log(`  Total Size: ${formatSize(totalSize)}`);

  const { confirm } = await inquirer.prompt([
    {
      type: 'confirm',
      name: 'confirm',
      message: 'Proceed with deletion?',
      default: false
    }
  ]);

  return confirm;
}

function displayBatchResults(batch: any, dryRun: boolean) {
  const prefix = dryRun ? '[DRY RUN] ' : '';
  
  console.log(chalk.bold(`\n${prefix}Results:\n`));
  console.log(chalk.green(`✅ Success: ${batch.successCount}`));
  console.log(chalk.red(`❌ Failed: ${batch.failureCount}`));
  console.log(`📊 Total Size: ${formatSize(batch.totalSize)}`);
  
  if (batch.failureCount > 0) {
    console.log(chalk.red('\nFailed items:'));
    batch.results
      .filter((r: any) => !r.success)
      .slice(0, 5)
      .forEach((r: any) => {
        console.log(`  • ${r.path}`);
        console.log(`    ${chalk.gray(r.error)}`);
      });
  }
}

function formatSize(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let size = bytes;
  let unitIndex = 0;
  
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex++;
  }
  
  return `${size.toFixed(2)} ${units[unitIndex]}`;
}

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  const seconds = Math.floor(ms / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  return `${minutes}m ${seconds % 60}s`;
}

// Import inquirer dynamically to avoid issues
async function loadInquirer() {
  const module = await import('inquirer');
  return module.default;
}

let inquirer: any;
loadInquirer().then(inq => {
  inquirer = inq;
  main().catch(error => {
    console.error(chalk.red(`Fatal error: ${error}`));
    process.exit(1);
  });
});