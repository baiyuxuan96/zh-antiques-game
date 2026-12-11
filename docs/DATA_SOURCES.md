# Data sources: investigation and decisions

Investigated December 2026. Each finding was verified against the live service, not assumed.

## National Palace Museum, Taipei (國立故宮博物院) — priority source

| | |
|---|---|
| Browsable portal | https://digitalarchive.npm.gov.tw/opendata — 108,671 records (bronze 6,236 · ceramics 24,201 · jade 12,327 · enamel 2,521 · painting 16,698 · calligraphy 5,763 · …) |
| Bulk API | `https://odapi.npm.gov.tw/data/open/api/v1/digitalCollection/<category>.json`, listed on data.gov.tw (datasets 169547–169562: `ceramics`, `paintings`, `calligraphicWorks`, `jades`, `carvings`, `lacquerWares`, `enamelWares`, `textiles`, `tapestriesAndEmbroideries`, `studioImplements`, `miscellaneousObjects`, `fans`, plus `rubbings`, `calligraphicModelBooks`, `coins` which we exclude) |
| Fields | identifier, name, category, size, era, desc, url, imageUrl_s, imageUrl_m (600 px) |
| Images | IIIF Image API at `iiifod.npm.gov.tw` (manifests at `/opendata/Integrate/GetJson?cid=<id>&dept=<dept>`). Verified that browsers can embed these images from a third-party page. |
| Licence | CC BY 4.0 (attribution: "<title>。國立故宮博物院，台北，CC BY 4.0 @ www.npm.gov.tw"); low-resolution images also CC0 |
| Metadata quality | Good Chinese titles (e.g. 「龍紋風字硯」), English titles for many, era strings in Chinese (明至清, 清乾隆). **No place-of-manufacture field.** Place can only be derived from kiln names in titles (汝窯, 定窯, 景德鎮…), named archaeological cultures, painters with documented bases, and imperial reign-marked porcelain. |
| Status | **Integrated.** 93,725 records downloaded (incl. `bronzes.json`, 6,238 records, not listed on data.gov.tw). The API server only accepts connections from Taiwanese IP addresses: from elsewhere TCP connections time out. Re-run `npm run ingest:npm` over a Taiwan connection/VPN; responses are cached in `data/raw/npm/`. |
| Images in practice | The API's `imageUrl_m` is `digitalarchive.npm.gov.tw/Image/GetImage?ImageId=…&randomCode=…` (the `randomCode` is required; without it a placeholder is served). These embed fine from other sites and work from outside Taiwan, but are capped at **600 px**, so NPM objects zoom less deeply than other museums'. Full-resolution IIIF exists, but its image names are not in the API (they would need the per-object IIIF manifest). |
| Era field | 時代 strings are parsed by `scripts/ingest/dates-zh.ts`: dynasty/reign names, regnal years (清 乾隆七年 → 1742), 中華民國N年, centuries (明 十五世紀上半葉, 十六-十七世紀), explicit years, and 待訂 (undated → rejected). Eras naming Japan, Korea, Vietnam etc. (and Japanese kilns such as 有田窯, 瀨戶窯) are excluded. 40,386 NPM records have an empty era and are not used. |
| Descriptions | Chinese 說明 for ~40% of records (e.g. 14,613 ceramics) — shown in both Chinese scripts (Simplified via OpenCC), with a note in the English UI. |

## Cleveland Museum of Art — integrated

* API: `https://openaccess-api.clevelandart.org/api/artworks/?culture=China&cc0=1&has_image=1` — 2,887 hits; 2,818 after removing "China or Japan", "Korea", "China ?" etc.
* Licence: CC0 per object (`share_license_status`). Images on `openaccess-cdn.clevelandart.org` (web ~1000 px, print ~3400 px).
* Strengths: numeric `creation_date_earliest/latest`; the `culture` field often carries a place ("China, Jiangxi province, Jingdezhen kilns"); descriptions and "did you know" texts.
* Watch-outs found: placeholder date "0" (−1/−1) on undated natural objects; Hangul titles in `title_in_original_language` for Korean objects.

## The Metropolitan Museum of Art — integrated (harvest in progress)

* Search: `/public/collection/v1.1/search?departmentId=6&hasImages=true&q=China` (the old v1 search was retired on 2026-10-01). Paginated; Elastic caps results at 10,000 (9,998 ids retrieved of 12,993 hits — split the query by date range to get the rest).
* Objects: `/public/collection/v1/objects/{id}`; `isPublicDomain` → CC0 image (`primaryImageSmall`, `primaryImage`).
* Strengths: medium often names the ware ("Porcelain … (Jingdezhen ware)"); `period` gives reign marks ("Kangxi mark and period"); `city/state/geographyType` occasionally give the place of manufacture.
* Watch-outs: requests are throttled by the CDN (HTTP 403); the harvester backs off and caches every response, so it can be stopped and resumed.

## Smithsonian — Freer Gallery of Art & Arthur M. Sackler Gallery (National Museum of Asian Art) — integrated

* Bulk metadata: Smithsonian Open Access S3 bucket, `metadata/edan/fsg/*.txt` (line-delimited JSON, CC0). No API key needed for the bulk files.
* 1,632 Chinese records with CC0 images in the current dump.
* Images: `ids.si.edu/ids/deliveryService?id=<idsId>&max=<px>`.
* Strengths: explicit `place: Origin` field ("Anyang, probably Henan province, China"); archaeological cultures named.
* Watch-outs: "Origin: purportedly found at …" is a find-spot, not an origin; "Korea or China"; HTML in titles.

## Art Institute of Chicago — integrated

* API: `https://api.artic.edu/api/v1/artworks/search` (Elasticsearch query in URL parameters; identify with an `AIC-User-Agent` header). Query: place of origin "China" or style "Chinese", public domain, with an image.
* The search returns at most 1,000 hits per query, so `scripts/ingest/adapters/aic.ts` splits the harvest into seven date ranges (2,144 records, each under the limit).
* Licence: data CC0; the `description` field CC BY 4.0 (credited as such); public-domain images from the AIC IIIF server (`https://www.artic.edu/iiif/2/<id>/full/843,/0/default.jpg`, their recommended size).
* Like Cleveland, the place field is usually just "China": attributions come from ware names in the medium ("Qingbai ware …"), reign marks and painters. 434 fully playable + 1,641 chronology-only.
* The IIIF server is behind Cloudflare bot protection that refuses scripted clients (and the automated test browser); it is intended for ordinary browsers.

## Mainland Chinese museums

Checked and not usable: the Palace Museum (Beijing), the National Museum of China and the Shanghai Museum publish collections online for viewing under "all rights reserved", without open licences, bulk data or APIs. Taiwan's National Palace Museum (above) is the main open-licensed collection of Chinese art in the Chinese-speaking world.

## Candidates for later

* **Harvard Art Museums**, **Princeton**, **Minneapolis Institute of Art** — open data with varying image licences; check per object.
* **Palace Museum, Beijing** — digital collection is browsable but has no open licence for reuse; not used.

## Playability rules (spec §15)

An object enters the game only if it has: an image under an explicit open licence; a title; a date range no wider than 450 years (600 before the Common Era, so a whole-dynasty date like "Shang" is accepted; 2,600 for prehistory); and a period that can be mapped to the Chinese periodisation. It is *fully* playable only if its place of manufacture reaches precision level 1–4:

| Level | Meaning | Typical radius | Example basis |
|---|---|---|---|
| 1 | Specific site, city or kiln | 20–40 km | "Jingdezhen ware", "Anyang", painter based in Suzhou |
| 2 | Province or historical region | 120–300 km | "Zhejiang province", Cizhou-type kilns, painter's documented base |
| 3 | Broad region | 140–650 km (min. tolerance 300) | "Northern China", "Henan or Hebei", Lake Tai region |
| 4 | Archaeological culture area | 80–420 km | Liangzhu, Hongshan, Majiayao culture |
| 5 | Uncertain | — | "China" only, find-spot only → chronology-only |

Each object stores **how** its place was determined (`geo.basis`), the museum text that triggered it (`geo.evidence`), the field it came from, a confidence level, and any find-spot separately. Museum fields are never overwritten; all interpretation happens in `scripts/ingest/normalize.ts` so the rules are identical for every museum. See `docs/DATA_REPORT.md` for the current numbers.

## Places stated in museum descriptions

`scripts/ingest/describe.ts` reads a place of manufacture from a museum's own description only when the sentence refers to this object (此器, 這件 … / "this …") or opens the description, a known place stands right before a manufacturing verb (燒造, 生產, 製作 … / "made in"), and there are no comparison, imitation, find-spot or material-source words (仿, 類似, 出土, 所產 …). 官窯 in Ming/Qing writing is read as the Jingdezhen imperial kilns. Yield is small — 22 objects — because the National Palace Museum's descriptions rarely state a place; accuracy was preferred over volume. Descriptions stating that this very object was made abroad (e.g. 「此像應是印度或尼泊爾所製」) exclude it as not Chinese, unless its own title names a Chinese kiln, or the sentence is about a reused foreign part.

## Place boundaries

Accepted answer areas use real administrative boundaries from [geoBoundaries](https://www.geoboundaries.org): China ADM1 provinces (public domain) and ADM2 county-level units (Open Data Commons PDDL, source: National Administration of Surveying, Mapping and Geoinformation of China). `scripts/build-places.ts` resolves every gazetteer place to a union of these polygons (rules in `shared/areas.ts`), simplifies them to a 1.5 km tolerance and writes `public/data/places.json` (~250 KB). It prints `data/reports/places.txt`, listing the county each city or kiln resolved to, and fails the tests if any place's marker falls outside its own area. County names in the data are sometimes dated or misspelled, so places are resolved by their coordinates rather than by name. The data has no prefecture level, so a "city" area is built from the county containing the place plus the neighbouring counties of the same province within 65 km (GADM, which has prefectures, forbids redistribution).

## Collectors' seals

The accomplishment seal is one of six real collectors' seal impressions (藝林真賞, 審定珍玩, 真賞圖書, 平生真賞,
恕齋鑒賞, 瑤華道人審定真跡神品) from Wikimedia Commons (`File:印章 <inscription>.jpg`, public domain; images from the
Shanghai Library's seal archive). They were cut out of the paper background and saved in `public/seals/`.
