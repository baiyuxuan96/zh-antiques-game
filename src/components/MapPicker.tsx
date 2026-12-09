import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { PLACES } from '../../shared/gazetteer';
import { useI18n } from '../i18n';

const BASE = import.meta.env.BASE_URL;
let basemap: Promise<Record<string, GeoJSON.FeatureCollection>> | null = null;
function loadBasemap() {
  basemap ??= Promise.all(['land', 'lakes', 'rivers', 'provinces'].map((n) =>
    fetch(`${BASE}data/basemap/${n}.json`).then((r) => r.json()).then((j) => [n, j] as const),
  )).then((pairs) => Object.fromEntries(pairs));
  return basemap;
}

export interface LatLon { lat: number; lon: number }
export interface RevealInfo { answer: LatLon & { radiusKm: number }; pin: LatLon | null }

interface Props {
  pin: LatLon | null;
  onPin?: (p: LatLon) => void;
  reveal?: RevealInfo | null;
  /** Bumped by the parent when the map becomes visible (mobile tabs), so Leaflet can re-measure. */
  visibleKey?: string | number;
  compact?: boolean;
}

const css = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

const pinIcon = (cls: string, glyph = '') => L.divIcon({ className: `map-pin ${cls}`, html: `<span>${glyph}</span>`, iconSize: [28, 28], iconAnchor: [14, 28] });

export function MapPicker({ pin, onPin, reveal, visibleKey, compact }: Props) {
  const { lang, loc } = useI18n();
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const pinLayer = useRef<L.LayerGroup | null>(null);
  const labelLayer = useRef<L.LayerGroup | null>(null);
  const onPinRef = useRef(onPin);
  onPinRef.current = onPin;

  // Create the map once.
  useEffect(() => {
    if (!el.current || map.current) return;
    const m = L.map(el.current, {
      zoomControl: true, attributionControl: true, minZoom: 3, maxZoom: 9, zoomSnap: 0.5,
      maxBounds: L.latLngBounds([5, 60], [60, 150]), maxBoundsViscosity: 0.8, worldCopyJump: false,
    }).setView([33.5, 108], compact ? 3.5 : 4);
    m.attributionControl.setPrefix(false).addAttribution('Natural Earth');
    map.current = m;
    pinLayer.current = L.layerGroup().addTo(m);
    labelLayer.current = L.layerGroup().addTo(m);
    m.on('click', (e: L.LeafletMouseEvent) => onPinRef.current?.({ lat: e.latlng.lat, lon: e.latlng.lng }));
    const syncZoomClass = () => el.current?.setAttribute('data-zoom', String(Math.floor(m.getZoom())));
    m.on('zoomend', syncZoomClass); syncZoomClass();

    loadBasemap().then((bm) => {
      if (!map.current) return;
      L.geoJSON(bm.land, { style: { color: css('--map-coast'), weight: 0.8, fillColor: css('--map-land'), fillOpacity: 1 }, interactive: false }).addTo(m);
      L.geoJSON(bm.provinces, { style: { color: css('--map-border'), weight: 0.7, dashArray: '2 3', fill: false }, interactive: false }).addTo(m);
      L.geoJSON(bm.lakes, { style: { color: css('--map-water'), weight: 0.5, fillColor: css('--map-water'), fillOpacity: 0.9 }, interactive: false }).addTo(m);
      L.geoJSON(bm.rivers, { style: (f) => ({ color: css('--map-river'), weight: (f?.properties?.rank ?? 6) <= 3 ? 1.6 : 0.9, opacity: 0.9 }), interactive: false }).addTo(m);
    }).catch(() => { /* map still usable without basemap */ });
    return () => { m.remove(); map.current = null; };
  }, [compact]);

  // Province labels in the current language.
  useEffect(() => {
    const layer = labelLayer.current;
    if (!layer) return;
    layer.clearLayers();
    for (const p of PLACES) {
      if (p.kind !== 'province' || ['beijing', 'tianjin', 'shanghai', 'hongkong', 'chongqing'].includes(p.id)) continue;
      L.marker([p.lat, p.lon], { interactive: false, keyboard: false, icon: L.divIcon({ className: 'map-label', html: `<span>${loc(p.name)}</span>`, iconSize: [0, 0] }) }).addTo(layer);
    }
  }, [lang, loc]);

  // Pins & reveal overlays.
  useEffect(() => {
    const m = map.current; const layer = pinLayer.current;
    if (!m || !layer) return;
    layer.clearLayers();
    if (reveal) {
      const a = reveal.answer;
      const circle = L.circle([a.lat, a.lon], { radius: a.radiusKm * 1000, color: css('--vermilion'), weight: 1.5, fillColor: css('--vermilion'), fillOpacity: 0.12, interactive: false }).addTo(layer);
      L.marker([a.lat, a.lon], { icon: pinIcon('pin-answer', '印'), interactive: false }).addTo(layer);
      // Frame the whole attributed area plus the player's pin.
      const b = circle.getBounds();
      if (reveal.pin) {
        L.polyline([[reveal.pin.lat, reveal.pin.lon], [a.lat, a.lon]], { color: css('--ink-2'), weight: 1.5, dashArray: '5 5', interactive: false }).addTo(layer);
        L.marker([reveal.pin.lat, reveal.pin.lon], { icon: pinIcon('pin-guess'), interactive: false }).addTo(layer);
        b.extend([reveal.pin.lat, reveal.pin.lon]);
      }
      m.flyToBounds(b.pad(0.15), { maxZoom: 6.5, duration: 0.6 });
    } else if (pin) {
      const mk = L.marker([pin.lat, pin.lon], { icon: pinIcon('pin-guess'), draggable: true, autoPan: true }).addTo(layer);
      mk.on('dragend', () => { const ll = mk.getLatLng(); onPinRef.current?.({ lat: ll.lat, lon: ll.lng }); });
    }
  }, [pin?.lat, pin?.lon, reveal]);

  // Reset to the default view for each new object.
  useEffect(() => {
    if (!reveal && !pin) map.current?.setView([33.5, 108], compact ? 3.5 : 4, { animate: false });
  }, [reveal, pin, compact]);

  useEffect(() => { const t = setTimeout(() => map.current?.invalidateSize(), 50); return () => clearTimeout(t); }, [visibleKey]);

  // Leaflet owns the inner element's classes; React only styles the wrapper (re-rendering className on the
  // Leaflet container would strip leaflet-container and its overflow clipping).
  return (
    <div className={`map ${onPin && !reveal ? 'map-interactive' : ''}`}>
      <div ref={el} className="map-inner" role="application" aria-label="Map" />
    </div>
  );
}
