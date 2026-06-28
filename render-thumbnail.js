import { createRequire } from 'module';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import fs from 'fs';

const require = createRequire(import.meta.url);
const puppeteer = require('/usr/local/lib/node_modules/puppeteer');
const __dirname = dirname(fileURLToPath(import.meta.url));

(async () => {
  const server = spawn('python3', ['-m', 'http.server', '8094'], { cwd: __dirname, stdio: 'inherit' });
  await new Promise(r => setTimeout(r, 900));

  const browser = await puppeteer.launch({
    headless: 'new',
    args: [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
      '--enable-webgl',
      '--no-sandbox',
    ],
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1024, height: 1024, deviceScaleFactor: 1 });
    await page.goto('http://localhost:8094/thumbnail.html', { waitUntil: 'networkidle0' });
    await page.waitForFunction(() => window.__ready === true, { timeout: 20000 });
    await new Promise(r => setTimeout(r, 800));

    const dataUrl = await page.evaluate(() => {
      const canvas = document.querySelector('canvas');
      return canvas ? canvas.toDataURL('image/png') : null;
    });
    if (!dataUrl) throw new Error('No canvas found');
    const base64 = dataUrl.replace(/^data:image\/png;base64,/, '');
    fs.writeFileSync('thumbnail.png', Buffer.from(base64, 'base64'));
    console.log('thumbnail.png written (1024x1024)');
  } finally {
    await browser.close();
    server.kill();
  }
})();
