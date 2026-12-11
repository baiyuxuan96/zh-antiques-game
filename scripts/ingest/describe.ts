// Places of manufacture stated in museum descriptions (spec §6: use the museum's own statements).
//
// Descriptions mention many places for context — comparisons, history, where a material was mined,
// where similar pieces were excavated — so a place is accepted only when ALL of these hold:
//   1. a known place (gazetteer, Chinese or English name) appears right before a manufacturing verb
//      (燒造, 生產, 製作, 製品 … / made in, produced at …);
//   2. the sentence refers to this object (此器, 這件, 本件 … / "this", "the present") or is the
//      description's opening sentence;
//   3. it contains no comparison, imitation, influence or find-spot words (仿, 類似, 出土, 墓 …);
//   4. it is not about the source of a material (所產, 出產 — e.g. 「昌化所產印石」).
// A sentence saying the object was made abroad (英國製品, 印度或尼泊爾所製) marks it as not Chinese.

import { matchPlaces, PLACE_BY_ID, type Place } from '../../shared/gazetteer';
import type { Confidence } from '../../shared/types';

export type DescriptionPlace =
  | { kind: 'place'; place: Place; evidence: string; confidence: Confidence }
  | { kind: 'foreign'; evidence: string };

const ZH_VERB = /(燒造|燒製|所燒|燒成|生產|製作|製造|所製|製成|製品|產品|所造|琢製|窯廠|窯場|窯口|窯所)/g;
const ZH_THIS = /(此器|此件|此品|此物|此碗|此盤|此瓶|此壺|此杯|此盒|此像|此罐|此爐|本器|本件|本品|該器|該件|這件|這類|此類|這批|這組|此組|此對|這對|此套|全器|此作)/;
const ZH_EXCLUDE = /(仿|摹|類似|相似|相近|近似|如同|不同|影響|啟發|參考|出土|發現|發掘|墓葬|墓中|窖藏|傳入|輸入|外銷|風格|一類|同類|類型|作坊之|所產|出產|產地為)/;
const ZH_UNSURE = /(可能|或為|或是|或係|或可|疑為|疑是|推測|似為|大概|或許)/;
/** Foreign manufacture needs a reference to this very object (not 這類/此類 "this kind") and a production verb. */
const ZH_THIS_STRICT = /(此器|此件|此品|此物|此像|本器|本件|本品|該器|該件|這件)/;
const ZH_MADE = /(製作|製造|所製|製成|製品|產品|生產|所造)/;
const ZH_FOREIGN = /(英國|法國|德國|瑞士|義大利|意大利|荷蘭|比利時|奧地利|俄國|俄羅斯|歐洲|西洋|美國|日本|朝鮮|高麗|韓國|越南|安南|泰國|暹羅|緬甸|印度|尼泊爾|西藏|波斯|伊朗|土耳其|鄂圖曼|蒙兀兒|中亞|阿富汗)/;

const EN_VERB = /\b(made|produced|manufactured|fired|potted|woven|carved|cast|decorated|painted)\s+(?:at|in)\s+(?:the\s+)?(?:imperial\s+)?(?:kilns?\s+(?:at|of)\s+)?([A-Z][\w'’-]+(?:[\s,]+[A-Z][\w'’-]+){0,3})/g;
const EN_THIS = /\b(this|the present|these|the (?:bowl|vase|jar|dish|cup|box|figure|plate|ewer|piece|object|vessel))\b/i;
const EN_EXCLUDE = /\b(imitat|in the style|similar|resembl|like those|comparable|influenc|excavated|found|discovered|tomb|burial|unlike|whereas|export(?:ed)? to|for export to)\w*/i;
const EN_UNSURE = /\b(probably|possibly|perhaps|likely|may have been|might have been|attributed)\b/i;
const EN_FOREIGN = /^(Japan|Korea|Vietnam|India|Nepal|Tibet|Persia|Iran|Turkey|England|France|Germany|Holland|the Netherlands|Europe|Italy)\b/;

const MING_QING = /(明|清|洪武|永樂|宣德|成化|弘治|正德|嘉靖|隆慶|萬曆|天啟|崇禎|順治|康熙|雍正|乾隆|嘉慶|道光|咸豐|同治|光緒|宣統)/;

/** Institutions that pin a place: the imperial kiln factory and the palace workshops. */
const ZH_INSTITUTIONS: [RegExp, string][] = [
  [/(御窯廠|御器廠|御廠)/, 'city-jingdezhen'],
  [/(造辦處)/, 'city-beijing'],
];

function sentencesZh(text: string): string[] {
  return text.split(/[。；;！？\n]/).map((s) => s.trim()).filter(Boolean);
}
function sentencesEn(text: string): string[] {
  return text.split(/(?<=[.;!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
}

export function placeFromDescription(zh: string | undefined, en: string | undefined): DescriptionPlace | null {
  if (zh) {
    const ss = sentencesZh(zh);
    for (let i = 0; i < ss.length; i++) {
      const s = ss[i];
      const aboutThis = ZH_THIS.test(s) || i === 0;
      if (!aboutThis || ZH_EXCLUDE.test(s)) continue;
      ZH_VERB.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = ZH_VERB.exec(s))) {
        const before = s.slice(Math.max(0, m.index - 14), m.index);
        if (ZH_FOREIGN.test(before)) {
          // A foreign part reused in a Chinese-made object (拆下…運用, 改製) is not foreign manufacture.
          if (ZH_THIS_STRICT.test(s) && ZH_MADE.test(m[0]) && !/(拆下|改製|改作|改裝|運用|再利用)/.test(s)) return { kind: 'foreign', evidence: s };
          continue;
        }
        const conf: Confidence = ZH_UNSURE.test(s) ? 'medium' : 'high';
        for (const [re, id] of ZH_INSTITUTIONS) if (re.test(before)) return { kind: 'place', place: PLACE_BY_ID[id], evidence: s, confidence: conf };
        let hits = matchPlaces(before, ['kiln', 'city', 'province']);
        // 官窯 in Ming/Qing writing means the imperial kilns at Jingdezhen; only 南宋/修內司/郊壇 官窯 is Hangzhou.
        if (hits.some((h) => h.place.id === 'kiln-guan-hangzhou') && !/南宋|修內司|郊壇/.test(s)) {
          if (MING_QING.test(s)) return { kind: 'place', place: PLACE_BY_ID['city-jingdezhen'], evidence: s, confidence: conf };
          hits = hits.filter((h) => h.place.id !== 'kiln-guan-hangzhou');
        }
        // "江蘇、浙江一帶" — more than one province and nothing more specific: ambiguous, skip.
        const provinces = new Set(hits.filter((h) => h.place.kind === 'province').map((h) => h.place.id));
        if (hits.length && hits[0].place.kind === 'province' && provinces.size > 1) continue;
        if (hits.length) return { kind: 'place', place: hits[0].place, evidence: s, confidence: conf };
      }
    }
  }
  if (en) {
    const ss = sentencesEn(en);
    for (let i = 0; i < ss.length; i++) {
      const s = ss[i];
      if (!(EN_THIS.test(s) || i === 0) || EN_EXCLUDE.test(s)) continue;
      EN_VERB.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = EN_VERB.exec(s))) {
        const where = m[2];
        if (EN_FOREIGN.test(where)) return { kind: 'foreign', evidence: s };
        const hits = matchPlaces(where, ['kiln', 'city', 'province', 'region']);
        if (hits.length) return { kind: 'place', place: hits[0].place, evidence: s, confidence: EN_UNSURE.test(s) ? 'medium' : 'high' };
      }
    }
  }
  return null;
}
