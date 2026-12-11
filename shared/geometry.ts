// Minimal planar geometry on [lon, lat] GeoJSON coordinates — enough for "is the pin inside the area"
// and "how far is it from the area's border". No dependencies, so it runs in the browser and in scripts.

export type Ring = number[][];               // [[lon, lat], …]
export type Polygon = Ring[];                // outer ring + holes
export type AreaGeometry = { type: 'Polygon'; coordinates: Polygon } | { type: 'MultiPolygon'; coordinates: Polygon[] };

export function polygonsOf(g: AreaGeometry): Polygon[] {
  return g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
}

function inRing(lon: number, lat: number, ring: Ring): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]; const [xj, yj] = ring[j];
    if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export function pointInGeometry(lat: number, lon: number, g: AreaGeometry): boolean {
  return polygonsOf(g).some(([outer, ...holes]) => inRing(lon, lat, outer) && !holes.some((h) => inRing(lon, lat, h)));
}

/** Distance in km from a point to the nearest border of the geometry (0 if inside). */
export function distanceToGeometryKm(lat: number, lon: number, g: AreaGeometry): number {
  if (pointInGeometry(lat, lon, g)) return 0;
  // Local equirectangular projection around the point: accurate to well under 1% at these distances.
  const kx = 111.32 * Math.cos((lat * Math.PI) / 180);
  const ky = 110.57;
  let best = Infinity;
  for (const poly of polygonsOf(g)) {
    for (const ring of poly) {
      for (let i = 1; i < ring.length; i++) {
        const ax = (ring[i - 1][0] - lon) * kx, ay = (ring[i - 1][1] - lat) * ky;
        const bx = (ring[i][0] - lon) * kx, by = (ring[i][1] - lat) * ky;
        const dx = bx - ax, dy = by - ay;
        const len2 = dx * dx + dy * dy;
        const t = len2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len2)) : 0;
        const px = ax + t * dx, py = ay + t * dy;
        best = Math.min(best, Math.hypot(px, py));
      }
    }
  }
  return best;
}

/** Area-weighted centroid of the largest polygon's outer ring ([lat, lon]). */
export function centroid(g: AreaGeometry): [number, number] {
  let bestA = -1; let best: [number, number] = [0, 0];
  for (const [outer] of polygonsOf(g)) {
    let a = 0, cx = 0, cy = 0;
    for (let i = 0, j = outer.length - 1; i < outer.length; j = i++) {
      const f = outer[j][0] * outer[i][1] - outer[i][0] * outer[j][1];
      a += f; cx += (outer[j][0] + outer[i][0]) * f; cy += (outer[j][1] + outer[i][1]) * f;
    }
    if (Math.abs(a) > bestA && a !== 0) { bestA = Math.abs(a); best = [cy / (3 * a), cx / (3 * a)]; }
  }
  return best;
}
