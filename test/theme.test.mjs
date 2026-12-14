import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, mkdtempSync, cpSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const script = 'StarryNative/theme.mjs';
const images = ['Codex-Starry.png', ...['rise', 'stretch', 'wink', 'queen', 'down',
  'nod', 'lift', 'turn'].map(name => 'StarryNative/' + name + '.png')];

test('all animation cels match the canvas registration within two pixels', () => {
  for (const name of images) {
    const png = readFileSync(join(root, name));
    assert.equal(png.toString('hex', 0, 8), '89504e470d0a1a0a', name);
    assert.ok(Math.abs(png.readUInt32BE(16) - 1672) <= 2, name);
    assert.equal(png.readUInt32BE(20), 941, name);
  }
});

test('standalone preview builds from the distribution files in a Unicode path', t => {
  const cwd = mkdtempSync(join(tmpdir(), '星空 test '));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  for (const name of [...images, script, 'StarryNative/dragon.mjs',
    'StarryNative/starry.css', 'StarryNative/preview.html.in']) {
    cpSync(join(root, name), join(cwd, name));
  }
  execFileSync(process.execPath, [script, 'preview'], { cwd });
  const page = readFileSync(join(cwd, 'StarryNative/preview.html'), 'utf8');
  assert.ok(!page.includes('/*SCENE*/'));
  assert.equal(page.match(/data:image\/png;base64,/g)?.length, images.length);
  assert.ok(page.includes('starry-cleanup'));
  assert.ok(!/<(?:script|img|link)\b[^>]*(?:src|href)=["']https?:/i.test(page));
});

test('rejects a URL instead of connecting to an arbitrary host', () => {
  const result = spawnSync(process.execPath, [script, 'https://example.invalid', '22', 'off'],
    { cwd: root, encoding: 'utf8' });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Invalid port/);
});
