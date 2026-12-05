// Install the official validator with: npm ci --prefix tools/style-validation
const fs = require('node:fs');
const path = require('node:path');
const {validateStyleMin} = require('../tools/style-validation/node_modules/@maplibre/maplibre-gl-style-spec');
const root = path.join(__dirname, '../app/src/main/assets/styles');
const files = fs.readdirSync(root).filter(n => n.endsWith('.json'));
let total = 0;
const styles = new Map();
for (const file of files) {
  const style = JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
  styles.set(file, style);
  const errors = validateStyleMin(style);
  for (const error of errors) console.error(`${file}: ${error.message}`);
  total += errors.length;
}

function structure(style) {
  return JSON.stringify(style.layers.map(layer => [
    layer.id,
    layer.type,
    layer['source-layer'] || '',
    layer.minzoom ?? '',
    layer.maxzoom ?? '',
    layer.filter || null,
    layer.type === 'symbol' ? layer.layout : null,
  ]));
}

const dayFiles = files.filter(file => !file.endsWith('_night.json') && !file.startsWith('division_holo'));
if (dayFiles.length !== 39) {
  console.error(`Expected 39 world day styles; found ${dayFiles.length}`);
  total += 1;
}
const signatures = new Set();
for (const file of dayFiles) {
  const style = styles.get(file);
  const meta = style.metadata || {};
  for (const key of ['waypoint:land-order', 'waypoint:feature-order', 'waypoint:road-order', 'waypoint:label-priority']) {
    if (typeof meta[key] !== 'string' || !meta[key]) {
      console.error(`${file}: missing structural grammar metadata ${key}`);
      total += 1;
    }
  }
  signatures.add(structure(style));
  const nightFile = file.replace(/\.json$/, '_night.json');
  const night = styles.get(nightFile);
  if (!night || structure(style) !== structure(night)) {
    console.error(`${file}: day and night layer structures differ`);
    total += 1;
  }
}
if (signatures.size !== 39) {
  console.error(`Expected 39 structurally distinct world styles; found ${signatures.size}`);
  total += 1;
}

for (const file of ['gta_vi.json', 'gta_vi_night.json']) {
  const style = styles.get(file);
  if (!style) {
    console.error(`Missing required GTA VI style: ${file}`);
    total += 1;
    continue;
  }
  const ids = style.layers.map(layer => layer.id);
  const index = id => ids.indexOf(id);
  const required = [
    'waypoint-building-footprint-shadow',
    'waypoint-buildings',
    'waypoint-buildings-3d',
    'gta-vi-motorway-shoulder',
    'waypoint-bridge-structure',
    'waypoint-bridge-deck',
    'waypoint-city-labels',
  ];
  for (const id of required) {
    if (index(id) < 0) {
      console.error(`${file}: missing GTA VI cartography layer ${id}`);
      total += 1;
    }
  }
  if (!(index('waypoint-building-footprint-shadow') < index('waypoint-buildings') &&
        index('waypoint-buildings') < index('waypoint-buildings-3d'))) {
    console.error(`${file}: building shadow/fill/extrusion order is invalid`);
    total += 1;
  }
  if (!(index('gta-vi-motorway-shoulder') < index('waypoint-bridge-structure') &&
        index('waypoint-bridge-structure') < index('waypoint-bridge-deck') &&
        index('waypoint-bridge-deck') < index('waypoint-city-labels'))) {
    console.error(`${file}: bridge deck must render above roads but below labels`);
    total += 1;
  }
  const extrusion = style.layers.find(layer => layer.id === 'waypoint-buildings-3d');
  if (extrusion?.type !== 'fill-extrusion' ||
      extrusion['source-layer'] !== 'building' ||
      extrusion.paint?.['fill-extrusion-vertical-gradient'] !== true) {
    console.error(`${file}: 3D building extrusion is incomplete`);
    total += 1;
  }
  const shadow = style.layers.find(layer => layer.id === 'waypoint-building-footprint-shadow');
  if (shadow?.type !== 'fill' || shadow['source-layer'] !== 'building') {
    console.error(`${file}: building footprint shadow must use building polygons`);
    total += 1;
  }
  const bridge = style.layers.find(layer => layer.id === 'waypoint-bridge-structure');
  const deck = style.layers.find(layer => layer.id === 'waypoint-bridge-deck');
  if (bridge?.['source-layer'] !== 'transportation' ||
      deck?.['source-layer'] !== 'transportation' ||
      JSON.stringify(bridge.filter) !== JSON.stringify(deck.filter)) {
    console.error(`${file}: bridge casing and deck must share transportation bridge metadata`);
    total += 1;
  }
}

console.log(`${files.length} styles checked; ${total} errors; ${signatures.size} distinct world map grammars`);
process.exitCode = total ? 1 : 0;
