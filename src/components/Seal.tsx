// The accomplishment seal: a real collector's seal impression (public domain, Wikimedia Commons / Shanghai Library
// seal archive), "impressed" across the lower edge of the object image when both place and time are well judged.
// Six square seals rotate, one per object; their inscriptions stay in Chinese in every language.
// The first time it is shown it appears grain by grain, the way ink takes to paper.

import { useEffect, useId, useRef, useState } from 'react';
import { useI18n } from '../i18n';
import type { RoundRecord } from '../game/storage';

/** Both place and time above this earn the seal. */
export const SEAL_ABOVE = 4000;

export const SEALS = [
  { id: 'yilin-zhenshang', text: '藝林真賞' },
  { id: 'shending-zhenwan', text: '審定珍玩' },
  { id: 'zhenshang-tushu', text: '真賞圖書' },
  { id: 'pingsheng-zhenshang', text: '平生真賞' },
  { id: 'shuzhai-jianshang', text: '恕齋鑒賞' },
  { id: 'yaohua-shending', text: '瑤華道人審定真跡神品' },
] as const;

/** Same object → same seal, so the results page shows the one the player saw. */
export function sealFor(objectId: string) {
  let h = 0;
  for (let i = 0; i < objectId.length; i++) h = (h * 31 + objectId.charCodeAt(i)) >>> 0;
  return SEALS[h % SEALS.length];
}

export function sealEarned(round: RoundRecord): boolean {
  return round.geoPoints !== null && round.geoPoints > SEAL_ABOVE && round.chronoPoints > SEAL_ABOVE;
}

/** Reveal mask: alpha = A·noise + B, with B going from "nothing passes" to "everything passes". */
const A = 6;
const B_FROM = -4.7;
const B_TO = 1.2;
const matrix = (b: number) => `0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 ${A} ${b}`;

const seenKey = (key: string) => `jiangu:v1:seal:${key}`;
function seen(key: string): boolean {
  try { return !!localStorage.getItem(seenKey(key)); } catch { return true; }
}
const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Seal({ objectId, sealKey }: { objectId: string; sealKey?: string }) {
  const { t } = useI18n();
  const seal = sealFor(objectId);
  const uid = useId().replace(/:/g, '');
  // Read during render, recorded after mounting (so React's double render in development can't swallow it).
  const [reveal] = useState(() => !!sealKey && !seen(sealKey) && !reducedMotion());
  useEffect(() => { if (sealKey) try { localStorage.setItem(seenKey(sealKey), '1'); } catch { /* private mode */ } }, [sealKey]);
  const anim = useRef<SVGAnimateElement>(null);
  useEffect(() => {
    if (!reveal) return;
    const id = window.setTimeout(() => anim.current?.beginElement(), 500);
    return () => window.clearTimeout(id);
  }, [reveal]);

  const f = `seal-${uid}`;
  return (
    <div className="seal-mark" role="img" aria-label={`${t('seal.label')} 「${seal.text}」`}>
      <svg viewBox="0 0 100 100" aria-hidden>
        <defs>
          <filter id={f} x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="3" seed="21" result="seed" />
            <feColorMatrix in="seed" type="matrix" values={matrix(reveal ? B_FROM : B_TO)} result="appear">
              {reveal && <animate ref={anim} attributeName="values" begin="indefinite" dur="1.5s" fill="freeze"
                values={`${matrix(B_FROM)};${matrix(B_TO)}`} calcMode="spline" keyTimes="0;1" keySplines="0.3 0 0.4 1" />}
            </feColorMatrix>
            <feComposite in="SourceGraphic" in2="appear" operator="in" />
          </filter>
        </defs>
        <image href={`${import.meta.env.BASE_URL}seals/${seal.id}.png`} x="0" y="0" width="100" height="100" preserveAspectRatio="xMidYMid meet" filter={`url(#${f})`} />
      </svg>
    </div>
  );
}

/** The seal for a round, if it earned one. */
export function EarnedSeal({ objectId, round, sealKey }: { objectId: string; round: RoundRecord; sealKey?: string }) {
  return sealEarned(round) ? <Seal objectId={objectId} sealKey={sealKey} /> : null;
}
