// Shared types used by both the ingestion pipeline (scripts/) and the web app (src/).

export type Lang = 'en' | 'zh-Hans' | 'zh-Hant';
export const LANGS: Lang[] = ['en', 'zh-Hans', 'zh-Hant'];

/** A string available in each UI language. zh-Hans may be derived from zh-Hant by OpenCC conversion. */
export type Localized = { en: string; 'zh-Hans': string; 'zh-Hant': string };
/** Partially localised text (e.g. a museum description that only exists in English). */
export type MaybeLocalized = Partial<Localized>;

export type MuseumId = 'npm' | 'cma' | 'met' | 'fsg' | 'aic';

export type Category =
  | 'ceramics' | 'bronze' | 'jade' | 'painting' | 'calligraphy' | 'lacquer'
  | 'sculpture' | 'textile' | 'metalwork' | 'enamel' | 'furniture' | 'glass'
  | 'carving' | 'stone' | 'print' | 'decorative';

/**
 * Geographical precision (spec §6):
 * 1 specific location (city, site, kiln), 2 province / historical region,
 * 3 broad region (e.g. "northern China"), 4 archaeological culture / tradition area,
 * 5 uncertain – not playable in the standard map mode.
 */
export type GeoPrecision = 1 | 2 | 3 | 4 | 5;
export type Confidence = 'high' | 'medium' | 'low';

/** How the place of creation was determined. Shown to players on the reveal screen. */
export type GeoBasis =
  | 'museum-origin'      // museum states place of origin / manufacture explicitly
  | 'museum-culture'     // museum names an archaeological culture
  | 'kiln-attribution'   // museum names a kiln / ware type ("Jingdezhen ware", "汝窯")
  | 'workshop-attribution' // e.g. Qing imperial workshops, imperial reign-marked porcelain
  | 'artist-activity'    // artist's documented main place of activity (painting/calligraphy)
  | 'museum-description' // the museum's description states where this object was made
  | 'none';

export interface GeoAttribution {
  placeId: string | null;        // gazetteer id
  /** Gazetteer places whose boundaries (public/data/places.json) together form the accepted area.
   *  Usually [placeId]; two provinces for "Henan or Hebei"; empty when there is no defensible place. */
  areaIds: string[];
  lat: number | null;
  lon: number | null;
  radiusKm: number;              // uncertainty radius used for display + scoring tolerance
  precision: GeoPrecision;
  confidence: Confidence;        // confidence in the *source* statement, not its precision
  basis: GeoBasis;
  evidence: string;              // the museum text that triggered the attribution (verbatim)
  evidenceField: string;         // which source field that text came from
}

export interface DateRange {
  earliest: number;  // astronomical-ish year; negative = before year 1 (we use -1 for 1 BC, no year 0 handling needed at this granularity)
  latest: number;
  display: string;   // museum's own date string, verbatim
  source: string;    // field it came from
}

/** One photograph of an object. */
export interface ImageView { display: string; zoom: string; thumb: string }

export interface GameObject {
  id: string;                    // `${museum}-${museumObjectId}`
  museum: MuseumId;
  museumObjectId: string;
  accession: string;
  title: MaybeLocalized;         // museum titles; zh-Hans derived from zh-Hant by OpenCC where only Traditional exists
  titleSource: Partial<Record<Lang, 'museum' | 'opencc'>>;
  image: {
    display: string;             // ~1000–1600px for normal viewing
    zoom: string;                // high resolution for deep zoom
    thumb: string;
    iiif?: string;               // IIIF Image API base, when available
    width?: number;
    height?: number;
    /** Further photographs of the same object (other sides, details, marks), when the museum publishes them. */
    more?: ImageView[];
  };
  recordUrl: string;
  license: 'CC0' | 'CC BY 4.0' | 'Public Domain';
  attribution: string;
  category: Category;
  categorySource: string;
  medium?: string;
  technique?: string;
  dimensions?: string;
  artist?: string;
  date: DateRange;
  periodIds: string[];           // periodisation ids (see shared/periods.ts), most specific first
  periodSource: string;          // verbatim museum period/culture text
  geo: GeoAttribution;
  findspot?: string;             // place of excavation / discovery (never used as the answer)
  description?: MaybeLocalized;
  descriptionSource?: string;
  playable: 'full' | 'chronology-only';
}

/** Compact index entry shipped to the client for selection & filtering. */
export interface IndexEntry {
  id: string;
  m: MuseumId;
  c: Category;
  p: string;       // primary period id
  e: number;       // earliest
  l: number;       // latest
  g: GeoPrecision;
  r: string | null; // macro-region id
  s: number;       // shard number
  b?: string;      // basis of place attribution: o origin · c culture · k kiln · w workshop · a artist · d description · n none
  t?: 1;           // chronology-only object suitable for a time-only daily round (not an accessory)
}
