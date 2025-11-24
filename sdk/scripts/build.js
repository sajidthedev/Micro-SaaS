#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Building Feature Flag Manager SDK...\n');

// Clean dist directory
console.log('📁 Cleaning dist directory...');
if (fs.existsSync('dist')) {
  fs.rmSync('dist', { recursive: true, force: true });
}
fs.mkdirSync('dist', { recursive: true });

try {
  // Build TypeScript
  console.log('🔨 Building TypeScript...');
  execSync('npx tsc', { stdio: 'inherit' });

  // Build with Rollup
  console.log('📦 Building bundles with Rollup...');
  execSync('npx rollup -c', { stdio: 'inherit' });

  // Copy package.json for publishing
  console.log('📋 Copying package.json...');
  const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  
  // Remove dev dependencies and scripts for published package
  delete packageJson.devDependencies;
  delete packageJson.scripts;
  
  fs.writeFileSync('dist/package.json', JSON.stringify(packageJson, null, 2));

  // Copy README
  console.log('📖 Copying README...');
  fs.copyFileSync('README.md', 'dist/README.md');

  console.log('\n✅ Build completed successfully!');
  console.log('📦 Output files:');
  console.log('  - dist/index.js (CommonJS)');
  console.log('  - dist/index.esm.js (ES Modules)');
  console.log('  - dist/index.umd.js (UMD)');
  console.log('  - dist/types/ (TypeScript definitions)');

} catch (error) {
  console.error('❌ Build failed:', error.message);
  process.exit(1);
}