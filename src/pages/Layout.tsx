import { NavLink, Outlet } from 'react-router-dom';
import { LANGS } from '../../shared/types';
import { LANG_LABELS, useI18n } from '../i18n';

export function Layout() {
  const { t, lang, setLang } = useI18n();
  return (
    <div className="app">
      <header className="site-header">
        <NavLink to="/" className="brand" aria-label={t('app.name')}>
          <span className="seal" aria-hidden>{lang === 'zh-Hans' ? '鉴古' : '鑒古'}</span>
          <span className="brand-text">
            <span className="brand-name">{lang === 'en' ? 'Jiangu' : t('app.name')}</span>
            <span className="brand-tag">{t('app.tagline')}</span>
          </span>
        </NavLink>
        <nav className="site-nav">
          <NavLink to="/" end>{t('nav.today')}</NavLink>
          <NavLink to="/practice">{t('nav.practice')}</NavLink>
          <NavLink to="/explore">{t('nav.explore')}</NavLink>
          <NavLink to="/archive">{t('nav.archive')}</NavLink>
          <NavLink to="/about">{t('nav.about')}</NavLink>
        </nav>
        <div className="lang-switch" role="group" aria-label={t('nav.language')}>
          {LANGS.map((l) => (
            <button key={l} type="button" className={l === lang ? 'is-active' : ''} aria-pressed={l === lang} onClick={() => setLang(l)} lang={l === 'en' ? 'en' : l === 'zh-Hans' ? 'zh-CN' : 'zh-TW'} title={LANG_LABELS[l]}>
              {l === 'en' ? 'EN' : l === 'zh-Hans' ? '简' : '繁'}
            </button>
          ))}
        </div>
      </header>
      <main className="site-main"><Outlet /></main>
      <footer className="site-footer"><p>{t('footer.credit')}</p></footer>
    </div>
  );
}
