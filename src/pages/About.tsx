import { useI18n } from '../i18n';
import { useIndex } from '../game/hooks';
import type { MuseumId } from '../../shared/types';

const MUSEUMS: { id: MuseumId; url: string; licence: string }[] = [
  { id: 'npm', url: 'https://digitalarchive.npm.gov.tw/opendata', licence: 'CC BY 4.0' },
  { id: 'cma', url: 'https://openaccess-api.clevelandart.org/', licence: 'CC0' },
  { id: 'met', url: 'https://metmuseum.github.io/', licence: 'CC0' },
  { id: 'fsg', url: 'https://www.si.edu/openaccess', licence: 'CC0' },
  { id: 'aic', url: 'https://api.artic.edu/docs/', licence: 'CC0 (descriptions CC BY 4.0)' },
];

export function About() {
  const { t, num } = useI18n();
  const idx = useIndex(true);
  const count = (m: MuseumId) => (idx.status === 'ready' ? idx.data.objects.filter((o) => o.m === m).length : 0);
  return (
    <div className="page about prose">
      <h1>{t('about.title')}</h1>
      <p className="lead">{t('about.what')}</p>
      <h2>{t('about.dataTitle')}</h2>
      <p>{t('about.data')}</p>
      <h3>{t('about.museums')}</h3>
      <ul className="museum-list">
        {MUSEUMS.map((m) => (
          <li key={m.id}>
            <a href={m.url} target="_blank" rel="noreferrer">{t(`museum.${m.id}`)}</a> · {m.licence}
            {idx.status === 'ready' && <> · {count(m.id) ? t('explore.count', { n: num(count(m.id)) }) : <span className="muted">{t('about.notReached')}</span>}</>}
          </li>
        ))}
      </ul>
      <h2>{t('about.methodTitle')}</h2>
      <p>{t('about.method')}</p>
      <h2>{t('about.scoringTitle')}</h2>
      <p>{t('about.scoring')}</p>
      <h2>{t('about.periodsTitle')}</h2>
      <p>{t('about.periods')}</p>
      <p className="muted">{t('about.privacy')}</p>
      <p className="muted small">Map data: Natural Earth (public domain).</p>
    </div>
  );
}
