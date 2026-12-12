import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const roots = [
  'backend/src', 'backend/tests', 'backend/scripts',
  'frontend/src', 'frontend/tests', 'harvester/src', 'harvester/tests',
  'packages', 'e2e', 'scripts', 'examples',
];
const configFiles = ['frontend/eslint.config.js', 'frontend/vitest.config.ts'];
const extensions = new Set(['.ts', '.tsx', '.js', '.mjs']);
const excluded = new Set([
  '.git', 'node_modules', '.expo', 'dist', 'build', 'coverage', 'web-build',
  'logs', '.next', '.turbo', 'out', 'target', 'storybook-static',
  'playwright-report', 'test-results', 'exports', 'export', 'tmp', 'temp',
]);

async function collect(directory) {
  const entries = await readdir(path.join(root, directory), { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const relative = path.posix.join(directory, entry.name);
    if (entry.isDirectory()) {
      if (!excluded.has(entry.name)) files.push(...await collect(relative));
    } else if (entry.isFile() && extensions.has(path.extname(entry.name))) {
      files.push(relative);
    }
  }
  return files;
}

const files = [...new Set([
  ...configFiles,
  ...(await Promise.all(roots.map(collect))).flat(),
])].sort();
const violations = [];
for (const file of files) {
  const contents = await readFile(path.join(root, file), 'utf8');
  const lines = contents.length === 0 ? 0 :
    contents.split(/\r\n|\n|\r/).length - Number(/(?:\r\n|\n|\r)$/.test(contents));
  if (lines > 100) violations.push({ file, lines });
}

if (violations.length) {
  for (const { file, lines } of violations) console.error(`${file}: ${lines} lines (limit: 100)`);
  console.error(`Found ${violations.length} over-limit files among ${files.length} scanned.`);
  process.exitCode = 1;
} else {
  console.log(`All ${files.length} source/test files are within the 100-line limit.`);
}
