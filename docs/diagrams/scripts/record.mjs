// Records the grand tour on autoplay to an MP4. Needs ffmpeg and a Chromium that can record.
// Usage: node scripts/record.mjs <output folder outside the repository> [story] [width]
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { outside } from './outside.mjs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const dir = join(dirname(fileURLToPath(import.meta.url)), '..');
const [out, story = 'tour', width = '1920'] = process.argv.slice(2);
if (!out || !outside(resolve(dir, '../..'), out)) { console.log('Give an output folder outside the repository.'); process.exit(1); }
mkdirSync(out, { recursive: true });
const size = { width: Number(width), height: Math.round((Number(width) * 9) / 16) };
const browser = await chromium.launch(process.env.ATLAS_CHROMIUM ? { executablePath: process.env.ATLAS_CHROMIUM } : {});
const context = await browser.newContext({ viewport: size, recordVideo: { dir: out, size } });
const page = await context.newPage();
await page.goto(`${pathToFileURL(join(dir, 'index.html'))}#/story/${story}/0`);
await page.waitForSelector('#story');
await page.keyboard.press('a');
const total = await page.evaluate((id) => window.ATLAS.stories.find((s) => s.id === id).chapters.reduce((n, c) => n + c.steps.length + 2, 0), story);
await page.waitForFunction((n) => location.hash.endsWith(`/${n - 1}`), total, { timeout: 20 * 60 * 1000, polling: 500 });
await page.waitForTimeout(6000);
const video = page.video();
await context.close();
const webm = await video.path();
const mp4 = join(out, `${story}.mp4`);
execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', webm, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', mp4]);
rmSync(webm);
await browser.close();
console.log(`Wrote ${mp4}`);
