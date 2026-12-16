// Builds assets/docs/resume.pdf from handoff/resume/resume.html with Chromium.
// Needs @playwright/test. From a folder that has it installed, run:
//   node --input-type=module - <path-to-Portfolio> < handoff/resume/build.mjs
import { chromium } from '@playwright/test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const root = process.argv[2] ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const here = path.join(root, 'handoff', 'resume');
const src = pathToFileURL(path.join(here, 'resume.html')).href;
const out = path.join(root, 'assets', 'docs', 'resume.pdf');

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(src);
await page.pdf({ path: out, format: 'A4', preferCSSPageSize: true, printBackground: false, tagged: true });
await browser.close();
console.log('wrote', out);
