// Accomplishment seals, in the manner of collectors' seals impressed on famous paintings.
// Chinese text in every language version (never English). Two designs:
//   square 白文 (paper-coloured characters cut out of a red field): 鑑古神品 — "a divine work, discerned"
//   round  朱文 (red characters and red ring on the paper):        妙鑑     — "fine connoisseurship"
// Read like a real seal: right column top-to-bottom, then the left column.
// An SVG filter roughens the edges and speckles the ink so it looks impressed rather than drawn.

import { useId } from 'react';

export type SealKind = 'square' | 'round';

const FONT = "'STKaiti', 'KaiTi', 'Kaiti SC', 'BiauKai', 'Songti SC', 'STSong', 'SimSun', serif";

export function Seal({ kind, animate, label }: { kind: SealKind; animate: boolean; label: string }) {
  const id = useId().replace(/:/g, '');
  const filter = (
    <filter id={`ink-${id}`} x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" result="noise" />
      <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.6" xChannelSelector="R" yChannelSelector="G" result="rough" />
      {/* Mostly solid ink with occasional small voids, like a real impression (alpha = 2.1 − 2.4·noise). */}
      <feTurbulence type="fractalNoise" baseFrequency="1.3" numOctaves="2" seed="3" result="grain" />
      <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.4 2.1" result="mask" />
      <feComposite in="rough" in2="mask" operator="in" />
    </filter>
  );

  return (
    <div className={`seal-mark seal-${kind} ${animate ? 'is-pressing' : ''}`} role="img" aria-label={label}>
      <svg viewBox="0 0 100 100" aria-hidden>
        <defs>{filter}</defs>
        {kind === 'square' ? (
          <g filter={`url(#ink-${id})`}>
            <rect x="5" y="5" width="90" height="90" rx="4" fill="var(--seal-red)" />
            <g fill="#f6efe1" fontFamily={FONT} fontWeight="700" fontSize="37" textAnchor="middle">
              <text x="72" y="44">鑑</text>
              <text x="72" y="86">古</text>
              <text x="29" y="44">神</text>
              <text x="29" y="86">品</text>
            </g>
          </g>
        ) : (
          <g filter={`url(#ink-${id})`} fill="none" stroke="var(--seal-red)">
            <circle cx="50" cy="50" r="44" strokeWidth="5.5" />
            <circle cx="50" cy="50" r="37.5" strokeWidth="1.4" />
            <g fill="var(--seal-red)" stroke="none" fontFamily={FONT} fontWeight="700" fontSize="31" textAnchor="middle">
              <text x="50" y="47">妙</text>
              <text x="50" y="79">鑑</text>
            </g>
          </g>
        )}
      </svg>
    </div>
  );
}

/** Same object → same seal design, so a replay or the results page shows the seal the player earned. */
export function sealKindFor(objectId: string): SealKind {
  let h = 0;
  for (let i = 0; i < objectId.length; i++) h = (h * 31 + objectId.charCodeAt(i)) >>> 0;
  return h % 2 === 0 ? 'square' : 'round';
}
