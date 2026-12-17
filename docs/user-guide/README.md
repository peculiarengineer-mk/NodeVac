# NodeVac User Guide

## Getting Started

NodeVac is a powerful tool for managing Node.js projects by scanning, analyzing, and cleaning up node_modules directories.

## Interface Overview

### Main Window

The NodeVac interface consists of:

1. **Sidebar Navigation**: Access different modules (Scanner, Deletion, Persistence)
2. **Tab Manager**: Work with multiple tasks simultaneously
3. **Main Content Area**: Module-specific interface
4. **Theme Toggle**: Switch between light and dark themes

### Scanner Module

The Scanner module helps you find and analyze node_modules directories.

#### Basic Scanning

1. Click on "Scanner" in the sidebar
2. Enter or browse for a directory path
3. Set scan patterns (default: **/node_modules)
4. Click "Start Scan"

#### Scan Options

- **Recursive**: Scan subdirectories
- **Include Hidden**: Include hidden files/folders
- **Follow Symlinks**: Follow symbolic links

#### Filtering Results

After scanning, you can filter results by:
- File size (min/max)
- File type (files/directories)
- Extension
- Date modified

#### Finding Duplicates

Click "Find Duplicates" to identify duplicate node_modules that can be safely removed.

### Deletion Module

The Deletion module provides safe file deletion with recovery options.

#### Safety Features

1. **Move to Trash**: Files are moved to system trash instead of permanent deletion
2. **Create Backup**: Backup files before deletion
3. **Protected Paths**: Define paths that cannot be deleted
4. **Confirmation**: Require confirmation before deletion

#### Deletion Queue

1. Add files to the deletion queue
2. Review queued items
3. Select items for deletion
4. Execute batch deletion

#### Recovery

Access the Recovery tab to:
- View deleted files
- Restore files from backup
- Check recovery status

### Persistence Module

Manage application state and data persistence.

#### State Management

1. **Save State**: Save current application state
2. **Load State**: Restore a previous state
3. **Export/Import**: Share states between installations

#### Sync Settings

Configure data synchronization:
- Enable/disable auto-sync
- Set sync intervals
- Choose sync provider (local/cloud)
- Configure conflict resolution

#### Backup & Restore

1. Create manual backups
2. Schedule automatic backups
3. Restore from backup
4. Export backups for safekeeping

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| Cmd/Ctrl + S | Start scan |
| Cmd/Ctrl + F | Focus filter |
| Cmd/Ctrl + D | Delete selected |
| Cmd/Ctrl + Z | Undo last action |
| Cmd/Ctrl + , | Open settings |
| Cmd/Ctrl + T | New tab |
| Cmd/Ctrl + W | Close tab |

## Tips & Best Practices

1. **Regular Scanning**: Schedule weekly scans to keep projects clean
2. **Use Filters**: Apply filters to focus on large or old node_modules
3. **Backup Important Data**: Always backup before major deletions
4. **Protected Paths**: Add system directories to protected paths
5. **Review Before Delete**: Always review the deletion queue

## Troubleshooting

### Common Issues

**Scanner not finding files**
- Check path permissions
- Verify pattern syntax
- Ensure recursive scanning is enabled

**Deletion fails**
- Check file permissions
- Ensure files are not in use
- Verify disk space for backups

**Sync not working**
- Check network connection
- Verify sync credentials
- Review conflict resolution settings

For more help, visit our [support page](https://github.com/peculiarengineer-mk/NodeVac/issues).