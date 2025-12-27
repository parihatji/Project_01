#!/usr/bin/env node
// scripts/precompute.js
// Read hotspot_reports_based.csv, aggregate by area over a sliding window,
// and write data/predictions.json atomically.

const fs = require('fs');
const path = require('path');

const argv = require('process').argv.slice(2);
function arg(name, def) {
  const i = argv.indexOf('--' + name);
  if (i >= 0 && i + 1 < argv.length) return argv[i + 1];
  return def;
}

const csvPath = arg('csv', path.join(__dirname, '..', 'hotspot_reports_based.csv'));
const csvDir = arg('dir', '');
const outPath = arg('out', path.join(__dirname, '..', 'data', 'predictions.json'));
const windowDays = parseInt(arg('window', '7'), 10) || 7;

// optional area centroids mapping
const centroidsPath = path.join(__dirname, '..', 'data', 'area_centroids.json');


function parseCSV(content) {
  const lines = content.split(/\r?\n/).filter(Boolean);
  if (lines.length === 0) return [];
  const header = lines[0].split(',').map(h => h.trim());
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const parts = lines[i].split(',');
    if (parts.length < header.length) continue;
    const obj = {};
    for (let j = 0; j < header.length; j++) {
      obj[header[j]] = parts[j] ? parts[j].trim() : '';
    }
    rows.push(obj);
  }
  return rows;
}

function isoDate(str) {
  // Accept YYYY-MM-DD and other ISO-like strings
  const d = new Date(str);
  if (isNaN(d.getTime())) return null;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function severityValue(s) {
  if (!s) return 0;
  s = s.toLowerCase();
  if (s.indexOf('severe') >= 0 || s.indexOf('critical') >= 0) return 1;
  if (s.indexOf('mild') >= 0 || s.indexOf('medium') >= 0) return 0.5;
  return 0;
}

try {
  let rows = [];
  if (csvDir) {
    const dirPath = path.isAbsolute(csvDir) ? csvDir : path.join(__dirname, '..', csvDir);
    if (fs.existsSync(dirPath) && fs.statSync(dirPath).isDirectory()) {
      const files = fs.readdirSync(dirPath).filter(f => f.toLowerCase().endsWith('.csv'));
      files.forEach(f => {
        try {
          const raw = fs.readFileSync(path.join(dirPath, f), 'utf8');
          rows = rows.concat(parseCSV(raw));
        } catch (e) { console.warn('Failed read', f, e.message); }
      });
    } else {
      console.warn('CSV dir not found:', dirPath);
    }
  } else {
    const raw = fs.readFileSync(csvPath, 'utf8');
    rows = parseCSV(raw);
  }

  // normalize rows and extract date
  const normalized = rows.map(r => {
    return {
      date: r.date || r.Date || r.timestamp || r.datetime || '',
      area: r.area || r.Area || r.location || '',
      reports_submitted: parseInt(r.reports_submitted || r.reports || r.count || '0', 10) || 0,
      hotspot_status: r.hotspot_status || r.status || '',
    };
  }).filter(r => r.area && r.date);

  if (normalized.length === 0) {
    console.error('No valid rows found in CSV:', csvPath);
  }

  // find max date in CSV
  let maxDate = null;
  normalized.forEach(r => {
    const d = isoDate(r.date);
    if (!d) return;
    if (!maxDate || d > maxDate) maxDate = d;
  });
  if (!maxDate) maxDate = new Date();

  const windowStart = new Date(maxDate);
  windowStart.setDate(windowStart.getDate() - (windowDays - 1));

  // group by area
  const groups = Object.create(null);
  normalized.forEach(r => {
    const d = isoDate(r.date);
    if (!d) return;
    if (d < windowStart) return; // outside window
    const key = r.area;
    if (!groups[key]) groups[key] = { area: key, samples: [], reports_total: 0, severity_acc: 0, severity_weight: 0, statusCounts: {} };
    groups[key].samples.push({ date: r.date, reports_submitted: r.reports_submitted, hotspot_status: r.hotspot_status });
    groups[key].reports_total += r.reports_submitted;
    const sv = severityValue(r.hotspot_status);
    groups[key].severity_acc += sv * r.reports_submitted;
    groups[key].severity_weight += r.reports_submitted;
    const s = r.hotspot_status || 'Unknown';
    groups[key].statusCounts[s] = (groups[key].statusCounts[s] || 0) + 1;
  });

  // try to load centroid mapping
  let centroids = {};
  try {
    if (fs.existsSync(centroidsPath)) centroids = JSON.parse(fs.readFileSync(centroidsPath, 'utf8')) || {};
  } catch (e) { console.warn('Failed to load centroids:', e.message); }

  const areas = Object.keys(groups).map(areaKey => {
    const g = groups[areaKey];
    const avg = g.reports_total / windowDays;
    const severity_score = g.severity_weight > 0 ? g.severity_acc / g.severity_weight : 0;
    // determine dominant status
    let dominant = null;
    let best = 0;
    Object.keys(g.statusCounts).forEach(k => { if (g.statusCounts[k] > best) { best = g.statusCounts[k]; dominant = k; } });
    const cent = centroids[g.area] || {};
    return {
      area: g.area,
      window_start: windowStart.toISOString().slice(0,10),
      window_end: maxDate.toISOString().slice(0,10),
      reports_total: g.reports_total,
      reports_avg_per_day: Number(avg.toFixed(2)),
      severity_score: Number(severity_score.toFixed(3)),
      dominant_status: dominant || 'Unknown',
      samples: g.samples.slice(-7).reverse(),
      lat: (typeof cent.lat === 'number') ? cent.lat : null,
      lon: (typeof cent.lon === 'number') ? cent.lon : null
    };
  });

  const out = {
    generated_at: new Date().toISOString(),
    window_days: windowDays,
    areas: areas
  };

  // ensure out dir exists
  const outDir = path.dirname(outPath);
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

  const tmp = outPath + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(out, null, 2), 'utf8');
  fs.renameSync(tmp, outPath);
  console.log('Wrote', outPath, 'areas:', areas.length);
  process.exit(0);
} catch (err) {
  console.error('Error in precompute:', err.message || err);
  process.exit(2);
}
