import { useEffect, useRef, useState, type ReactNode, type PointerEvent as RPointerEvent, type WheelEvent as RWheelEvent } from 'react';
import { createPortal } from 'react-dom';

// Phones: very large images (Met originals can exceed 6000 px) scaled up several times can exhaust
// memory and make mobile Safari reload the tab. Use the display image and a lower zoom ceiling there.
const SMALL_SCREEN = typeof window !== 'undefined' && window.matchMedia('(max-width: 900px), (pointer: coarse)').matches;
const MAX_SCALE = SMALL_SCREEN ? 4 : 8;
import type { GameObject, ImageView } from '../../shared/types';
import { useI18n } from '../i18n';

interface Props { object: GameObject; showCaption?: boolean; /** Drawn over the frame's lower edge (the accomplishment seal). */ overlay?: ReactNode }

/** The object's photographs: the main one first, then any further views the museum publishes. */
export function viewsOf(o: GameObject): ImageView[] {
  return [{ display: o.image.display, zoom: o.image.zoom, thumb: o.image.thumb }, ...(o.image.more ?? [])];
}

/** "‹ 2 / 4 ›" — switches between an object's photographs. */
function Pager({ index, count, onIndex, dark }: { index: number; count: number; onIndex: (i: number) => void; dark?: boolean }) {
  const { t, num } = useI18n();
  return (
    <span className={`viewer-pager ${dark ? 'is-dark' : ''}`}>
      <button type="button" onClick={() => onIndex((index - 1 + count) % count)} aria-label={t('play.prevView')}>‹</button>
      <span aria-live="polite">{t('play.viewOf', { n: num(index + 1), total: num(count) })}</span>
      <button type="button" onClick={() => onIndex((index + 1) % count)} aria-label={t('play.nextView')}>›</button>
    </span>
  );
}

export function ObjectViewer({ object, showCaption, overlay }: Props) {
  const { t } = useI18n();
  const views = viewsOf(object);
  // The chosen view belongs to one object; a new object starts at its main photograph.
  const [pick, setPick] = useState<{ id: string; i: number }>({ id: object.id, i: 0 });
  const index = pick.id === object.id ? Math.min(pick.i, views.length - 1) : 0;
  const setIndex = (i: number) => setPick({ id: object.id, i });
  const view = views[index];
  // Track *which* image loaded/failed: a cached image can fire onLoad before any reset effect runs.
  const key = `${object.id}#${index}`;
  const [loadedId, setLoadedId] = useState<string | null>(null);
  const [errorId, setErrorId] = useState<string | null>(null);
  const [zoomOpen, setZoomOpen] = useState(false);
  const loaded = loadedId === key;
  const error = errorId === key;
  const setLoaded = () => setLoadedId(key);
  const setError = () => setErrorId(key);

  // Once the main photograph is in, fetch the other views quietly so switching is instant.
  useEffect(() => {
    if (!loaded || views.length < 2) return;
    for (const v of views) { const img = new Image(); img.referrerPolicy = 'no-referrer'; img.src = v.display; }
  }, [loaded, object.id]);

  return (
    <figure className="viewer">
      <div className="viewer-frame-wrap">
      <div className={`viewer-frame ${loaded ? 'is-loaded' : ''}`}>
        {!error ? (
          <img key={key} src={view.display} alt="" referrerPolicy="no-referrer" decoding="async"
            ref={(img) => { if (img?.complete && img.naturalWidth > 0 && !loaded) setLoaded(); }}
            onLoad={setLoaded} onError={setError} onClick={() => setZoomOpen(true)} />
        ) : (
          <div className="viewer-error">
            <p>{t('play.imageError')}</p>
            <a href={object.recordUrl} target="_blank" rel="noreferrer">{t('reveal.record')} ↗</a>
          </div>
        )}
        {!loaded && !error && <div className="viewer-loading" aria-hidden>{t('common.loading')}</div>}
        <div className="viewer-tools">
          <span className="chip">{t(`cat.${object.category}`)}</span>
          {views.length > 1 && <Pager index={index} count={views.length} onIndex={setIndex} />}
          {!error && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setZoomOpen(true)}>⌕ {t('play.inspect')}</button>}
        </div>
      </div>
      {overlay}
      </div>
      {showCaption && <figcaption className="viewer-credit">{object.attribution}</figcaption>}
      {/* Portal to <body>: inside the panel it would share a stacking context the map's layers can cover. */}
      {zoomOpen && createPortal(<ZoomOverlay views={views} index={index} onIndex={setIndex} onClose={() => setZoomOpen(false)} />, document.body)}
    </figure>
  );
}

/** Full-screen pan/zoom. Loads the high-resolution image, showing the display image until it arrives.
 *  With several views, ‹ › (and the arrow keys) switch between them. */
export function ZoomOverlay({ views, index: start = 0, onIndex, onClose }: { views: ImageView[]; index?: number; onIndex?: (i: number) => void; onClose: () => void }) {
  const [index, setIndexState] = useState(start);
  const setIndex = (i: number) => { setIndexState(i); onIndex?.(i); setScale(1); setOffset({ x: 0, y: 0 }); setHiRes(false); };
  const fallback = views[index].display;
  const src = SMALL_SCREEN ? fallback : views[index].zoom;
  const { t } = useI18n();
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [hiRes, setHiRes] = useState(false);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ d: number; s: number } | null>(null);
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  /** Where a single-finger/mouse press started, and whether it was on the image — a short press
   *  outside the image (not a drag) closes the viewer. */
  const press = useRef<{ x: number; y: number; onImage: boolean } | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (views.length > 1 && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
        setIndexRef.current((indexRef.current + (e.key === 'ArrowRight' ? 1 : views.length - 1)) % views.length);
      }
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [onClose, views.length]);
  const indexRef = useRef(index); indexRef.current = index;
  const setIndexRef = useRef(setIndex); setIndexRef.current = setIndex;

  const clampScale = (s: number) => Math.min(MAX_SCALE, Math.max(1, s));
  const zoomBy = (f: number) => setScale((s) => { const n = clampScale(s * f); if (n === 1) setOffset({ x: 0, y: 0 }); return n; });

  const onWheel = (e: RWheelEvent) => { zoomBy(e.deltaY < 0 ? 1.15 : 1 / 1.15); };
  const onDown = (e: RPointerEvent) => {
    press.current = pointers.current.size === 0 ? { x: e.clientX, y: e.clientY, onImage: e.target === imgRef.current } : null;
    (e.target as Element).setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { d: Math.hypot(a.x - b.x, a.y - b.y), s: scale };
      drag.current = null;
    } else {
      drag.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
    }
  };
  const onMove = (e: RPointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch.current && pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      setScale(clampScale(pinch.current.s * Math.hypot(a.x - b.x, a.y - b.y) / pinch.current.d));
    } else if (drag.current && scale > 1) {
      setOffset({ x: drag.current.ox + (e.clientX - drag.current.x), y: drag.current.oy + (e.clientY - drag.current.y) });
    }
  };
  const onUp = (e: RPointerEvent) => {
    const p = press.current;
    if (p && pointers.current.size === 1 && !p.onImage && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 6) {
      onClose();
      return;
    }
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    if (pointers.current.size === 0) drag.current = null;
  };

  return (
    <div className="zoom" role="dialog" aria-modal="true" aria-label={t('play.inspect')}>
      <div className="zoom-stage" onWheel={onWheel} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
        onDoubleClick={() => zoomBy(scale > 2.5 ? 1 / MAX_SCALE : 2)}>
        <img key={index} ref={imgRef} src={hiRes ? src : fallback} alt="" referrerPolicy="no-referrer" draggable={false}
          style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})` }} />
        {/* load the high-resolution file in the background, then swap */}
        {!hiRes && src !== fallback && <img key={`hi${index}`} src={src} alt="" referrerPolicy="no-referrer" style={{ display: 'none' }} onLoad={() => setHiRes(true)} />}
      </div>
      <div className="zoom-bar">
        <span className="zoom-hint">{t('play.zoomHint')}</span>
        {views.length > 1 && <Pager index={index} count={views.length} onIndex={setIndex} dark />}
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => zoomBy(1 / 1.5)} aria-label={t('play.zoomOut')}>−</button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => zoomBy(1.5)} aria-label={t('play.zoomIn')}>+</button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setScale(1); setOffset({ x: 0, y: 0 }); }}>{t('play.resetView')}</button>
        <button type="button" className="btn btn-sm" onClick={onClose}>{t('play.close')} ✕</button>
      </div>
    </div>
  );
}
