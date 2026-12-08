import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const assets = fileURLToPath(new URL('../assets/branding/', import.meta.url));
const glyph = readFileSync(join(assets, 'route.svg'), 'utf8').match(/<svg\b[\s\S]*?<\/svg>/)[0];
const teal = '#0F6F73';
const mint = '#6FD3B5';
const white = '#FFFFFF';
const variants = [
  { name: 'icon.png', size: 1024, scale: 0.64, color: white, background: teal },
  { name: 'adaptive-foreground.png', size: 1024, scale: 0.54, color: white },
  { name: 'adaptive-monochrome.png', size: 1024, scale: 0.54, color: white },
  { name: 'splash-light.png', size: 512, scale: 0.92, color: teal },
  { name: 'splash-dark.png', size: 512, scale: 0.92, color: mint },
];

function renderSource({ size, scale, color, background }) {
  const inset = (1 - scale) * size / 2;
  const extent = scale * size;
  const artwork = glyph.replace('<svg ', `<svg x="${inset}" y="${inset}" width="${extent}" height="${extent}" `)
    .replace('currentColor', color);
  const fill = background ? `<rect width="${size}" height="${size}" fill="${background}"/>` : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">${fill}${artwork}</svg>`;
  return 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
}

const browser = process.env.LIFECACHE_ASSET_BROWSER ?? (process.platform === 'win32'
  ? [
      join(process.env.ProgramFiles ?? 'C:/Program Files', 'Google/Chrome/Application/chrome.exe'),
      join(process.env['ProgramFiles(x86)'] ?? 'C:/Program Files (x86)', 'Microsoft/Edge/Application/msedge.exe'),
    ].find(existsSync)
  : 'chromium');
if (!browser) throw new Error('Set LIFECACHE_ASSET_BROWSER to your Chrome or Edge executable.');

const temporary = mkdtempSync(join(tmpdir(), 'lifecache-brand-'));
try {
  const jobs = variants.map((variant) => ({ size: variant.size, src: renderSource(variant) }));
  const page = join(temporary, 'render.html');
  writeFileSync(page, `<!doctype html><meta charset="utf-8"><pre id="pngs"></pre><script>
    Promise.all(${JSON.stringify(jobs)}.map(async ({ size, src }) => {
      const image = new Image();
      image.src = src;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = size;
      canvas.getContext('2d').drawImage(image, 0, 0);
      return canvas.toDataURL('image/png').split(',')[1];
    })).then((pngs) => { document.querySelector('#pngs').textContent = JSON.stringify(pngs); });
  </script>`, 'utf8');
  const output = execFileSync(browser, [
    '--headless', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--disable-background-networking', '--disable-component-update', '--disable-extensions',
    `--user-data-dir=${join(temporary, 'profile')}`, '--virtual-time-budget=5000',
    '--dump-dom', pathToFileURL(page).href,
  ], { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024, timeout: 30000, windowsHide: true });
  const result = output.match(/<pre id="pngs">([^<]+)<\/pre>/);
  if (!result) throw new Error('The browser did not render the brand artwork.');
  const files = JSON.parse(result[1]);
  if (files.length !== variants.length) throw new Error('Brand artwork is incomplete.');
  variants.forEach(({ name }, index) => writeFileSync(join(assets, name), Buffer.from(files[index], 'base64')));
} finally {
  const resolved = realpathSync(temporary);
  if (dirname(resolved) === realpathSync(tmpdir()) && basename(resolved).startsWith('lifecache-brand-')) {
    rmSync(resolved, { recursive: true, force: true, maxRetries: 5 });
  }
}
