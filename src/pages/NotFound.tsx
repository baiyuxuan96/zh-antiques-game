import { Link } from 'react-router-dom';
import { useI18n } from '../i18n';

export function NotFound() {
  const { t } = useI18n();
  return <div className="page"><p>{t('error.notFound')}</p><Link className="btn" to="/">{t('results.home')}</Link></div>;
}
