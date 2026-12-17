import path from 'path';

/**
 * Utility functions for validating and sanitizing IPC input data
 */

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

/**
 * Validates that a value is a non-empty string
 */
export function validateString(value: any, fieldName: string, maxLength: number = 1000): string {
  if (typeof value !== 'string') {
    throw new ValidationError(`${fieldName} must be a string`);
  }
  
  if (value.trim().length === 0) {
    throw new ValidationError(`${fieldName} cannot be empty`);
  }
  
  if (value.length > maxLength) {
    throw new ValidationError(`${fieldName} exceeds maximum length of ${maxLength} characters`);
  }
  
  return value.trim();
}

/**
 * Validates that a value is an array and optionally validates its contents
 */
export function validateArray<T>(
  value: any, 
  fieldName: string, 
  maxLength: number = 1000,
  itemValidator?: (item: any, index: number) => T
): T[] {
  if (!Array.isArray(value)) {
    throw new ValidationError(`${fieldName} must be an array`);
  }
  
  if (value.length > maxLength) {
    throw new ValidationError(`${fieldName} array exceeds maximum length of ${maxLength} items`);
  }
  
  if (itemValidator) {
    return value.map((item, index) => {
      try {
        return itemValidator(item, index);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        throw new ValidationError(`${fieldName}[${index}]: ${message}`);
      }
    });
  }
  
  return value;
}

/**
 * Validates and sanitizes file paths to prevent directory traversal attacks
 */
export function validateFilePath(filePath: any, fieldName: string): string {
  const validPath = validateString(filePath, fieldName, 2000);
  
  // Check for null bytes before path operations
  if (validPath.includes('\0') || validPath.includes('\x00')) {
    throw new ValidationError(`${fieldName} contains null bytes`);
  }
  
  // Check for directory traversal segments before normalizing
  if (validPath.split(/[\\/]/).includes('..')) {
    throw new ValidationError(`${fieldName} contains invalid path traversal`);
  }
  
  // Normalize and resolve the path
  const resolvedPath = path.resolve(path.normalize(validPath));
  
  // On Windows, check for reserved names
  if (process.platform === 'win32') {
    const basename = path.basename(resolvedPath).toUpperCase();
    const reservedNames = ['CON', 'PRN', 'AUX', 'NUL', 'COM1', 'COM2', 'COM3', 'COM4', 'COM5', 'COM6', 'COM7', 'COM8', 'COM9', 'LPT1', 'LPT2', 'LPT3', 'LPT4', 'LPT5', 'LPT6', 'LPT7', 'LPT8', 'LPT9'];
    if (reservedNames.includes(basename.split('.')[0])) {
      throw new ValidationError(`${fieldName} contains reserved filename`);
    }
  }
  
  return resolvedPath;
}

/**
 * Validates that a value is a number within specified bounds
 */
export function validateNumber(
  value: any, 
  fieldName: string, 
  min: number = Number.MIN_SAFE_INTEGER, 
  max: number = Number.MAX_SAFE_INTEGER
): number {
  if (typeof value !== 'number' || isNaN(value)) {
    throw new ValidationError(`${fieldName} must be a valid number`);
  }
  
  if (value < min || value > max) {
    throw new ValidationError(`${fieldName} must be between ${min} and ${max}`);
  }
  
  return value;
}

/**
 * Validates that a value is a boolean
 */
export function validateBoolean(value: any, fieldName: string): boolean {
  if (typeof value !== 'boolean') {
    throw new ValidationError(`${fieldName} must be a boolean`);
  }
  
  return value;
}

/**
 * Validates scan options
 */
export function validateScanOptions(options: any): any {
  if (!options || typeof options !== 'object') {
    throw new ValidationError('Scan options must be an object');
  }
  
  const validated: any = {};
  
  if (options.root !== undefined) {
    validated.root = validateFilePath(options.root, 'root path');
  }
  
  if (options.exclude !== undefined) {
    validated.exclude = validateArray(options.exclude, 'exclude patterns', 100, (item, index) => 
      validateString(item, `exclude pattern ${index}`, 500)
    );
  }
  
  if (options.include !== undefined) {
    validated.include = validateArray(options.include, 'include patterns', 100, (item, index) => 
      validateString(item, `include pattern ${index}`, 500)
    );
  }
  
  if (options.maxDepth !== undefined) {
    validated.maxDepth = validateNumber(options.maxDepth, 'maxDepth', 1, 100);
  }
  
  if (options.followSymlinks !== undefined) {
    validated.followSymlinks = validateBoolean(options.followSymlinks, 'followSymlinks');
  }
  
  return validated;
}

/**
 * Validates deletion options
 */
export function validateDeletionOptions(options: any): {
  paths: string[];
  moveToTrash?: boolean;
  force?: boolean;
  createBackup?: boolean;
  backupLocation?: string;
} {
  if (!options || typeof options !== 'object') {
    throw new ValidationError('Deletion options must be an object');
  }
  
  const validated: {
    paths: string[];
    moveToTrash?: boolean;
    force?: boolean;
    createBackup?: boolean;
    backupLocation?: string;
  } = {
    paths: options.paths !== undefined
      ? validateArray(options.paths, 'file paths', 1000, (item, index) => 
          validateFilePath(item, `path ${index}`)
        )
      : []
  };
  
  if (options.moveToTrash !== undefined) {
    validated.moveToTrash = validateBoolean(options.moveToTrash, 'moveToTrash');
  }
  
  if (options.force !== undefined) {
    validated.force = validateBoolean(options.force, 'force');
  }
  
  if (options.createBackup !== undefined) {
    validated.createBackup = validateBoolean(options.createBackup, 'createBackup');
  }
  
  if (options.backupLocation !== undefined) {
    validated.backupLocation = validateFilePath(options.backupLocation, 'backupLocation');
  }
  
  return validated;
}

/**
 * General object validation function
 */
export function validateObject(value: any, fieldName: string): object {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new ValidationError(`${fieldName} must be an object`);
  }
  
  return value;
}