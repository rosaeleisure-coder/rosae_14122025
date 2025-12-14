#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

console.log('📦 Creating CyberPanel deployment package...\n');

// Create deployment directory
const deployDir = path.join(__dirname, 'cyberpanel-deployment');
if (!fs.existsSync(deployDir)) {
  fs.mkdirSync(deployDir);
  console.log('📁 Created deployment directory');
}

// Copy necessary files
const filesToCopy = [
  'package.json',
  'package-lock.json',
  'dist',
  'server',
  'shared',
  'delete-bookings-range.js',
  'delete-bookings.js',
  '.env',
  'rosae.db'
];

console.log('📦 Copying files to deployment directory...');
filesToCopy.forEach(file => {
  const srcPath = path.join(__dirname, file);
  const destPath = path.join(deployDir, file);

  if (fs.existsSync(srcPath)) {
    try {
      if (fs.statSync(srcPath).isDirectory()) {
        // Copy directory recursively
        copyDir(srcPath, destPath);
      } else {
        // Copy file
        fs.copyFileSync(srcPath, destPath);
        console.log(`📄 Copied ${file}`);
      }
    } catch (error) {
      console.log(`⚠️  Warning: Could not copy ${file}:`, error.message);
    }
  } else {
    console.log(`⚠️  Warning: ${file} not found, skipping...`);
  }
});

// Function to copy directory recursively
function copyDir(src, dest) {
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }

  const entries = fs.readdirSync(src, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }

  console.log(`📁 Copied directory ${path.basename(src)}`);
}

// Create deployment script for CyberPanel
const deployScript = `@echo off
echo 🚀 Deploying Rosae Application to CyberPanel...
echo.

REM Install dependencies
echo 📦 Installing dependencies...
npm install --production
if %errorlevel% neq 0 (
    echo ❌ Failed to install dependencies
    exit /b 1
)
echo ✅ Dependencies installed
echo.

REM Create necessary directories
if not exist "uploads" mkdir uploads
if not exist "logs" mkdir logs

echo 📁 Created necessary directories
echo.

echo ✅ Deployment completed successfully!
echo.
echo 🌐 Your application should now be running
echo 📝 Check the CyberPanel dashboard for the deployed application
echo.
pause
`;

fs.writeFileSync(path.join(deployDir, 'deploy.bat'), deployScript);
console.log('📝 Created deployment script (deploy.bat)');

// Create a README for deployment
const readme = `# Rosae Application - CyberPanel Deployment

## 🚀 Deployment Instructions

1. **Upload Files**: Upload all files from the \`cyberpanel-deployment\` folder to your CyberPanel server
2. **Run Deployment Script**: Execute \`deploy.bat\` on your server
3. **Configure Environment**: Update the \`.env\` file with your production settings
4. **Start Application**: Use CyberPanel to configure the Node.js application

## 📋 Files Included

- \`dist/\` - Production build
- \`server/\` - Server-side code
- \`shared/\` - Shared schemas and types
- \`package.json\` - Dependencies
- \`delete-bookings-range.js\` - Booking deletion script
- \`.env\` - Environment configuration
- \`rosae.db\` - SQLite database
- \`deploy.bat\` - Deployment script

## 🔧 Environment Variables

Make sure to update these in your \`.env\` file:
- \`NODE_ENV=production\`
- \`PORT=3000\` (or your preferred port)
- \`DATABASE_URL\` (if using PostgreSQL)
- Google API credentials
- Other application-specific settings

## 📊 Database

The application uses SQLite by default. If you need PostgreSQL:
1. Set \`DATABASE_URL\` in \`.env\`
2. Update CyberPanel to use PostgreSQL instead of SQLite

## 🎯 Booking Deletion Script

To delete bookings from September 6, 2025 to October 6, 2025:
\`\`\`bash
node delete-bookings-range.js
\`\`\`

## 📞 Support

If you encounter any issues during deployment, check:
1. Node.js version compatibility
2. File permissions
3. Environment variables
4. Database connectivity
`;

fs.writeFileSync(path.join(deployDir, 'DEPLOYMENT-README.md'), readme);
console.log('📖 Created deployment README');

console.log('\n🎉 Deployment package created successfully!');
console.log(`📁 Deployment files are in: ${deployDir}`);
console.log('\n📋 Next steps:');
console.log('1. Upload the cyberpanel-deployment folder to your CyberPanel server');
console.log('2. Extract the files if needed');
console.log('3. Run deploy.bat');
console.log('4. Configure your domain and SSL in CyberPanel');
console.log('5. Start the application');