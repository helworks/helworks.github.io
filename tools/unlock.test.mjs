import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { pathToFileURL } from 'node:url';

test('Replay button evidence expires when the receipt at the same URL changes', async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'helworks-unlock-'));
  t.after(() => fs.rmSync(root, {recursive: true, force: true}));
  const tool = path.join(root, 'tools', 'unlock.mjs');
  fs.mkdirSync(path.dirname(tool));
  fs.copyFileSync(new URL('./unlock.mjs', import.meta.url), tool);
  const write = (file, data) => {
    const dest = path.join(root, file);
    fs.mkdirSync(path.dirname(dest), {recursive: true});
    fs.writeFileSync(dest, JSON.stringify(data));
  };
  const platforms = [];
  const proof = (platform, feature) => `data/proof/${feature}/${platform}/receipt.json`;
  for (const platform of ['same', 'replaced', 'edited', 'withdrawn']) {
    const capabilities = {};
    platforms.push({platform, capabilities});
    for (const feature of ['pause', 'frameStep', 'saveLoad', 'restartReplay']) {
      const source = proof(platform, feature);
      const cell = capabilities[feature] = {status: 'footage', source};
      const receipt = {platform, feature, runId: 'r1', singleRun: true, passed: 1, total: 1,
                       fullReceiptSha256: 'a'.repeat(64)};
      if (feature === 'restartReplay') {
        cell.progress = {inputCoverage: {proof: source, runId: receipt.runId, fullReceiptSha256: receipt.fullReceiptSha256}};
        if (platform === 'replaced') receipt.runId = 'r2';
        if (platform === 'edited') receipt.fullReceiptSha256 = 'b'.repeat(64);
        if (platform === 'withdrawn') continue;
      }
      write(source, receipt);
    }
  }
  write('data/harnesses.json', {platforms});
  await import(pathToFileURL(tool));
  const after = JSON.parse(fs.readFileSync(path.join(root, 'data/harnesses.json')));
  for (const {platform, capabilities} of after.platforms) {
    assert.equal(Boolean(capabilities.restartReplay.progress?.inputCoverage), platform === 'same', platform);
  }
});
