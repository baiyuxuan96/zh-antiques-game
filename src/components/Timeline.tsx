// Chronological picker organised by Chinese periodisation.
// Row 1: dynasty / era bands on a compressed scale (prehistory squeezed so dynasties stay legible).
// Row 0 (above): parallel regimes — Sixteen Kingdoms, Liao, Western Xia, Jin, Sanxingdui.
// Selecting a band opens its subdivisions: sub-dynasties, sub-periods, archaeological cultures, parallel
// regimes and (for Ming and Qing) reign periods. Any of these can be the guess.

import { useEffect, useMemo, useRef } from 'react';
import { ALL_PERIODS, BANDS, PERIOD_BY_ID, ancestry, childrenOf, formatRange, last, yearToPos, type Period } from '../../shared/periods';
import { useI18n } from '../i18n';

interface Props {
  value: string | null;
  onChange?: (periodId: string) => void;
  /** After submitting: accepted range and the periods the museum named. */
  answer?: { earliest: number; latest: number; periodIds: string[] } | null;
}

// Parallel regimes on the top strip, with a vertical slot so overlapping ones (Liao / Jin) don't collide.
// Western Xia is offered in the Song detail panel rather than on the crowded strip.
const PARALLEL_TOP: [string, number][] = [['sanxingdui', 0], ['sixteen-kingdoms', 0], ['liao', 0], ['jin-jurchen', 1]];
const MIN_YEAR = -6500, MAX_YEAR = 2025;

export function bandOf(id: string): string {
  return last(ancestry(id))?.band ?? PERIOD_BY_ID[id]?.band ?? id;
}

export function Timeline({ value, onChange, answer }: Props) {
  const { t, loc, lang } = useI18n();
  const scroller = useRef<HTMLDivElement>(null);
  const activeBand = value ? bandOf(value) : answer ? bandOf(answer.periodIds[0]) : null;
  const disabled = !onChange;

  const bands = useMemo(() => BANDS.map((b) => PERIOD_BY_ID[b]), []);
  const parallel = useMemo(() => PARALLEL_TOP.map(([id, slot]) => ({ p: PERIOD_BY_ID[id], slot })), []);

  // Scroll the selected band into view on small screens.
  useEffect(() => {
    if (!activeBand || !scroller.current) return;
    const node = scroller.current.querySelector<HTMLElement>(`[data-band="${activeBand}"]`);
    node?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  }, [activeBand]);

  const pos = (y: number) => `${(yearToPos(Math.max(MIN_YEAR, Math.min(MAX_YEAR, y))) * 100).toFixed(3)}%`;
  const width = (a: number, b: number) => `${((yearToPos(b) - yearToPos(a)) * 100).toFixed(3)}%`;
  const selected = value ? PERIOD_BY_ID[value] : null;

  const detail = activeBand ? detailRows(activeBand) : null;

  const chip = (p: Period, extraClass = '') => {
    const isSel = value === p.id;
    const isAns = answer?.periodIds.some((id) => id === p.id || ancestry(id).some((a) => a.id === p.id));
    return (
      <button key={p.id} type="button" disabled={disabled}
        className={`tl-chip ${isSel ? 'is-selected' : ''} ${isAns ? 'is-answer' : ''} ${extraClass}`}
        onClick={() => onChange?.(p.id)} aria-pressed={isSel}>
        <span className="tl-chip-name">{loc(p.short)}</span>
        <span className="tl-chip-dates">{formatRange(p.start, p.end, lang, p.approx)}</span>
      </button>
    );
  };

  return (
    <div className={`timeline ${disabled ? 'is-readonly' : ''}`}>
      <div className="tl-scroll" ref={scroller}>
        <div className="tl-track">
          <div className="tl-row tl-row-parallel" aria-label={t('timeline.parallel')}>
            {parallel.map(({ p, slot }) => (
              <button key={p.id} type="button" disabled={disabled} data-band={p.id}
                className={`tl-band tl-band-parallel tl-slot-${slot} ${value === p.id ? 'is-selected' : ''}`}
                style={{ left: pos(p.start), width: width(p.start, p.end) }}
                onClick={() => onChange?.(p.id)} title={`${loc(p.name)} · ${formatRange(p.start, p.end, lang, p.approx)}`}>
                <span>{loc(p.short)}</span>
              </button>
            ))}
          </div>
          <div className="tl-row tl-row-main">
            {bands.map((p, i) => (
              <button key={p.id} type="button" disabled={disabled} data-band={p.id}
                className={`tl-band tl-tone-${i % 4} ${activeBand === p.id ? 'is-active' : ''} ${value === p.id ? 'is-selected' : ''}`}
                style={{ left: pos(p.start), width: width(p.start, Math.max(p.end, p.start + 1)) }}
                onClick={() => onChange?.(p.id)} title={`${loc(p.name)} · ${formatRange(p.start, p.end, lang, p.approx)}`}>
                <span className="tl-band-name">{loc(p.short)}</span>
              </button>
            ))}
          </div>
          {answer && (
            <div className="tl-row tl-row-answer">
              <div className="tl-answer" style={{ left: pos(answer.earliest), width: `max(4px, ${width(answer.earliest, answer.latest)})` }} />
              {selected && <div className="tl-guess" style={{ left: pos(selected.start), width: `max(4px, ${width(selected.start, selected.end)})` }} />}
            </div>
          )}
        </div>
      </div>

      {detail && (
        <div className="tl-detail">
          <div className="tl-detail-head">
            <strong>{loc(PERIOD_BY_ID[activeBand!]?.name ?? bands[0].name)}</strong>
            <span>{formatRange(PERIOD_BY_ID[activeBand!].start, PERIOD_BY_ID[activeBand!].end, lang, PERIOD_BY_ID[activeBand!].approx)}</span>
          </div>
          {detail.map((row) => row.items.length > 0 && (
            <div className={`tl-detail-row tl-row-${row.key}`} key={row.key}>
              <div className="tl-detail-label">{t(row.label)}</div>
              <div className="tl-chips">{row.items.map((p) => chip(p, row.key === 'reigns' ? 'tl-chip-reign' : ''))}</div>
            </div>
          ))}
        </div>
      )}

      {!disabled && (
        <p className="tl-status" aria-live="polite">
          {selected ? t('play.yourPeriod', { period: periodLabel(selected, lang, loc) }) : t('play.choosePeriod')}
        </p>
      )}
    </div>
  );
}

/** "Northern Song dynasty (960–1127)" / "北宋（公元960—1127年）" */
export function periodLabel(p: Period, lang: string, loc: (v: Period['name']) => string): string {
  const r = formatRange(p.start, p.end, lang, p.approx);
  return lang === 'en' ? `${loc(p.name)} (${r})` : `${loc(p.name)}（${r}）`;
}

type RowKey ='timeline.wholeBand' | 'timeline.subdivisions' | 'timeline.cultures' | 'timeline.parallel' | 'timeline.reigns';

function detailRows(band: string): { key: string; label: RowKey; items: Period[] }[] {
  const top = PERIOD_BY_ID[band];
  if (!top) return [];
  const kids = childrenOf(band);
  const subdivisions = kids.filter((k) => k.lane === 0 && k.kind !== 'culture' && k.kind !== 'reign');
  const cultures = kids.filter((k) => k.kind === 'culture');
  const parallel = [
    ...kids.filter((k) => k.lane === 1),
    ...ALL_PERIODS.filter((p) => p.band === band && p.lane === 1 && !p.parent),
  ];
  const parallelAll = [...parallel, ...parallel.flatMap((p) => childrenOf(p.id))];
  const reigns = subdivisions.flatMap((s) => childrenOf(s.id).filter((r) => r.kind === 'reign'));
  const grand = subdivisions.flatMap((s) => childrenOf(s.id).filter((r) => r.kind !== 'reign'));
  return [
    { key: 'whole', label: 'timeline.wholeBand', items: [top] },
    { key: 'subs', label: 'timeline.subdivisions', items: [...subdivisions, ...grand] },
    { key: 'cultures', label: 'timeline.cultures', items: cultures },
    { key: 'parallel', label: 'timeline.parallel', items: [...new Map(parallelAll.map((p) => [p.id, p])).values()] },
    { key: 'reigns', label: 'timeline.reigns', items: reigns },
  ];
}
