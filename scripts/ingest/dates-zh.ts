// Parsing of Chinese era strings as used by the National Palace Museum (時代 field):
//   "清 乾隆七年" (regnal year → 1742), "中華民國三十三年（1944）", "明 十五世紀上半葉",
//   "明 十六-十七世紀", "越南 十五至十六世紀", "西元1368-1911年", "待訂".
// Returns null when the string contains no numeric information (the dynasty name alone is handled by
// period matching in normalize.ts).

import { REIGNS } from '../../shared/periods';
import type { ParsedDate } from './dates';

const DIGIT: Record<string, number> = { 〇: 0, 零: 0, 一: 1, 二: 2, 兩: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };

/** Chinese numerals up to 99 ("十五", "二十", "三十三", "七"). */
export function zhNumber(s: string): number | null {
  if (/^\d+$/.test(s)) return +s;
  if (s === '元') return 1;
  if (!s) return null;
  if (s.includes('十')) {
    const [a, b] = s.split('十');
    const tens = a ? DIGIT[a] : 1;
    const ones = b ? DIGIT[b] : 0;
    if (tens === undefined || ones === undefined) return null;
    return tens * 10 + ones;
  }
  return s.length === 1 && DIGIT[s] !== undefined ? DIGIT[s] : null;
}

const NUM = '[〇零一二兩三四五六七八九十\\d]+';

function century(c: number, bc: boolean, q: string): [number, number] {
  let s = bc ? -(c * 100) : (c - 1) * 100;
  let e = bc ? -(c - 1) * 100 - 1 : (c - 1) * 100 + 99;
  if (/上半|前半/.test(q)) e = s + 49;
  else if (/下半|後半|后半/.test(q)) s = s + 50;
  else if (/初|早/.test(q)) e = s + 40;
  else if (/中/.test(q)) { s = s + 30; e = s + 40; }
  else if (/末|晚/.test(q)) s = e - 40;
  return [s, e];
}

export function parseChineseEra(raw: string | undefined | null): ParsedDate | null {
  if (!raw) return null;
  const t = raw.replace(/\s+/g, ' ').trim();
  if (/待訂|待定|不詳|不详/.test(t)) return null;

  // Explicit Western years: （1944） / (1742) / 西元1368-1911年 / 公元前206年
  const paren = t.match(/[（(]\s*(\d{3,4})\s*[)）]/);
  if (paren) return { earliest: +paren[1], latest: +paren[1] };
  const western = /世紀|世纪/.test(t) ? null : t.match(/(?:西元|公元)\s*(前)?\s*(\d{1,4})\s*(?:年)?\s*(?:[-－—~～至]\s*(前)?\s*(\d{1,4}))?/);
  if (western) {
    const a = western[1] ? -+western[2] : +western[2];
    const b = western[4] ? (western[3] ? -+western[4] : +western[4]) : a;
    return { earliest: Math.min(a, b), latest: Math.max(a, b) };
  }

  // Regnal years: 乾隆七年, 康熙元年, 中華民國三十三年
  const roc = t.match(new RegExp(`(?:中華)?民國(${NUM}|元)年`));
  if (roc) { const n = zhNumber(roc[1]); if (n) return { earliest: 1911 + n, latest: 1911 + n }; }
  for (const r of REIGNS) {
    const names = [r.short['zh-Hant'], r.short['zh-Hans']];
    for (const name of names) {
      const m = t.match(new RegExp(`${name}(${NUM}|元)年`));
      if (m) {
        const n = zhNumber(m[1]);
        if (n && r.start + n - 1 <= r.end + 1) return { earliest: r.start + n - 1, latest: r.start + n - 1 };
      }
    }
  }

  // Centuries: 十五世紀上半葉, 十六-十七世紀, 十五至十六世紀, 西元前三世紀
  const cr = t.match(new RegExp(`(前)?(${NUM})(?:世紀|世纪)?\\s*(?:[-－—~～至到])\\s*(前)?(${NUM})\\s*(?:世紀|世纪)(\\S*)`));
  if (cr) {
    const c1 = zhNumber(cr[2]); const c2 = zhNumber(cr[4]);
    if (c1 && c2) {
      const bc2 = !!cr[3]; const bc1 = cr[1] ? true : bc2;
      const a = century(c1, bc1, ''); const b = century(c2, bc2, cr[5] ?? '');
      return { earliest: Math.min(a[0], b[0]), latest: Math.max(a[1], b[1]) };
    }
  }
  const c = t.match(new RegExp(`(前)?(${NUM})(?:世紀|世纪)(\\S*)`));
  if (c) {
    const n = zhNumber(c[2]);
    if (n) { const [s, e] = century(n, !!c[1], c[3] ?? ''); return { earliest: s, latest: e }; }
  }
  return null;
}

/** Era or title markers showing an object was made outside China (Japanese, Korean, Vietnamese, … wares at NPM). */
export const NON_CHINESE_ZH = /日本|越南|安南|朝鮮|朝鲜|高麗|高丽|韓國|韩国|泰國|泰国|暹羅|緬甸|印度|伊朗|波斯|土耳其|歐洲|欧洲|英國|法國|德國|荷蘭|義大利|西藏|尼泊爾|有田|伊萬里|瀨戶|瀬戶|美濃|信樂|唐津|京燒|薩摩/;
