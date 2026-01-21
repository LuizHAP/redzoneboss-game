import { cpSync, existsSync, rmSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const distDir = join(process.cwd(), 'dist');
const nestedBackendSrc = join(distDir, 'backend', 'src');

if (existsSync(nestedBackendSrc)) {
  readdirSync(nestedBackendSrc, { withFileTypes: true }).forEach((item) => {
    const srcPath = join(nestedBackendSrc, item.name);
    const destPath = join(distDir, item.name);

    if (existsSync(destPath)) {
      rmSync(destPath, { recursive: true });
    }
    cpSync(srcPath, destPath, { recursive: true });
    console.log(`Copied ${item.name} to ${destPath}`);
  });

  rmSync(join(distDir, 'backend'), { recursive: true });
  console.log('Removed dist/backend');
}

const nestedSharedSrc = join(distDir, 'shared', 'src');
if (existsSync(nestedSharedSrc)) {
  readdirSync(nestedSharedSrc, { withFileTypes: true }).forEach((item) => {
    const srcPath = join(nestedSharedSrc, item.name);
    const destPath = join(distDir, item.name);

    if (existsSync(destPath)) {
      rmSync(destPath, { recursive: true });
    }
    cpSync(srcPath, destPath, { recursive: true });
    console.log(`Copied shared/${item.name} to ${destPath}`);
  });

  rmSync(join(distDir, 'shared'), { recursive: true });
  console.log('Removed dist/shared');
}

console.log('Backend dist files reorganized successfully');
