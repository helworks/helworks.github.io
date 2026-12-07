// Demo Disc tracker unlocker. No dependencies; run with: node tools/unlock.mjs [--check]
//
// Reads the material delivered under data/proof/<column>/<platform>/ and sets the status of each
// tracker cell in data/harnesses.json. It trusts the receipt and checks its form; it does not judge
// how well a qualification was done.
//
// A cell is unlocked ("verified") when all of these hold:
//   1. receipt.json exists, names the same platform and column, and has passed === total > 0;
//   2. if a clip manifest exists, every video it names exists and is at most 2,000,000 bytes;
//   3. the same platform is already unlocked in the previous column (sprint order).
// A cell that is "verified" without meeting them goes back to the status and text it had before.
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const DATA = path.join(ROOT, 'data', 'harnesses.json');
const PROOF = path.join(ROOT, 'data', 'proof');
const ORDER = ['pause', 'frameStep', 'saveLoad', 'restartReplay', 'timelineSeek', 'codeRerun'];
const MAX_CLIP_BYTES = 2_000_000;
const checkOnly = process.argv.includes('--check');

const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^﻿/, ''));

/** Returns { ok, reasons, receipt } for one cell's delivered material. */
function inspect(column, platform) {
  const dir = path.join(PROOF, column, platform);
  const reasons = [];
  const receiptFile = path.join(dir, 'receipt.json');
  if (!fs.existsSync(receiptFile)) return { ok: false, reasons: ['no receipt.json'], receipt: null };
  let receipt;
  try { receipt = readJson(receiptFile); } catch (e) { return { ok: false, reasons: ['receipt.json is not valid JSON'], receipt: null }; }
  if (receipt.platform !== platform) reasons.push(`receipt platform is "${receipt.platform}"`);
  if (receipt.feature !== column) reasons.push(`receipt feature is "${receipt.feature}"`);
  const { passed, total } = receipt;
  if (!Number.isInteger(passed) || !Number.isInteger(total) || total <= 0) reasons.push('receipt has no integer passed/total');
  else if (passed !== total) reasons.push(`receipt is ${passed}/${total}`);
  const manifestFile = path.join(dir, 'manifest.json');
  if (fs.existsSync(manifestFile)) {
    try {
      const manifest = readJson(manifestFile);
      for (const key of ['video', 'videoFallback']) {
        const name = manifest[key];
        if (!name) { if (key === 'video') reasons.push('manifest names no video'); continue; }
        const file = path.join(dir, path.basename(name));
        if (!fs.existsSync(file)) reasons.push(`${name} is missing`);
        else if (fs.statSync(file).size > MAX_CLIP_BYTES) reasons.push(`${name} is over ${MAX_CLIP_BYTES} bytes`);
      }
    } catch (e) { reasons.push('manifest.json is not valid JSON'); }
  }
  return { ok: reasons.length === 0, reasons, receipt };
}

const raw = fs.readFileSync(DATA, 'utf8');
const data = JSON.parse(raw);
const changes = [];
const held = [];

for (const entry of data.platforms) {
  let previousUnlocked = true;
  for (const column of ORDER) {
    const cell = entry.capabilities[column];
    if (!cell) { previousUnlocked = false; continue; }
    const material = inspect(column, entry.platform);
    const reasons = [...material.reasons];
    if (material.ok && !previousUnlocked) reasons.push('previous column is not unlocked');
    const unlock = material.ok && previousUnlocked;
    if (unlock && cell.status !== 'verified') {
      cell.before = { status: cell.status, scope: cell.scope, scopeEn: cell.scopeEn, scopeEs: cell.scopeEs, source: cell.source };
      cell.status = 'verified';
      const r = material.receipt;
      const date = typeof r.date === 'string' ? r.date : new Date().toISOString().slice(0, 10);
      cell.scope = r.summary || `Executado em ${date} no Demo Disc: ${r.passed}/${r.total} verificações.`;
      cell.scopeEn = r.summaryEn || `Run on ${date} on the Demo Disc: ${r.passed}/${r.total} checks.`;
      cell.scopeEs = r.summaryEs || `Ejecutado el ${date} en el Demo Disc: ${r.passed}/${r.total} comprobaciones.`;
      cell.source = `data/proof/${column}/${entry.platform}/receipt.json`;
      changes.push(`unlocked ${entry.platform} ${column} (${r.passed}/${r.total})`);
    } else if (!unlock && cell.status === 'verified') {
      if (cell.before) { for (const [key, value] of Object.entries(cell.before)) { if (value === undefined) delete cell[key]; else cell[key] = value; } }
      else cell.status = 'unverified';
      delete cell.before;
      changes.push(`locked ${entry.platform} ${column}: ${reasons.join('; ')}`);
    } else if (!unlock && material.receipt) {
      held.push(`${entry.platform} ${column}: ${reasons.join('; ')}`);
    }
    previousUnlocked = cell.status === 'verified';
  }
}

for (const line of held) console.log(`held     ${line}`);
for (const line of changes) console.log(line);
if (!changes.length) { console.log('no changes'); process.exit(0); }
if (checkOnly) { console.log('check only: nothing written'); process.exit(1); }
data.updatedAt = new Date().toISOString();
const newline = raw.includes('\r\n') ? '\r\n' : '\n';
fs.writeFileSync(DATA, JSON.stringify(data, null, 2).replace(/\n/g, newline) + (raw.endsWith('\n') ? newline : ''));
console.log(`wrote data/harnesses.json (${changes.length} change(s))`);
