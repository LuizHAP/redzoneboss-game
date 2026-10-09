#!/usr/bin/env tsx
/**
 * Writes the backend as one file, dist/server.js, that plain Node starts.
 *
 * Usage: yarn workspace @endzone/backend run build
 */
import fs from 'node:fs';
import path from 'node:path';

import { BACKEND_ROOT, bundleServer } from './bundleServer';

const distDir = path.join(BACKEND_ROOT, 'dist');
fs.rmSync(distDir, { recursive: true, force: true });
await bundleServer(path.join(distDir, 'server.js'));
console.log(`Wrote ${path.relative(process.cwd(), path.join(distDir, 'server.js'))}`);
