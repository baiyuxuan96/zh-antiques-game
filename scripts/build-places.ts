// Builds public/data/places.json: one dissolved, simplified boundary polygon per gazetteer place.
// Inputs (data/raw/boundaries/, from https://www.geoboundaries.org/api/current/gbOpen/CHN/ADM{1,2}/):
//   chn_ADM1.geojson  provinces            (public domain)
//   chn_ADM2.geojson  county-level units   (PDDL)
// Area rules: shared/areas.ts. Prints a resolution report so every attribution can be checked by eye.

import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './ingest/http';
import { PLACES, PLACE_BY_ID, haversineKm, type Place } from '../shared/gazetteer';
import { AREA_SPECS, CITY_KM, type AreaSpec } from '../shared/areas';
import { centroid, pointInGeometry, type AreaGeometry } from '../shared/geometry';

interface Feature { properties: Record<string, any>; geometry: AreaGeometry }
const RAW = join(ROOT, 'data', 'raw', 'boundaries');
const load = (f: string): Feature[] => JSON.parse(readFileSync(join(RAW, f), 'utf8')).features;

const adm1 = load('chn_ADM1.geojson');
const adm2 = load('chn_ADM2.geojson').map((f) => ({ ...f, c: centroid(f.geometry) }));

// Province id → ADM1 feature (the one containing the province's representative point).
const provinceFeature = new Map<string, Feature>();
for (const p of PLACES.filter((x) => x.kind === 'province')) {
  const f = adm1.find((a) => pointInGeometry(p.lat, p.lon, a.geometry));
  if (!f) throw new Error(`no ADM1 polygon contains province ${p.id}`);
  provinceFeature.set(p.id, f);
}
const provinceOfPoint = (lat: number, lon: number): string | undefined =>
  [...provinceFeature].find(([, f]) => pointInGeometry(lat, lon, f.geometry))?.[0];
const countyProvince = adm2.map((c) => provinceOfPoint(c.c[0], c.c[1]));

function defaultSpec(p: Place): AreaSpec {
  if (p.kind === 'province') return { type: 'provinces', ids: [p.id] };
  return { type: 'city' };
}

function resolve(spec: AreaSpec, place: Place): { features: Feature[]; label: string } {
  switch (spec.type) {
    case 'counties-named': {
      const fs = spec.names.map((n) => {
        const cands = adm2.filter((c) => c.properties.shapeName === n);
        if (!cands.length) throw new Error(`no county named ${n} (${place.id})`);
        return cands.reduce((a, b) => (haversineKm(place.lat, place.lon, a.c[0], a.c[1]) < haversineKm(place.lat, place.lon, b.c[0], b.c[1]) ? a : b));
      });
      return { features: fs, label: `named: ${spec.names.join(' + ')}` };
    }
    case 'provinces':
      return { features: spec.ids.map((id) => provinceFeature.get(id)!), label: `provinces: ${spec.ids.join(', ')}` };
    case 'counties-at': {
      const fs = spec.points.map(([lat, lon]) => {
        const f = adm2.find((c) => pointInGeometry(lat, lon, c.geometry))
          ?? adm2.reduce((a, b) => (haversineKm(lat, lon, a.c[0], a.c[1]) < haversineKm(lat, lon, b.c[0], b.c[1]) ? a : b));
        return f;
      });
      return { features: fs, label: fs.map((f) => f.properties.shapeName).join(' + ') };
    }
    case 'city': {
      const km = spec.km ?? CITY_KM;
      const home = adm2.find((c) => pointInGeometry(place.lat, place.lon, c.geometry));
      const prov = provinceOfPoint(place.lat, place.lon);
      const near = adm2.filter((c, i) => countyProvince[i] === prov && haversineKm(place.lat, place.lon, c.c[0], c.c[1]) <= km);
      const fs = [...new Set([...(home ? [home] : []), ...near])];
      return { features: fs, label: `city area: ${fs.length} counties within ${km} km in ${prov}${home ? ` (centre: ${home.properties.shapeName})` : ''}` };
    }
    case 'counties-near': {
      const fs = adm2.filter((c, i) => spec.provinces.includes(countyProvince[i] ?? '') && haversineKm(spec.center[0], spec.center[1], c.c[0], c.c[1]) <= spec.km);
      return { features: fs, label: `${fs.length} counties within ${spec.km} km in ${spec.provinces.join('/')}` };
    }
  }
}

const out: { type: 'Feature'; properties: { pid: string }; geometry: AreaGeometry }[] = [];
const report: string[] = [];
for (const p of PLACES) {
  const spec = AREA_SPECS[p.id] ?? defaultSpec(p);
  const { features, label } = resolve(spec, p);
  if (!features.length) throw new Error(`area for ${p.id} is empty`);
  for (const f of features) out.push({ type: 'Feature', properties: { pid: p.id }, geometry: f.geometry });
  const inside = features.some((f) => pointInGeometry(p.lat, p.lon, f.geometry));
  report.push(`${p.id.padEnd(26)} ${inside ? ' ' : '!'} ${label}`);
}

// One file per place: the same county/province often belongs to several areas (Henan is in "Henan",
// "Northern China" and "Yellow River valley"), and a shared topology would give each polygon to only one.
const tmpIn = join(ROOT, 'data', 'raw', 'boundaries', 'tmp-in');
const tmpOut = join(ROOT, 'data', 'raw', 'boundaries', 'tmp-out');
rmSync(tmpIn, { recursive: true, force: true }); rmSync(tmpOut, { recursive: true, force: true });
mkdirSync(tmpIn, { recursive: true }); mkdirSync(tmpOut, { recursive: true });
const pids = [...new Set(out.map((f) => f.properties.pid))];
for (const pid of pids) {
  writeFileSync(join(tmpIn, `${pid}.json`), JSON.stringify({ type: 'FeatureCollection', features: out.filter((f) => f.properties.pid === pid) }));
}
execFileSync(process.execPath, [join(ROOT, 'node_modules', 'mapshaper', 'bin', 'mapshaper'),
  '-i', ...pids.map((p) => join(tmpIn, `${p}.json`)),
  '-dissolve2', 'pid', '-simplify', 'interval=1500', 'keep-shapes', '-o', 'format=geojson', 'precision=0.001', tmpOut + '/'], { stdio: 'inherit' });

// Collect as { placeId: geometry } for the client.
const dest = join(ROOT, 'public', 'data', 'places.json');
const byId: Record<string, AreaGeometry> = {};
for (const pid of pids) {
  const fc = JSON.parse(readFileSync(join(tmpOut, `${pid}.json`), 'utf8'));
  const g = fc.features.find((f: any) => f.geometry)?.geometry;
  if (g) byId[pid] = g;
}
writeFileSync(dest, JSON.stringify(byId));
// After simplification, every place's marker point must still lie inside its own area.
const outside = PLACES.filter((p) => !byId[p.id] || !pointInGeometry(p.lat, p.lon, byId[p.id]));
if (outside.length) report.push('', `WARNING marker outside simplified area: ${outside.map((p) => p.id).join(', ')}`);
writeFileSync(join(ROOT, 'data', 'reports', 'places.txt'), report.join('\n') + '\n');
console.log(report.join('\n'));
console.log(`\n${Object.keys(byId).length} place areas → ${dest}`);
void PLACE_BY_ID;
