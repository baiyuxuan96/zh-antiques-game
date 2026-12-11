import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { PLACES } from '../../shared/gazetteer';
import { LANDMARKS } from '../../shared/landmarks';
import { useI18n } from '../i18n';
import type { AreaGeometry } from '../../shared/geometry';

const BASE = import.meta.env.BASE_URL;
let basemap: Promise<Record<string, GeoJSON.FeatureCollection>> | null = null;
function loadBasemap() {
  basemap ??= Promise.all(['land', 'lakes', 'rivers', 'provinces'].map((n) =>
    fetch(`${BASE}data/basemap/${n}.json`).then((r) => r.json()).then((j) => [n, j] as const),
  )).then((pairs) => Object.fromEntries(pairs));
  return basemap;
}

export interface LatLon { lat: number; lon: number }
export interface RevealInfo {
  answer: LatLon & { radiusKm: number; areas?: AreaGeometry[] };
  pin: LatLon | null;
  /** Caption drawn beside the accepted area (results page), e.g. "LAKE TAI REGION · c. 2500 BCE". */
  label?: { title: string; sub?: string };
}
/** Results overview: every object's answer (numbered) and the player's pin for it. */
export interface OverviewMarker extends LatLon { n: number; pin: LatLon | null; areas?: AreaGeometry[] }

interface Props {
  pin: LatLon | null;
  onPin?: (p: LatLon) => void;
  reveal?: RevealInfo | null;
  /** Bumped by the parent when the map becomes visible (mobile tabs), so Leaflet can re-measure. */
  visibleKey?: string | number;
  compact?: boolean;
  /** Pixels on the right covered by an overlay panel; framing keeps the map's subject clear of it. */
  padRight?: number;
  /** Pixels at the bottom covered by an overlay (results thumbnail strip). */
  padBottom?: number;
  /** Other players' guesses, drawn as small dots (results page). */
  others?: LatLon[] | null;
  /** Overview of all answers (results page "Today's game"). */
  markers?: OverviewMarker[] | null;
  /** Results page: draw the accepted area in a lighter style so other players' dots stay visible. */
  mildArea?: boolean;
}

/** Default view: the historical heartland from the Hexi corridor to the coast, Manchuria to Hainan. */
const CHINA_BOUNDS = L.latLngBounds([18, 88], [48, 128]);

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const css = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

const pinIcon = (cls: string, glyph = '') => L.divIcon({ className: `map-pin ${cls}`, html: `<span>${glyph}</span>`, iconSize: [28, 28], iconAnchor: [14, 28] });

export function MapPicker({ pin, onPin, reveal, visibleKey, compact, padRight = 0, padBottom = 0, others, markers, mildArea }: Props) {
  const { lang, loc } = useI18n();
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const pinLayer = useRef<L.LayerGroup | null>(null);
  const labelLayer = useRef<L.LayerGroup | null>(null);
  const onPinRef = useRef(onPin);
  onPinRef.current = onPin;
  /** What the map last framed, so it can be re-framed after a resize. */
  const lastFit = useRef<{ bounds: L.LatLngBounds; maxZoom?: number } | null>(null);
  /** True while the player has an unconfirmed pin down (don't move the map under them). */
  const pinRef = useRef(false);
  pinRef.current = !!pin && !reveal;
  const padRef = useRef(padRight);
  padRef.current = padRight;
  const padBottomRef = useRef(padBottom);
  padBottomRef.current = padBottom;
  /** Fit options that keep content clear of the side panel and the bottom action button. */
  const fit = (extra: L.FitBoundsOptions = {}): L.FitBoundsOptions => {
    const w = el.current?.clientWidth ?? 0;
    const right = w > 700 ? padRef.current : 0;
    return { paddingTopLeft: [20, 20], paddingBottomRight: [right, w > 700 ? Math.max(70, padBottomRef.current) : 20], animate: false, ...extra };
  };

  // Create the map once.
  useEffect(() => {
    if (!el.current || map.current) return;
    const m = L.map(el.current, {
      zoomControl: true, attributionControl: true, minZoom: 3, maxZoom: 9, zoomSnap: 0.25,
      maxBounds: L.latLngBounds([5, 60], [60, 150]), maxBoundsViscosity: 0.8, worldCopyJump: false,
    }).setView([33.5, 108], 4);
    // Fitting needs a real size; on phones the map is created inside a hidden tab.
    if (el.current.clientWidth > 0) m.fitBounds(CHINA_BOUNDS, fit());
    m.attributionControl.setPrefix(false).addAttribution('Natural Earth');
    map.current = m;
    pinLayer.current = L.layerGroup().addTo(m);
    labelLayer.current = L.layerGroup().addTo(m);
    m.on('click', (e: L.LeafletMouseEvent) => onPinRef.current?.({ lat: e.latlng.lat, lon: e.latlng.lng }));
    const syncZoomClass = () => el.current?.setAttribute('data-zoom', String(Math.floor(m.getZoom())));
    m.on('zoomend', syncZoomClass); syncZoomClass();

    // The basemap lives in its own pane *below* the overlay pane, so answer areas and guesses always draw on
    // top of it — even when the basemap finishes loading after them (e.g. on the object page).
    m.createPane('basemap').style.zIndex = '250';
    const pane = 'basemap';
    loadBasemap().then((bm) => {
      if (!map.current) return;
      L.geoJSON(bm.land, { pane, style: { color: css('--map-coast'), weight: 0.8, fillColor: css('--map-land'), fillOpacity: 1 }, interactive: false }).addTo(m);
      L.geoJSON(bm.provinces, { pane, style: { color: css('--map-border'), weight: 0.7, dashArray: '2 3', fill: false }, interactive: false }).addTo(m);
      L.geoJSON(bm.lakes, { pane, style: { color: css('--map-water'), weight: 0.5, fillColor: css('--map-water'), fillOpacity: 0.9 }, interactive: false }).addTo(m);
      L.geoJSON(bm.rivers, { pane, style: (f) => ({ color: css('--map-river'), weight: (f?.properties?.rank ?? 6) <= 3 ? 1.6 : 0.9, opacity: 0.9 }), interactive: false }).addTo(m);
    }).catch(() => { /* map still usable without basemap */ });
    // Whenever the container changes size (phone layout switching between guess and reveal, the timeline's
    // zoom strip opening), re-measure and re-frame what was last shown — unless the player has placed a pin
    // and is navigating the map themselves.
    let raf = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (!map.current || !el.current || el.current.clientWidth === 0) return;
        m.invalidateSize({ pan: false });
        const lf = lastFit.current;
        if (lf && !pinRef.current) m.fitBounds(lf.bounds, { ...fit(), ...(lf.maxZoom ? { maxZoom: lf.maxZoom } : {}) });
      });
    });
    ro.observe(el.current);
    return () => { ro.disconnect(); cancelAnimationFrame(raf); m.remove(); map.current = null; };
  }, [compact]);

  // Province labels and city landmarks in the current language.
  useEffect(() => {
    const layer = labelLayer.current;
    if (!layer) return;
    layer.clearLayers();
    for (const p of PLACES) {
      if (p.kind !== 'province' || ['beijing', 'tianjin', 'shanghai', 'hongkong', 'chongqing'].includes(p.id)) continue;
      L.marker([p.lat, p.lon], { interactive: false, keyboard: false, icon: L.divIcon({ className: 'map-label', html: `<span>${loc(p.name)}</span>`, iconSize: [0, 0] }) }).addTo(layer);
    }
    for (const c of LANDMARKS) {
      L.marker([c.lat, c.lon], {
        interactive: false, keyboard: false,
        icon: L.divIcon({ className: `map-city tier-${c.tier} ${c.capital ? 'is-capital' : ''}`, html: `<i></i><span>${loc(c.name)}</span>`, iconSize: [0, 0] }),
      }).addTo(layer);
    }
  }, [lang, loc]);

  // Pins & reveal overlays.
  useEffect(() => {
    const m = map.current; const layer = pinLayer.current;
    if (!m || !layer) return;
    layer.clearLayers();
    // Other players' guesses: many points, so drawn on a canvas renderer underneath everything else.
    if (others?.length) {
      // Own pane above the answer areas (overlay pane 400) and below the markers (600), so dots stay visible.
      if (!m.getPane('players')) m.createPane('players').style.zIndex = '450';
      const renderer = L.canvas({ padding: 0.5, pane: 'players' });
      const color = css('--vermilion-dark');
      for (const o of others) L.circleMarker([o.lat, o.lon], { renderer, pane: 'players', radius: 3.4, color: '#fbf8f1', weight: 0.8, fillColor: color, fillOpacity: 0.62, interactive: false }).addTo(layer);
    }
    if (markers?.length) {
      const b = L.latLngBounds([]);
      // Each object's accepted area, lightly tinted, under the numbered answers.
      const areaStyle = { color: css('--vermilion'), weight: 1, opacity: 0.45, fillColor: css('--vermilion'), fillOpacity: 0.07, interactive: false };
      for (const mk of markers) {
        if (mk.areas?.length) L.geoJSON({ type: 'FeatureCollection', features: mk.areas.map((g) => ({ type: 'Feature', properties: {}, geometry: g })) } as GeoJSON.FeatureCollection, { style: areaStyle, interactive: false }).addTo(layer);
      }
      for (const mk of markers) {
        if (mk.pin) {
          L.polyline([[mk.pin.lat, mk.pin.lon], [mk.lat, mk.lon]], { color: css('--ink-2'), weight: 1.2, dashArray: '4 4', opacity: 0.7, interactive: false }).addTo(layer);
          L.circleMarker([mk.pin.lat, mk.pin.lon], { radius: 4, color: '#fff', weight: 1.5, fillColor: css('--azurite'), fillOpacity: 1, interactive: false }).addTo(layer);
          b.extend([mk.pin.lat, mk.pin.lon]);
        }
        L.marker([mk.lat, mk.lon], { icon: L.divIcon({ className: 'map-seal-n', html: `<span>${mk.n}</span>`, iconSize: [22, 22], iconAnchor: [11, 11] }), interactive: false }).addTo(layer);
        b.extend([mk.lat, mk.lon]);
      }
      if (b.isValid()) { lastFit.current = { bounds: b.pad(0.08), maxZoom: 6 }; m.flyToBounds(b.pad(0.08), { ...fit(), maxZoom: 6, duration: 0.6 } as L.FitBoundsOptions); }
    } else if (reveal) {
      const a = reveal.answer;
      // The accepted area: real boundaries when available, otherwise the uncertainty circle.
      const style = mildArea
        ? { color: css('--vermilion'), weight: 1.5, opacity: 0.75, fillColor: css('--vermilion'), fillOpacity: 0.08, interactive: false }
        : { color: css('--vermilion'), weight: 2, fillColor: css('--vermilion'), fillOpacity: 0.16, interactive: false };
      const shape = a.areas && a.areas.length
        ? L.geoJSON({ type: 'FeatureCollection', features: a.areas.map((g) => ({ type: 'Feature', properties: {}, geometry: g })) } as GeoJSON.FeatureCollection, { style, interactive: false })
        : L.circle([a.lat, a.lon], { ...style, radius: a.radiusKm * 1000 });
      shape.addTo(layer);
      L.marker([a.lat, a.lon], { icon: pinIcon('pin-answer', '印'), interactive: false }).addTo(layer);
      if (reveal.label) {
        const c = shape.getBounds().getCenter();
        L.marker([c.lat, Math.min(shape.getBounds().getWest(), a.lon)], {
          interactive: false,
          icon: L.divIcon({ className: 'map-area-label', html: `<strong>${escapeHtml(reveal.label.title)}</strong>${reveal.label.sub ? `<em>${escapeHtml(reveal.label.sub)}</em>` : ''}`, iconSize: [0, 0] }),
        }).addTo(layer);
      }
      // Frame the whole attributed area plus the player's pin.
      const b = shape.getBounds();
      if (reveal.pin) {
        L.polyline([[reveal.pin.lat, reveal.pin.lon], [a.lat, a.lon]], { color: css('--ink-2'), weight: 1.5, dashArray: '5 5', interactive: false }).addTo(layer);
        L.marker([reveal.pin.lat, reveal.pin.lon], { icon: pinIcon('pin-guess'), interactive: false }).addTo(layer);
        b.extend([reveal.pin.lat, reveal.pin.lon]);
      }
      lastFit.current = { bounds: b.pad(0.1), maxZoom: 6.5 };
      m.flyToBounds(b.pad(0.1), { ...fit(), maxZoom: 6.5, duration: 0.6 } as L.FitBoundsOptions);
    } else if (pin) {
      const mk = L.marker([pin.lat, pin.lon], { icon: pinIcon('pin-guess'), draggable: true, autoPan: true }).addTo(layer);
      mk.on('dragend', () => { const ll = mk.getLatLng(); onPinRef.current?.({ lat: ll.lat, lon: ll.lng }); });
    }
  }, [pin?.lat, pin?.lon, reveal, others, markers, mildArea]);

  // Reset to the default view for each new object.
  useEffect(() => {
    if (!reveal && !markers?.length) lastFit.current = { bounds: CHINA_BOUNDS };
    if (!reveal && !pin && !markers?.length && el.current && el.current.clientWidth > 0) map.current?.fitBounds(CHINA_BOUNDS, fit());
  }, [reveal, pin, compact, markers]);

  // When the map becomes visible (mobile tab) or its container resizes, re-measure; if nothing is placed
  // yet, re-fit the default view (fitting a hidden, zero-size map gives a useless zoom level).
  const untouched = !pin && !reveal;
  useEffect(() => {
    const t = setTimeout(() => {
      const m = map.current;
      if (!m || !el.current || el.current.clientWidth === 0) return;
      m.invalidateSize({ pan: false });
      if (untouched) m.fitBounds(CHINA_BOUNDS, fit());
    }, 50);
    return () => clearTimeout(t);
  }, [visibleKey]);

  // Leaflet owns the inner element's classes; React only styles the wrapper (re-rendering className on the
  // Leaflet container would strip leaflet-container and its overflow clipping).
  return (
    <div className={`map ${onPin && !reveal ? 'map-interactive' : ''}`}>
      <div ref={el} className="map-inner" role="application" aria-label="Map" />
    </div>
  );
}
