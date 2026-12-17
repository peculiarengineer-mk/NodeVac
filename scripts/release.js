#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs-extra');
const path = require('path');
const semver = require('semver');

const ROOT = path.join(__dirname, '..');
const PKG_PATH = path.join(ROOT, 'package.json');

async function release(type = 'patch') {
  console.log(`📦 Creating ${type} release...`);
  
  // Read package.json
  const pkg = await fs.readJson(PKG_PATH);
  const oldVersion = pkg.version;
  const newVersion = semver.inc(oldVersion, type);
  
  console.log(`Bumping version from ${oldVersion} to ${newVersion}`);
  
  // Update version
  pkg.version = newVersion;
  await fs.writeJson(PKG_PATH, pkg, { spaces: 2 });
  
  // Commit version bump
  execSync(`git add package.json`, { cwd: ROOT });
  execSync(`git commit -m "chore: bump version to ${newVersion}"`, { cwd: ROOT });
  
  // Create tag
  execSync(`git tag v${newVersion}`, { cwd: ROOT });
  
  // Push
  execSync('git push', { cwd: ROOT });
  execSync('git push --tags', { cwd: ROOT });
  
  // Build and publish
  console.log('Building for release...');
  execSync('npm run build', { stdio: 'inherit', cwd: ROOT });
  
  console.log('Publishing to GitHub...');
  execSync('npm run electron:publish', { stdio: 'inherit', cwd: ROOT });
  
  console.log(`✅ Release v${newVersion} complete!`);
}

const type = process.argv[2] || 'patch';
release(type).catch(console.error);