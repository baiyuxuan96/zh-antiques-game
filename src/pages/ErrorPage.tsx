import { useRouteError } from 'react-router-dom';
import { useI18n } from '../i18n';

/** Shown instead of a blank page if rendering fails. The technical message helps diagnose device-specific bugs. */
export function ErrorPage() {
  const err = useRouteError() as { message?: string } | undefined;
  const { t } = useI18n();
  return (
    <div className="page error-page">
      <p className="lead">{t('error.crash')}</p>
      <button type="button" className="btn btn-primary" onClick={() => location.reload()}>{t('error.reload')}</button>
      <details className="muted small"><summary>Details</summary><pre>{String(err?.message ?? err)}{'\n'}{navigator.userAgent}</pre></details>
    </div>
  );
}
