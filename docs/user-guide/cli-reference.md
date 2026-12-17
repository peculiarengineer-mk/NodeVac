# CLI Reference

NodeVac can also be used from the command line for automation and scripting.

## Installation

```bash
npm install -g nodevac
```

## Commands

### Scanner

```bash
nodevac scan [options] <path>
```

Options:
- `-p, --pattern <pattern>`: File pattern to match (default: "**/node_modules")
- `-r, --recursive`: Scan recursively
- `-h, --hidden`: Include hidden files
- `--json`: Output as JSON
- `--csv`: Output as CSV

Examples:
```bash
# Scan current directory
nodevac scan .

# Scan with custom pattern
nodevac scan -p "**/*.log" /var/logs

# Output as JSON
nodevac scan --json ~/projects > results.json
```

### Deletion

```bash
nodevac delete [options] <files...>
```

Options:
- `-t, --trash`: Move to trash instead of deleting
- `-b, --backup <dir>`: Create backup in directory
- `-f, --force`: Skip confirmation
- `--dry-run`: Preview without deleting

Examples:
```bash
# Delete with confirmation
nodevac delete path/to/file

# Move to trash
nodevac delete -t node_modules

# Dry run
nodevac delete --dry-run **/*.tmp
```

### Persistence

```bash
nodevac persist [command] [options]
```

Commands:
- `save <name>`: Save current state
- `load <name>`: Load saved state
- `list`: List saved states
- `export <file>`: Export state to file
- `import <file>`: Import state from file

Examples:
```bash
# Save state
nodevac persist save "before-cleanup"

# Load state
nodevac persist load "before-cleanup"

# Export state
nodevac persist export backup.json
```

## Configuration

Create `.nodevacrc` in your project root:

```json
{
  "scanner": {
    "defaultPattern": "**/node_modules",
    "excludePaths": ["/System", "/Library"],
    "followSymlinks": false
  },
  "deletion": {
    "moveToTrash": true,
    "createBackup": true,
    "backupLocation": "~/.nodevac/backups"
  },
  "persistence": {
    "autoSave": true,
    "saveInterval": 3600
  }
}
```

## Environment Variables

- `NODEVAC_CONFIG`: Path to configuration file
- `NODEVAC_DATA`: Data directory location
- `NODEVAC_LOG_LEVEL`: Logging level (debug, info, warn, error)

## Exit Codes

- `0`: Success
- `1`: General error
- `2`: Invalid arguments
- `3`: Permission denied
- `4`: File not found
- `5`: Operation cancelled