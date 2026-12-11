import { LANGS } from '../../shared/types';
import { LANG_LABELS, useI18n } from '../i18n';

export function LangSwitch() {
  const { t, lang, setLang } = useI18n();
  return (
    <div className="lang-switch" role="group" aria-label={t('nav.language')}>
      {LANGS.map((l) => (
        <button key={l} type="button" className={l === lang ? 'is-active' : ''} aria-pressed={l === lang} onClick={() => setLang(l)}
          lang={l === 'en' ? 'en' : l === 'zh-Hans' ? 'zh-CN' : 'zh-TW'} title={LANG_LABELS[l]}>
          {l === 'en' ? 'EN' : l === 'zh-Hans' ? '简' : '繁'}
        </button>
      ))}
    </div>
  );
}
