#!/usr/bin/env node
// scripts/watcher.js
// Watch the CSV and run precompute.js on stable changes (debounced)

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const argv = require('process').argv.slice(2);
function arg(name, def) {
  const i = argv.indexOf('--' + name);
  if (i >= 0 && i + 1 < argv.length) return argv[i + 1];
  return def;
}

const csvPath = arg('csv', path.join(__dirname, '..', 'hotspot_reports_based.csv'));
const csvDir = arg('dir', '');
const outPath = arg('out', path.join(__dirname, '..', 'data', 'predictions.json'));
const debounceMs = parseInt(arg('debounce', '600'), 10) || 600;

let timer = null;
let lastSize = null;

function runPrecompute() {
  console.log('Running precompute...');
  const child = spawn(process.execPath, [path.join(__dirname, 'precompute.js'), '--csv', csvPath, '--out', outPath], { stdio: 'inherit' });
  child.on('exit', code => {
    console.log('precompute exit', code);
  });
}

function scheduleRun() {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    // basic stable-file check
    try {
      const s = fs.statSync(csvPath);
      if (lastSize === s.size) {
        runPrecompute();
      } else {
        lastSize = s.size;
        scheduleRun();
      }
    } catch (e) {
      console.error('Error stat:', e.message || e);
    }
  }, debounceMs);
}

if (csvDir) {
  const dirPath = path.isAbsolute(csvDir) ? csvDir : path.join(__dirname, '..', csvDir);
  console.log('Watching directory', dirPath);
  try {
    fs.watch(dirPath, { persistent: true }, (event, filename) => {
      if (!filename) return;
      if (filename.toLowerCase().endsWith('.csv')) scheduleRun();
    });
  } catch (e) { console.error('Failed to watch dir:', e.message); }
} else {
  console.log('Watching', csvPath);
  fs.watchFile(csvPath, { interval: 500 }, (curr, prev) => {
    if (curr.mtimeMs === prev.mtimeMs) return;
    scheduleRun();
  });
}

// Run initially once
scheduleRun();
