import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import type { GameObject } from '../../shared/types';
import { useI18n } from '../i18n';
import { getObject, loadPlaces } from '../game/data';
import type { AreaGeometry } from '../../shared/geometry';
import { ObjectInfo } from '../components/ObjectInfo';
import { ObjectViewer } from '../components/ObjectViewer';
import { MapPicker } from '../components/MapPicker';

/** Detail page for one object, linked from the results page. */
export function ObjectPage() {
  const { id } = useParams();
  const { t } = useI18n();
  const [o, setO] = useState<GameObject | null | undefined>(undefined);
  const [places, setPlaces] = useState<Record<string, AreaGeometry>>({});
  useEffect(() => { if (id) getObject(id).then(setO, () => setO(null)); loadPlaces().then(setPlaces); }, [id]);
  const reveal = useMemo(() => (o && o.geo.lat !== null
    ? { answer: { lat: o.geo.lat, lon: o.geo.lon!, radiusKm: o.geo.radiusKm, areas: (o.geo.areaIds ?? []).map((a) => places[a]).filter(Boolean) }, pin: null }
    : null), [o, places]);
  if (o === undefined) return <p className="loading">{t('common.loading')}</p>;
  if (o === null) return <p className="error">{t('error.notFound')}</p>;
  return (
    <div className="page object-page">
      <div className="object-layout">
        <ObjectViewer object={o} showCaption />
        <div>
          {reveal && <div className="object-map"><MapPicker pin={null} reveal={reveal} compact /></div>}
          <ObjectInfo object={o} />
        </div>
      </div>
    </div>
  );
}
