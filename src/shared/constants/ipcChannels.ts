export const IPC_CHANNELS = {
  SCANNER: {
    SCAN: 'scanner:scan',
    CANCEL: 'scanner:cancel',
    PROGRESS: 'scanner:progress',
    FILTER: 'scanner:filter',
    FIND_DUPLICATES: 'scanner:find-duplicates',
    SELECT_DIRECTORY: 'scanner:select-directory',
    EXPORT: 'scanner:export',
    GET_STATS: 'scanner:get-stats'
  },
  DELETION: {
    DELETE_FILES: 'deletion:delete-files',
    CANCEL_OPERATION: 'deletion:cancel-operation',
    RECOVER_FILES: 'deletion:recover-files',
    GET_RECOVERY_INFO: 'deletion:get-recovery-info',
    VALIDATE_PATHS: 'deletion:validate-paths',
    EMPTY_TRASH: 'deletion:empty-trash',
    PROGRESS: 'deletion:progress'
  },
  PERSISTENCE: {
    SAVE_BACKUP: 'persistence:save-backup',
    LOAD_BACKUP: 'persistence:load-backup',
    LIST_BACKUPS: 'persistence:list-backups',
    DELETE_BACKUP: 'persistence:delete-backup',
    SYNC_TO_LOCAL: 'persistence:sync-to-local',
    LOAD_FROM_SYNC: 'persistence:load-from-sync',
    EXPORT_DATA: 'persistence:export-data',
    IMPORT_DATA: 'persistence:import-data',
    CLEAR_ALL: 'persistence:clear-all',
    GET_STORAGE_INFO: 'persistence:get-storage-info'
  },
  APP: {
    MINIMIZE: 'app:minimize',
    MAXIMIZE: 'app:maximize',
    CLOSE: 'app:close',
    RELOAD: 'app:reload',
    TOGGLE_DEVTOOLS: 'app:toggle-devtools',
    GET_VERSION: 'app:get-version',
    CHECK_UPDATE: 'app:check-update',
    INSTALL_UPDATE: 'app:install-update'
  }
} as const;