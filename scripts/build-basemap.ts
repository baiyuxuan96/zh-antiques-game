// Builds the game's basemap from Natural Earth 1:10m data (public domain, https://www.naturalearthdata.com/).
// Output: public/data/basemap/{land,provinces,rivers,lakes}.json — simplified GeoJSON clipped to the
// East-Asian extent of historical Chinese civilisation (Tarim basin → Pacific, Mongolian steppe → South China Sea).
// No tile server or API key is needed at runtime.
//
// Prerequisite: the Natural Earth zips extracted under data/raw/naturalearth/ (see README).

import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './ingest/http';

const NE = join(ROOT, 'data', 'raw', 'naturalearth');
const OUT = join(ROOT, 'public', 'data', 'basemap');
const BBOX = '45,-2,160,62';
const mapshaper = join(ROOT, 'node_modules', 'mapshaper', 'bin', 'mapshaper');
mkdirSync(OUT, { recursive: true });

function run(args: string[]) {
  execFileSync(process.execPath, [mapshaper, ...args], { stdio: 'inherit' });
}

run([join(NE, 'ne_10m_admin_0_countries', 'ne_10m_admin_0_countries.shp'),
  '-clip', `bbox=${BBOX}`, '-simplify', '4%', 'keep-shapes',
  '-each', 'this.properties = {a3: ADM0_A3}', '-o', 'format=geojson', 'precision=0.001', join(OUT, 'land.json')]);

run([join(NE, 'ne_10m_admin_1_states_provinces', 'ne_10m_admin_1_states_provinces.shp'),
  '-filter', '["CHN","TWN","HKG","MAC"].indexOf(adm0_a3) > -1',
  '-simplify', '3%', 'keep-shapes',
  '-each', 'this.properties = {name: name_en || name, a3: adm0_a3}',
  '-innerlines', '-o', 'format=geojson', 'precision=0.001', join(OUT, 'provinces.json')]);

run([join(NE, 'ne_10m_rivers_lake_centerlines', 'ne_10m_rivers_lake_centerlines.shp'),
  '-clip', `bbox=${BBOX}`, '-filter', 'scalerank <= 6',
  '-simplify', '10%', '-each', 'this.properties = {name: name, rank: scalerank}',
  '-o', 'format=geojson', 'precision=0.001', join(OUT, 'rivers.json')]);

run([join(NE, 'ne_10m_lakes', 'ne_10m_lakes.shp'),
  '-clip', `bbox=${BBOX}`, '-filter', 'scalerank <= 5',
  '-simplify', '10%', '-each', 'this.properties = {name: name}',
  '-o', 'format=geojson', 'precision=0.001', join(OUT, 'lakes.json')]);

console.log('basemap written to', OUT);
