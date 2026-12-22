#!/usr/bin/env node
/**
 * Builds the Safari MV3 extension via WXT and syncs it into
 * safari/HN Reader/Shared (Extension)/Resources/ for iOS & macOS Xcode builds.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'dist', 'safari-mv3');
const DEST = path.join(ROOT, 'safari', 'HN Reader', 'Shared (Extension)', 'Resources');

execFileSync('pnpm', ['exec', 'wxt', 'build', '-b', 'safari', '--mv3'], {
  cwd: ROOT,
  stdio: 'inherit',
});

if (!fs.existsSync(DEST)) {
  throw new Error(`Safari extension Resources folder not found at ${DEST}`);
}

// Clear stale build outputs (especially hashed popup chunks) before copying
for (const entry of fs.readdirSync(DEST)) {
  fs.rmSync(path.join(DEST, entry), { recursive: true, force: true });
}

fs.cpSync(SRC, DEST, { recursive: true });
console.log('Synced Safari MV3 build ->', DEST);
