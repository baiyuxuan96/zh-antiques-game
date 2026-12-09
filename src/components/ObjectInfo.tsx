import { PERIOD_BY_ID, formatRange } from '../../shared/periods';
import { PLACE_BY_ID } from '../../shared/gazetteer';
import type { GameObject } from '../../shared/types';
import { useI18n } from '../i18n';

export const colon = (lang: string) => (lang === 'en' ? ': ' : '：');

export function objectTitle(o: GameObject, pick: ReturnType<typeof useI18n>['pick']): string {
  return pick(o.title)?.text ?? o.accession;
}

/** Short place label for an attribution, in the current language. */
export function placeLabel(o: GameObject, loc: ReturnType<typeof useI18n>['loc']): string | null {
  if (o.geo.precision === 5) return null;
  const p = o.geo.placeId ? PLACE_BY_ID[o.geo.placeId] : null;
  return p ? loc(p.name) : o.geo.evidence;
}

export function ObjectInfo({ object: o }: { object: GameObject }) {
  const { t, lang, loc, pick } = useI18n();
  const periods = o.periodIds.map((id) => PERIOD_BY_ID[id]).filter(Boolean);
  const place = placeLabel(o, loc);
  const desc = pick(o.description);
  const zhTitle = o.title[lang === 'zh-Hans' ? 'zh-Hans' : 'zh-Hant'] ?? o.title['zh-Hant'];
  const enTitle = o.title.en;

  const evidenceKey = `reveal.basis.${o.geo.basis}` as const;
  const culture = periods.find((p) => p.kind === 'culture');
  const reign = periods.find((p) => p.kind === 'reign');
  const evidence =
    o.geo.basis === 'museum-culture' && culture ? loc(culture.name)
      : o.geo.basis === 'workshop-attribution' && reign ? `${loc(reign.name)} · “${o.periodSource}” · ${place}`
        : o.geo.evidence;
  const evidenceVars = { evidence, place: place ?? '' };

  return (
    <div className="info">
      <header className="info-head">
        {lang === 'en' ? (
          <>
            <h2 className="info-title">{enTitle ?? zhTitle}</h2>
            {zhTitle && enTitle && <p className="info-subtitle" lang="zh">{zhTitle}</p>}
          </>
        ) : (
          <>
            <h2 className="info-title">{zhTitle ?? enTitle}</h2>
            {zhTitle && enTitle && <p className="info-subtitle" lang="en">{enTitle}</p>}
            {!zhTitle && <p className="info-note">{t('reveal.museumTitle')}（{t('museum.' + o.museum as any)}）</p>}
          </>
        )}
        <p className="info-period">
          {periods.map((p) => loc(p.name)).join(lang === 'en' ? ' / ' : '／')}
          <span className="info-dates"> · {formatRange(o.date.earliest, o.date.latest, lang)}</span>
        </p>
      </header>

      <section className="info-block">
        <h3>{t('reveal.interpretation')}</h3>
        {o.geo.precision <= 4 ? (
          <>
            <p><strong>{t('reveal.origin')}{colon(lang)}</strong>{place} <span className="muted">· {t(`precision.${o.geo.precision}` as any)}</span></p>
            <p className="info-evidence">{t(evidenceKey as any, evidenceVars)}</p>
            <p className="muted small">{t('reveal.confidence', { level: t(`confidence.${o.geo.confidence}` as any) })}</p>
          </>
        ) : <p>{t('explore.placeUnknown')}</p>}
        {o.findspot && <p className="muted small">{t('reveal.findspot', { place: o.findspot })}</p>}
        {o.periodSource.includes('(period derived from dates)') && <p className="muted small">{t('reveal.periodDerived')}</p>}
      </section>

      <section className="info-block">
        <h3>{t('reveal.catalogue')}</h3>
        <dl className="info-table">
          {enTitle && lang !== 'en' && <><dt>{t('reveal.museumTitle')}</dt><dd lang="en">{enTitle}</dd></>}
          {zhTitle && lang === 'en' && <><dt>{t('reveal.chineseTitle')}</dt><dd lang="zh">{zhTitle}</dd></>}
          {o.date.display && <><dt>{t('reveal.museumDate')}</dt><dd>{o.date.display}{o.periodSource && !o.date.display.includes(o.periodSource) ? ` · ${o.periodSource.replace(' (period derived from dates)', '')}` : ''}</dd></>}
          {(o.medium || o.technique) && <><dt>{t('reveal.material')}</dt><dd>{[o.medium, o.technique].filter(Boolean).join('; ')}</dd></>}
          {o.artist && <><dt>{t('reveal.artist')}</dt><dd>{o.artist}</dd></>}
          {o.dimensions && <><dt>{t('reveal.dimensions')}</dt><dd>{o.dimensions}</dd></>}
          <dt>{t('reveal.museum')}</dt><dd>{t(`museum.${o.museum}` as any)}</dd>
          <dt>{t('reveal.accession')}</dt><dd>{o.accession}</dd>
          <dt>{t('reveal.licence')}</dt><dd>{o.license} · <span className="small">{o.attribution}</span></dd>
        </dl>
      </section>

      <section className="info-block">
        <h3>{t('reveal.description')}</h3>
        {desc ? (
          <>
            {desc.lang !== lang && !(desc.lang !== 'en' && lang !== 'en') && (
              <p className="muted small">{desc.lang === 'en' ? t('reveal.descriptionLangNote') : t('reveal.descriptionLangNoteZh')}</p>
            )}
            {desc.text.split(/\n{2,}/).map((para, i) => <p key={i} lang={desc.lang === 'en' ? 'en' : 'zh'} className="info-desc">{para}</p>)}
          </>
        ) : <p className="muted">{t('reveal.noDescription')}</p>}
      </section>

      <p><a className="btn btn-ghost" href={o.recordUrl} target="_blank" rel="noreferrer">{t('reveal.record')} ↗</a></p>
    </div>
  );
}
