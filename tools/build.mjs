// Build the single-file film and publish it to docs/index.html (GitHub Pages serves /docs).
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
const ver = JSON.parse(readFileSync('package.json', 'utf8')).version;
const py = process.platform === 'win32' ? 'python' : 'python3';
execFileSync(py, ['-I', 'engine/tools/build.py', 'deck', ver], { stdio: 'inherit' });
const name = JSON.parse(readFileSync('deck/deck.json', 'utf8')).name;
mkdirSync('docs', { recursive: true });
copyFileSync(`deck/build/${name}_v${ver}.html`, 'docs/index.html');
console.log(`docs/index.html ← ${name}_v${ver}.html`);
