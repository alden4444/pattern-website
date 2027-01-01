// node render.mjs <folder holding playwright-core> <out.png>
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const { chromium } = createRequire(pathToFileURL(process.argv[2] + '/'))('playwright-core');
const b = await chromium.launch({ executablePath: '/opt/google/chrome/chrome', args: ['--headless=new', '--allow-file-access-from-files'] });
const p = await b.newPage({ viewport: { width: 630, height: 1302 }, deviceScaleFactor: 2 });
p.on('pageerror', (e) => console.log('error', e.message));
await p.goto(new URL('phone.html', import.meta.url).href);
await p.evaluate(() => document.fonts.ready);
await p.waitForTimeout(300);
await p.screenshot({ path: process.argv[3], omitBackground: true });
await b.close();
