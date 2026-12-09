// Parsing of English museum date strings into [earliest, latest] year ranges.
// Handles: "ca. 1200–1046 BCE", "206 BCE–9 CE", "12th century", "late 12th–early 13th century",
// "4th–3rd century BCE", "1713–22", "1500s", "dated 1352", "ca. 3000 BCE".

export interface ParsedDate { earliest: number; latest: number }

const ORD = /(\d{1,2})(?:st|nd|rd|th)/;

function centuryRange(c: number, bc: boolean, qualifier?: string): [number, number] {
  // AD: 12th century = 1101–1200 (we use 1100–1199, the museum convention).
  let s: number, e: number;
  if (bc) { s = -(c * 100); e = -(c - 1) * 100 - 1; }
  else { s = (c - 1) * 100; e = (c - 1) * 100 + 99; }
  const q = (qualifier ?? '').toLowerCase();
  const span = e - s;
  if (/early/.test(q)) e = s + Math.round(span * 0.4);
  else if (/mid|middle/.test(q)) { s = s + Math.round(span * 0.3); e = s + Math.round(span * 0.4); }
  else if (/late/.test(q)) s = e - Math.round(span * 0.4);
  else if (/first half/.test(q)) e = s + Math.round(span / 2);
  else if (/second half/.test(q)) s = s + Math.round(span / 2);
  return [s, e];
}

export function parseEnglishDate(raw: string | undefined | null): ParsedDate | null {
  if (!raw) return null;
  let t = raw.replace(/[–—−]/g, '-').replace(/\s+/g, ' ').replace(/\bB\.?C\.?E?\.?\b/gi, 'BCE').replace(/\b(A\.?D\.?|C\.?E\.?)\b/gi, 'CE').trim();
  t = t.replace(/^(ca\.?|circa|about|approximately|probably|possibly|dated|inscribed|datable to)\s*/i, '');
  t = t.replace(/\bca\.?\s*/gi, '');
  const isBC = (s: string) => /BCE/.test(s);

  // Centuries: "late 12th-early 13th century", "4th-3rd century BCE", "12th century"
  const cent = t.match(/((?:early|mid|middle|late|first half of(?: the)?|second half of(?: the)?)\s*)?(\d{1,2})(?:st|nd|rd|th)(?:\s*century)?\s*(BCE|CE)?\s*(?:-|to|or)\s*((?:early|mid|middle|late|first half of(?: the)?|second half of(?: the)?)\s*)?(\d{1,2})(?:st|nd|rd|th)\s*centur(?:y|ies)\s*(BCE|CE)?/i);
  if (cent) {
    const bc2 = cent[6] === 'BCE';
    const bc1 = cent[3] ? cent[3] === 'BCE' : bc2;
    const a = centuryRange(+cent[2], bc1, cent[1]);
    const b = centuryRange(+cent[5], bc2, cent[4]);
    return { earliest: Math.min(a[0], b[0]), latest: Math.max(a[1], b[1]) };
  }
  const one = t.match(/((?:early|mid|middle|late|first half of(?: the)?|second half of(?: the)?)[\s-]*)?(\d{1,2})(?:st|nd|rd|th)[\s-]*century\s*(BCE|CE)?/i);
  if (one && ORD.test(one[0])) {
    const [s, e] = centuryRange(+one[2], one[3] === 'BCE', one[1]);
    return { earliest: s, latest: e };
  }
  // Decades / centuries as "1500s"
  const s00 = t.match(/^(early |mid-?|late )?(\d{3,4})0s\b/i);
  if (s00) {
    const base = +s00[2] * 10;
    const isCentury = s00[2].endsWith('0') && base % 100 === 0;
    const len = isCentury ? 100 : 10;
    let s = base, e = base + len - 1;
    const q = (s00[1] ?? '').toLowerCase();
    if (q.startsWith('early')) e = s + Math.round(len * 0.4);
    if (q.startsWith('late')) s = e - Math.round(len * 0.4);
    if (q.startsWith('mid')) { s += Math.round(len * 0.3); e = s + Math.round(len * 0.4); }
    return { earliest: s, latest: e };
  }
  // Ranges "206 BCE-9 CE", "1200-1046 BCE", "1713-22", "618-907"
  const rng = t.match(/(\d{1,5})\s*(BCE|CE)?\s*(?:-|to)\s*(\d{1,5})\s*(BCE|CE)?/i);
  if (rng) {
    let a = +rng[1]; let b = +rng[3];
    const bcB = rng[4] === 'BCE';
    const bcA = rng[2] ? rng[2] === 'BCE' : bcB;
    if (!bcA && !bcB && b < a && rng[3].length < rng[1].length) {
      // "1713-22" → 1722
      const prefix = rng[1].slice(0, rng[1].length - rng[3].length);
      b = +(prefix + rng[3]);
    }
    if (bcA) a = -a;
    if (bcB) b = -b;
    if (a > b) [a, b] = [b, a];
    return { earliest: a, latest: b };
  }
  const single = t.match(/(\d{1,5})\s*(BCE|CE)?/);
  if (single) {
    const y = isBC(single[2] ?? '') ? -+single[1] : +single[1];
    if (y > 2100) return null;
    const approx = /^(ca|circa|about)/i.test(raw.trim());
    return approx ? { earliest: y - 25, latest: y + 25 } : { earliest: y, latest: y };
  }
  return null;
}
