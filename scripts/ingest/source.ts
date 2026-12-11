import type { ImageView } from '../../shared/types';
// The common intermediate format every museum adapter produces.
// Adapters copy museum fields verbatim; ALL interpretation happens in normalize.ts so that the rules are
// identical across museums and the original wording is preserved for traceability.

import type { MuseumId } from '../../shared/types';

export interface SourceRecord {
  museum: MuseumId;
  museumObjectId: string;
  accession: string;
  recordUrl: string;

  titleEn?: string;
  titleZhHant?: string;
  titleZhHans?: string;

  image: { display: string; zoom: string; thumb: string; iiif?: string; width?: number; height?: number; more?: ImageView[] } | null;
  license: 'CC0' | 'CC BY 4.0' | 'Public Domain' | null;   // null = not openly licensed → rejected
  attribution: string;

  culture?: string;          // museum "culture" field, verbatim
  periodText?: string;       // museum period / dynasty / era text (English)
  periodTextZh?: string;     // NPM 時代 field
  dateText?: string;         // museum's display date
  dateEarliest?: number;     // museum-supplied numeric dates, if any
  dateLatest?: number;

  classification?: string;   // museum classification / object type / 分類
  medium?: string;
  technique?: string;
  dimensions?: string;
  artist?: string;

  /** Text from fields that explicitly state where the object was made ("Origin", "Made in", city/state). */
  originText?: string;
  originField?: string;
  /** Text from excavation / find-spot fields. Never used as the answer. */
  findspotText?: string;

  descriptionEn?: string;
  descriptionZhHant?: string;
  descriptionSource?: string;
}
