// Accomplishment seals, in the manner of collectors' seals impressed on famous paintings, carved in small seal
// script (小篆) like real seals. Chinese in every language version. Read like a real seal: right to left.
//   place — square 白文 (characters cut out of a red field): 審其所出 "examined where it came from"
//   time  — round  朱文 (red characters inside a red ring):   斷代     "dated" (the connoisseur's term for dating)
// An SVG filter roughens the edges and speckles the ink so it looks impressed rather than drawn. The first time a
// seal is shown it appears grain by grain, the way ink takes to paper.

import { useEffect, useId, useRef, useState } from 'react';
import { SEAL_GLYPHS } from './sealGlyphs';
import { useI18n } from '../i18n';
import type { RoundRecord } from '../game/storage';

export type SealKind = 'place' | 'time';

/** More than this many points (place, respectively time) earns the seal. */
export const SEAL_ABOVE = 4000;

const RED = 'var(--seal-red)';
/** Reveal mask: alpha = A·noise + B. B goes from "nothing passes" to "everything passes". */
const A = 6;
const B_FROM = -4.7;
const B_TO = 1.2;
const matrix = (b: number) => `0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 ${A} ${b}`;

/** One glyph fitted into a cell; it may be stretched up to `stretch`× in one direction, as carvers do. */
function Glyph({ ch, x, y, w, h, stretch = 1.45 }: { ch: string; x: number; y: number; w: number; h: number; stretch?: number }) {
  const g = SEAL_GLYPHS[ch];
  const [bx0, by0, bx1, by1] = g.box;
  const bw = bx1 - bx0, bh = by1 - by0;
  let sx = w / bw, sy = h / bh;
  if (sx / sy > stretch) sx = sy * stretch;
  if (sy / sx > stretch) sy = sx * stretch;
  const gw = bw * sx, gh = bh * sy;
  return (
    <svg x={x + (w - gw) / 2} y={y + (h - gh) / 2} width={gw} height={gh} viewBox={`${bx0} ${by0} ${bw} ${bh}`} preserveAspectRatio="none" overflow="visible">
      <g transform={`matrix(${g.m.join(' ')})`}>{g.d.map((d, i) => <path key={i} d={d} />)}</g>
    </svg>
  );
}

function SealArt({ kind, uid, reveal }: { kind: SealKind; uid: string; reveal: boolean }) {
  const anim = useRef<SVGAnimateElement>(null);
  useEffect(() => {
    if (!reveal) return;
    const t = window.setTimeout(() => anim.current?.beginElement(), kind === 'place' ? 450 : 1150);
    return () => window.clearTimeout(t);
  }, [reveal, kind]);

  const ink = `ink-${uid}`, cut = `cut-${uid}`;
  return (
    <svg viewBox="0 0 100 100" aria-hidden>
      <defs>
        <filter id={ink} x="-6%" y="-6%" width="112%" height="112%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={kind === 'place' ? 7 : 11} result="noise" />
          {/* Thicken the cut (place) or the red strokes (time) a little so they hold up at small sizes. */}
          <feMorphology in="SourceGraphic" operator={kind === 'place' ? 'erode' : 'dilate'} radius={kind === 'place' ? 0.35 : 0.7} result="body" />
          <feDisplacementMap in="body" in2="noise" scale="1.6" xChannelSelector="R" yChannelSelector="G" result="rough" />
          {/* Mostly solid ink with occasional small voids, like a real impression. */}
          <feTurbulence type="fractalNoise" baseFrequency="0.32" numOctaves="3" seed="3" result="grain" />
          <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -9 6.4" result="texture" />
          <feComposite in="rough" in2="texture" operator="in" result="inked" />
          {/* The reveal: fine grains of ink appear, then fill in. */}
          <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="3" seed={kind === 'place' ? 21 : 34} result="seed" />
          <feColorMatrix in="seed" type="matrix" values={matrix(reveal ? B_FROM : B_TO)} result="appear">
            {reveal && <animate ref={anim} attributeName="values" begin="indefinite" dur="1.5s" fill="freeze"
              values={`${matrix(B_FROM)};${matrix(B_TO)}`} calcMode="spline" keyTimes="0;1" keySplines="0.3 0 0.4 1" />}
          </feColorMatrix>
          <feComposite in="inked" in2="appear" operator="in" />
        </filter>
        {kind === 'place' && (
          <mask id={cut} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">
            <rect width="100" height="100" fill="#fff" />
            {/* Right column 審其, left column 所出. */}
            <g fill="#000">
              <Glyph ch="審" x={52} y={10} w={36} h={38} />
              <Glyph ch="其" x={52} y={52} w={36} h={38} />
              <Glyph ch="所" x={12} y={10} w={36} h={38} />
              <Glyph ch="出" x={12} y={52} w={36} h={38} />
            </g>
          </mask>
        )}
      </defs>
      {kind === 'place' ? (
        <g filter={`url(#${ink})`}>
          <rect x="4" y="4" width="92" height="92" rx="3" fill={RED} mask={`url(#${cut})`} />
        </g>
      ) : (
        <g filter={`url(#${ink})`}>
          <circle cx="50" cy="50" r="45" fill="none" stroke={RED} strokeWidth="4.5" />
          {/* Right 斷, left 代. */}
          <g fill={RED}>
            <Glyph ch="斷" x={50.5} y={17} w={32} h={66} />
            <Glyph ch="代" x={17.5} y={17} w={32} h={66} />
          </g>
        </g>
      )}
    </svg>
  );
}

/** Which seals have already been shown, so the reveal plays only the first time. */
const seenKey = (key: string) => `jiangu:v1:seal:${key}`;
function seen(key: string): boolean {
  try { return !!localStorage.getItem(seenKey(key)); } catch { return true; }
}

const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Seal({ kind, sealKey }: { kind: SealKind; sealKey?: string }) {
  const { t } = useI18n();
  const uid = useId().replace(/:/g, '');
  const key = sealKey ? `${sealKey}:${kind}` : null;
  // Read during render, recorded after mounting (so React's double render in development can't swallow it).
  const [reveal] = useState(() => !!key && !seen(key) && !reducedMotion());
  useEffect(() => { if (key) try { localStorage.setItem(seenKey(key), '1'); } catch { /* private mode */ } }, [key]);
  return (
    <div className={`seal-mark seal-${kind}`} role="img" aria-label={t(kind === 'place' ? 'seal.place' : 'seal.time')}>
      <SealArt kind={kind} uid={uid} reveal={reveal} />
    </div>
  );
}

/** The seals a round earned (place and time separately), or nothing. */
export function EarnedSeals({ round, sealKey }: { round: RoundRecord; sealKey?: string }) {
  const place = round.geoPoints !== null && round.geoPoints > SEAL_ABOVE;
  const time = round.chronoPoints > SEAL_ABOVE;
  if (!place && !time) return null;
  return (
    <div className="seals">
      {place && <Seal kind="place" sealKey={sealKey} />}
      {time && <Seal kind="time" sealKey={sealKey} />}
    </div>
  );
}
