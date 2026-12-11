// Chronological picker: full-width strip organised by Chinese periodisation, with a BCE/CE year axis.
//
//  ┌ parallel regimes (Sanxingdui, Sixteen Kingdoms, Liao, Jin) ───────────────────────────┐
//  │ Neolithic │Erlitou│ Shang │W.Zhou│E.Zhou│Qin│ Han │ … │ Tang │ … │ Song │Yuan│ Ming │ Qing │
//  │ 3000 BCE        2000 BCE        1000 BCE       1 CE         500 CE       1000      1500  │
//  └────────────────────────────────────────────────────────────────────────────────────────┘
//  When a band is selected, a zoomed strip underneath shows its sub-periods, archaeological cultures,
//  parallel regimes and reign periods on a linear year scale, each selectable as the guess.

import { useEffect, useMemo, useRef, useState } from 'react';
import { ALL_PERIODS, BANDS, PERIOD_BY_ID, ancestry, axisYear, childrenOf, formatRange, last, yearToPos, type Period } from '../../shared/periods';
import { useI18n } from '../i18n';

interface Props {
  value: string | null;
  onChange?: (periodId: string) => void;
  /** After submitting: accepted range and the periods the museum named. */
  answer?: { earliest: number; latest: number; periodIds: string[] } | null;
}

// Parallel regimes on the top strip, with a vertical slot so overlapping ones (Liao / Jin) don't collide.
const PARALLEL_TOP: [string, number][] = [['sanxingdui', 0], ['sixteen-kingdoms', 0], ['liao', 0], ['jin-jurchen', 1]];
const MAIN_TICKS = [-6000, -5000, -4000, -3000, -2000, -1500, -1000, -500, 1, 500, 1000, 1200, 1400, 1600, 1800, 2000];
const STEPS = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000];

export function bandOf(id: string): string {
  return last(ancestry(id))?.band ?? PERIOD_BY_ID[id]?.band ?? id;
}

/** "Northern Song dynasty (960–1127 CE)" / "北宋（公元960—1127年）" */
export function periodLabel(p: Period, lang: string, loc: (v: Period['name']) => string): string {
  const r = formatRange(p.start, p.end, lang, p.approx);
  return lang === 'en' ? `${loc(p.name)} (${r})` : `${loc(p.name)}（${r}）`;
}

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(1200);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

export function Timeline({ value, onChange, answer }: Props) {
  const { loc, lang, t } = useI18n();
  const disabled = !onChange;
  // After a guess, zoom into the answer's band so the true date is visible in detail.
  const activeBand = answer ? bandOf(answer.periodIds[0]) : value ? bandOf(value) : null;
  const [mainRef, mainW] = useWidth<HTMLDivElement>();
  const bands = useMemo(() => BANDS.map((b) => PERIOD_BY_ID[b]), []);
  const parallel = useMemo(() => PARALLEL_TOP.map(([id, slot]) => ({ p: PERIOD_BY_ID[id], slot })), []);
  const answerPeriods = new Set(answer ? answer.periodIds.flatMap((id) => ancestry(id).map((p) => p.id)) : []);

  const pos = (y: number) => yearToPos(Math.max(-6500, Math.min(2025, y)));
  const pct = (x: number) => `${(x * 100).toFixed(3)}%`;
  const span = (a: number, b: number) => ({ left: pct(pos(a)), width: pct(Math.max(pos(b) - pos(a), 0.002)) });

  // Year ticks that don't collide at the current width (~70 px apart).
  const ticks = useMemo(() => {
    const out: number[] = [];
    for (const y of MAIN_TICKS) {
      if (out.length && (pos(y) - pos(out[out.length - 1])) * mainW < 70) continue;
      out.push(y);
    }
    return out;
  }, [mainW]);

  const tip = (p: Period) => `${loc(p.name)} · ${formatRange(p.start, p.end, lang, p.approx)}`;

  return (
    <div className={`timeline ${disabled ? 'is-readonly' : ''}`}>
      <div className="tl-main" ref={mainRef}>
        <div className="tl-row tl-row-parallel" aria-label={t('timeline.parallel')}>
          {parallel.map(({ p, slot }) => (
            <button key={p.id} type="button" disabled={disabled} title={tip(p)}
              className={`tl-band tl-band-parallel tl-slot-${slot} ${value === p.id ? 'is-selected' : ''} ${answerPeriods.has(p.id) ? 'is-answer' : ''}`}
              style={span(p.start, p.end)} onClick={() => onChange?.(p.id)}>
              <span>{loc(p.short)}</span>
            </button>
          ))}
        </div>
        <div className="tl-row tl-row-main">
          {bands.map((p, i) => (
            <button key={p.id} type="button" disabled={disabled} title={tip(p)} data-band={p.id}
              className={`tl-band tl-tone-${i % 2} ${activeBand === p.id ? 'is-active' : ''} ${value === p.id ? 'is-selected' : ''} ${answerPeriods.has(p.id) ? 'is-answer' : ''}`}
              style={span(p.start, Math.max(p.end, p.start + 1))} onClick={() => onChange?.(p.id)}>
              <span className="tl-band-name">{loc(p.short)}</span>
            </button>
          ))}
          {answer && <div className="tl-truth" style={span(answer.earliest, answer.latest)} />}
        </div>
        <div className="tl-axis">
          {ticks.map((y) => (
            <span key={y} className={`tl-tick ${y === 1 ? 'tl-tick-era' : ''}`} style={{ left: pct(pos(y)) }}>{axisYear(y, lang)}</span>
          ))}
        </div>
      </div>

      {activeBand && <ZoomStrip band={activeBand} value={value} onChange={onChange} answer={answer} answerPeriods={answerPeriods} />}
    </div>
  );
}

/** Linear-scale strip for one band: sub-periods, cultures, parallel regimes and reigns in non-overlapping lanes. */
function ZoomStrip({ band, value, onChange, answer, answerPeriods }: {
  band: string; value: string | null; onChange?: (id: string) => void;
  answer?: Props['answer']; answerPeriods: Set<string>;
}) {
  const { loc, lang } = useI18n();
  const [ref, w] = useWidth<HTMLDivElement>();
  const top = PERIOD_BY_ID[band];
  const items = useMemo(() => zoomItems(band), [band]);
  if (!top || !items.length) return null;

  const start = Math.min(top.start, ...items.map((p) => p.start));
  const end = Math.max(top.end, ...items.map((p) => p.end));
  const sp = Math.max(end - start, 1);
  const x = (y: number) => (Math.max(start, Math.min(end, y)) - start) / sp;
  const pct = (v: number) => `${(v * 100).toFixed(3)}%`;

  // Rows grouped by kind (main-line subdivisions, then parallel regimes / cultures, then reigns); within a
  // group, greedy lane packing so overlapping periods (e.g. Neolithic cultures) get their own rows.
  const group = (p: Period) => (p.kind === 'reign' ? 2 : p.lane >= 1 || p.kind === 'culture' ? 1 : 0);
  const lanes: Period[][] = [];
  for (const g of [0, 1, 2]) {
    const mine: Period[][] = [];
    for (const p of items.filter((q) => group(q) === g)) {
      const lane = mine.find((l) => l.every((q) => q.end <= p.start || q.start >= p.end));
      if (lane) lane.push(p); else mine.push([p]);
    }
    lanes.push(...mine);
  }

  const step = STEPS.find((s) => sp / s <= Math.max(4, Math.floor(w / 90))) ?? 1000;
  const ticks: number[] = [];
  for (let y = Math.ceil(start / step) * step; y <= end; y += step) if (y !== 0) ticks.push(y);

  return (
    <div className="tl-zoom" ref={ref}>
      {lanes.map((lane, i) => (
        <div className="tl-row tl-zoom-lane" key={i}>
          {lane.map((p) => (
            <button key={p.id} type="button" disabled={!onChange} title={`${loc(p.name)} · ${formatRange(p.start, p.end, lang, p.approx)}`}
              className={`tl-seg tl-seg-${p.kind} ${value === p.id ? 'is-selected' : ''} ${answerPeriods.has(p.id) ? 'is-answer' : ''}`}
              style={{ left: pct(x(p.start)), width: pct(Math.max(x(p.end + 1) - x(p.start), 0.004)) }}
              onClick={() => onChange?.(p.id)}>
              <span>{loc(p.short)}</span>
            </button>
          ))}
        </div>
      ))}
      <div className="tl-axis tl-zoom-axis">
        {answer && answer.latest >= start && answer.earliest <= end && (
          <div className="tl-truth tl-truth-zoom" style={{ left: pct(x(answer.earliest)), width: pct(Math.max(x(answer.latest) - x(answer.earliest), 0.004)) }} />
        )}
        {ticks.map((y) => <span key={y} className="tl-tick" style={{ left: pct(x(y)) }}>{axisYear(y, lang)}</span>)}
      </div>
    </div>
  );
}

function zoomItems(band: string): Period[] {
  const kids = childrenOf(band);
  const parallel = ALL_PERIODS.filter((p) => p.band === band && p.lane === 1 && !p.parent);
  const nested = (ps: Period[]): Period[] => ps.flatMap((p) => [p, ...nested(childrenOf(p.id))]);
  const all = nested([...kids, ...parallel]);
  return [...new Map(all.map((p) => [p.id, p])).values()].sort((a, b) => a.start - b.start || b.end - a.end);
}
