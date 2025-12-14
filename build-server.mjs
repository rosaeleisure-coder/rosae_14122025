import * as esbuild from 'esbuild';

await esbuild.build({
    entryPoints: ['server/index.ts'],
    bundle: true,
    platform: 'node',
    target: 'node20',
    format: 'esm',
    outfile: 'dist/index.js',
    sourcemap: false,
    // Don't bundle any external packages - just bundle our own code
    packages: 'external',
    logOverride: {
        'duplicate-object-key': 'silent',
    },
});

console.log('✓ Server bundled successfully');
