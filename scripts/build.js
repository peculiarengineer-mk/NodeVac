#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs-extra');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

async function build() {
  console.log('🔨 Building NodeVac...');
  
  // Clean dist directory
  console.log('Cleaning dist directory...');
  await fs.emptyDir(DIST);
  
  // Build TypeScript
  console.log('Compiling TypeScript...');
  execSync('npx tsc', { stdio: 'inherit', cwd: ROOT });
  
  // Build renderer
  console.log('Building renderer...');
  execSync('npm run build:renderer', { stdio: 'inherit', cwd: ROOT });
  
  // Copy static files
  console.log('Copying static files...');
  await fs.copy(
    path.join(ROOT, 'public'),
    path.join(DIST, 'public')
  );
  
  // Build electron
  console.log('Building Electron app...');
  execSync('npm run electron:build', { stdio: 'inherit', cwd: ROOT });
  
  console.log('✅ Build complete!');
}

build().catch(console.error);