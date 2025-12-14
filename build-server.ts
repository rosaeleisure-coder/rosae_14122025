import { readdirSync, statSync, mkdirSync, writeFileSync, copyFileSync, existsSync } from 'fs';
import { join, resolve } from 'path';
import { execSync } from 'child_process';

// Ensure dist/server directory exists
const distServerDir = resolve('dist/server');
if (!existsSync(distServerDir)) {
  mkdirSync(distServerDir, { recursive: true });
}

// Build the server code with tsc
function buildServer() {
  try {
    execSync('tsc -p tsconfig.server.json', { stdio: 'inherit' });
    console.log('✅ Server build completed successfully');
  } catch (error) {
    console.error('❌ Server build failed:', error);
    process.exit(1);
  }
}

// Copy static files and directories
function copyRecursiveSync(src: string, dest: string) {
  const exists = existsSync(src);
  const stats = exists ? statSync(src) : null;
  const isDirectory = exists && stats !== null && stats.isDirectory();
  
  if (isDirectory) {
    mkdirSync(dest, { recursive: true });
    readdirSync(src).forEach(function(childItemName) {
      copyRecursiveSync(join(src, childItemName), join(dest, childItemName));
    });
  } else {
    copyFileSync(src, dest);
  }
}

// Copy server directories and files
const serverDirs = ['server', 'shared'];
serverDirs.forEach(dir => {
  const srcDir = resolve(dir);
  const destDir = join(distServerDir, dir);
  if (existsSync(srcDir)) {
    copyRecursiveSync(srcDir, destDir);
    console.log(`✅ Copied ${dir} to dist/server/${dir}`);
  }
});

// Run the build
buildServer();