// Chinese historical periodisation used throughout the game.
//
// Dynasties and archaeological cultures are the organising framework; years are secondary data
// used for scoring and sorting. Years are integers: negative = BC (‑1046 = 1046 BC). Year ranges
// follow conventional Chinese historiography (e.g. 夏商周断代工程 dates for Shang/Zhou); prehistoric
// cultures use conventional approximate ranges (always shown with "c.").
//
// Lanes: 0 = main dynastic sequence; 1 = parallel regimes and regional cultures
// (Liao, Western Xia, Jin, Northern dynasties, Sanxingdui …); 2–4 = overlapping Neolithic cultures.

import type { Localized } from './types';

export type PeriodKind = 'era' | 'culture' | 'dynasty' | 'subdynasty' | 'subperiod' | 'reign';

export interface Period {
  id: string;
  kind: PeriodKind;
  name: Localized;         // full name: "Tang dynasty" / 唐朝 / 唐朝
  short: Localized;        // band label: "Tang" / 唐 / 唐
  start: number;
  end: number;
  approx?: boolean;        // dates are conventional approximations (prehistory)
  parent?: string;         // id of containing period
  lane: number;
  /** Top-level band the period belongs to (used for daily-challenge variety + filters). */
  band: string;
  /** Text patterns that identify this period in museum metadata. English is matched case-insensitively. */
  match?: { en?: RegExp[]; zh?: string[] };
  /** Gazetteer id of the culture's core area (archaeological cultures only). */
  area?: string;
  note?: Localized;
}

const L = (en: string, hans: string, hant: string = hans): Localized => ({ en, 'zh-Hans': hans, 'zh-Hant': hant });

export const PERIODS: Period[] = [
  // ───────────────────────── Prehistory ─────────────────────────
  { id: 'neolithic', kind: 'era', name: L('Neolithic period', '新石器时代', '新石器時代'), short: L('Neolithic', '新石器', '新石器'),
    start: -6500, end: -1900, approx: true, lane: 0, band: 'neolithic',
    match: { en: [/neolithic/i], zh: ['新石器'] } },
  { id: 'neolithic-late', kind: 'subperiod', name: L('Late Neolithic period', '新石器时代晚期', '新石器時代晚期'), short: L('Late Neolithic', '晚期', '晚期'),
    start: -3500, end: -1900, approx: true, parent: 'neolithic', lane: 0, band: 'neolithic',
    match: { en: [/late neolithic/i], zh: ['新石器時代晚期', '新石器时代晚期'] } },
  { id: 'yangshao', kind: 'culture', name: L('Yangshao culture', '仰韶文化'), short: L('Yangshao', '仰韶'),
    start: -5000, end: -3000, approx: true, parent: 'neolithic', lane: 2, band: 'neolithic', area: 'culture-yangshao',
    match: { en: [/yangshao/i, /banpo/i, /miaodigou/i], zh: ['仰韶', '半坡', '廟底溝', '庙底沟'] } },
  { id: 'hongshan', kind: 'culture', name: L('Hongshan culture', '红山文化', '紅山文化'), short: L('Hongshan', '红山', '紅山'),
    start: -4500, end: -3000, approx: true, parent: 'neolithic', lane: 3, band: 'neolithic', area: 'culture-hongshan',
    match: { en: [/hongshan/i], zh: ['紅山', '红山'] } },
  { id: 'dawenkou', kind: 'culture', name: L('Dawenkou culture', '大汶口文化'), short: L('Dawenkou', '大汶口'),
    start: -4300, end: -2500, approx: true, parent: 'neolithic', lane: 4, band: 'neolithic', area: 'culture-dawenkou',
    match: { en: [/dawenkou/i], zh: ['大汶口'] } },
  { id: 'majiayao', kind: 'culture', name: L('Majiayao culture', '马家窑文化', '馬家窯文化'), short: L('Majiayao', '马家窑', '馬家窯'),
    start: -3300, end: -2000, approx: true, parent: 'neolithic', lane: 3, band: 'neolithic', area: 'culture-majiayao',
    match: { en: [/majiayao/i, /banshan/i, /machang/i, /ma-chia-yao/i, /pan-shan/i], zh: ['馬家窯', '马家窑', '半山', '馬廠', '马厂'] } },
  { id: 'liangzhu', kind: 'culture', name: L('Liangzhu culture', '良渚文化'), short: L('Liangzhu', '良渚'),
    start: -3300, end: -2300, approx: true, parent: 'neolithic', lane: 2, band: 'neolithic', area: 'culture-liangzhu',
    match: { en: [/liangzhu/i], zh: ['良渚'] } },
  { id: 'longshan', kind: 'culture', name: L('Longshan culture', '龙山文化', '龍山文化'), short: L('Longshan', '龙山', '龍山'),
    start: -3000, end: -1900, approx: true, parent: 'neolithic', lane: 4, band: 'neolithic', area: 'culture-longshan',
    match: { en: [/longshan/i, /lung-shan/i], zh: ['龍山', '龙山'] } },
  { id: 'shijiahe', kind: 'culture', name: L('Shijiahe culture', '石家河文化'), short: L('Shijiahe', '石家河'),
    start: -2500, end: -2000, approx: true, parent: 'neolithic', lane: 2, band: 'neolithic', area: 'culture-shijiahe',
    match: { en: [/shijiahe/i], zh: ['石家河'] } },
  { id: 'qijia', kind: 'culture', name: L('Qijia culture', '齐家文化', '齊家文化'), short: L('Qijia', '齐家', '齊家'),
    start: -2200, end: -1600, approx: true, parent: 'neolithic', lane: 3, band: 'neolithic', area: 'culture-qijia',
    match: { en: [/qijia/i], zh: ['齊家', '齐家'] } },

  // ───────────────────────── Bronze Age ─────────────────────────
  { id: 'erlitou', kind: 'culture', name: L('Erlitou culture (Xia?)', '二里头文化（夏）', '二里頭文化（夏）'), short: L('Erlitou', '二里头', '二里頭'),
    start: -1900, end: -1500, approx: true, lane: 0, band: 'erlitou', area: 'site-erlitou',
    match: { en: [/erlitou/i, /\bxia dynasty/i], zh: ['二里頭', '二里头', '夏代', '夏朝'] },
    note: L('Many scholars associate the Erlitou culture with the Xia dynasty of the historical texts; the link is not proven.',
      '许多学者将二里头文化与文献中的夏朝相联系，但这一对应尚无定论。', '許多學者將二里頭文化與文獻中的夏朝相聯繫，但這一對應尚無定論。') },
  { id: 'shang', kind: 'dynasty', name: L('Shang dynasty', '商朝'), short: L('Shang', '商'),
    start: -1600, end: -1046, lane: 0, band: 'shang', match: { en: [/\bshang\b/i, /anyang period/i, /erligang/i], zh: ['商'] } },
  { id: 'shang-early', kind: 'subperiod', name: L('Early Shang (Erligang)', '商代前期（二里岗）', '商代前期（二里岡）'), short: L('Early', '前期'),
    start: -1600, end: -1300, parent: 'shang', lane: 0, band: 'shang', match: { en: [/erligang/i, /early shang/i], zh: ['二里岡', '二里岗', '商代前期', '商早期'] } },
  { id: 'shang-late', kind: 'subperiod', name: L('Late Shang (Anyang)', '商代后期（殷墟）', '商代後期（殷墟）'), short: L('Late', '后期', '後期'),
    start: -1300, end: -1046, parent: 'shang', lane: 0, band: 'shang', match: { en: [/anyang period/i, /late shang/i], zh: ['殷墟', '商代後期', '商晚期', '商代晚期'] } },
  { id: 'sanxingdui', kind: 'culture', name: L('Sanxingdui culture', '三星堆文化'), short: L('Sanxingdui', '三星堆'),
    start: -1700, end: -1150, approx: true, lane: 1, band: 'shang', area: 'site-sanxingdui', match: { en: [/sanxingdui/i], zh: ['三星堆'] } },

  { id: 'western-zhou', kind: 'dynasty', name: L('Western Zhou dynasty', '西周'), short: L('W. Zhou', '西周'),
    start: -1046, end: -771, lane: 0, band: 'western-zhou', match: { en: [/western zhou/i], zh: ['西周'] } },
  { id: 'western-zhou-early', kind: 'subperiod', name: L('Early Western Zhou', '西周早期'), short: L('Early', '早期'), start: -1046, end: -957, parent: 'western-zhou', lane: 0, band: 'western-zhou', match: { en: [/early western zhou/i], zh: ['西周早期'] } },
  { id: 'western-zhou-middle', kind: 'subperiod', name: L('Middle Western Zhou', '西周中期'), short: L('Middle', '中期'), start: -956, end: -858, parent: 'western-zhou', lane: 0, band: 'western-zhou', match: { en: [/middle western zhou/i], zh: ['西周中期'] } },
  { id: 'western-zhou-late', kind: 'subperiod', name: L('Late Western Zhou', '西周晚期'), short: L('Late', '晚期'), start: -857, end: -771, parent: 'western-zhou', lane: 0, band: 'western-zhou', match: { en: [/late western zhou/i], zh: ['西周晚期'] } },

  { id: 'eastern-zhou', kind: 'dynasty', name: L('Eastern Zhou dynasty', '东周', '東周'), short: L('E. Zhou', '东周', '東周'),
    start: -770, end: -256, lane: 0, band: 'eastern-zhou', match: { en: [/eastern zhou/i], zh: ['東周', '东周'] } },
  { id: 'spring-autumn', kind: 'subperiod', name: L('Spring and Autumn period', '春秋时期', '春秋時期'), short: L('Spring & Autumn', '春秋'),
    start: -770, end: -476, parent: 'eastern-zhou', lane: 0, band: 'eastern-zhou', match: { en: [/spring and autumn/i], zh: ['春秋'] } },
  { id: 'warring-states', kind: 'subperiod', name: L('Warring States period', '战国时期', '戰國時期'), short: L('Warring States', '战国', '戰國'),
    start: -475, end: -221, parent: 'eastern-zhou', lane: 0, band: 'eastern-zhou', match: { en: [/warring states/i], zh: ['戰國', '战国'] } },

  { id: 'qin', kind: 'dynasty', name: L('Qin dynasty', '秦朝'), short: L('Qin', '秦'),
    start: -221, end: -206, lane: 0, band: 'qin', match: { en: [/\bqin dynasty/i], zh: ['秦'] } },

  // ───────────────────────── Early Imperial ─────────────────────────
  { id: 'han', kind: 'dynasty', name: L('Han dynasty', '汉朝', '漢朝'), short: L('Han', '汉', '漢'),
    start: -206, end: 220, lane: 0, band: 'han', match: { en: [/\bhan dynasty/i], zh: ['漢', '汉'] } },
  { id: 'western-han', kind: 'subdynasty', name: L('Western Han dynasty', '西汉', '西漢'), short: L('W. Han', '西汉', '西漢'),
    start: -206, end: 8, parent: 'han', lane: 0, band: 'han', match: { en: [/western han/i, /former han/i], zh: ['西漢', '西汉'] } },
  { id: 'xin', kind: 'subdynasty', name: L('Xin dynasty (Wang Mang)', '新朝（王莽）'), short: L('Xin', '新'),
    start: 9, end: 23, parent: 'han', lane: 0, band: 'han', match: { en: [/\bxin dynasty/i, /wang mang/i], zh: ['新莽', '王莽'] } },
  { id: 'eastern-han', kind: 'subdynasty', name: L('Eastern Han dynasty', '东汉', '東漢'), short: L('E. Han', '东汉', '東漢'),
    start: 25, end: 220, parent: 'han', lane: 0, band: 'han', match: { en: [/eastern han/i, /later han/i], zh: ['東漢', '东汉'] } },

  // ───────────────────────── Period of Division ─────────────────────────
  { id: 'three-kingdoms', kind: 'era', name: L('Three Kingdoms period', '三国时期', '三國時期'), short: L('Three Kingdoms', '三国', '三國'),
    start: 220, end: 280, lane: 0, band: 'three-kingdoms', match: { en: [/three kingdoms/i, /\bwu kingdom/i, /kingdom of wu/i, /\bshu han\b/i, /\bcao wei\b/i], zh: ['三國', '三国', '孫吳', '孙吴', '曹魏', '蜀漢', '蜀汉'] } },
  { id: 'jin', kind: 'dynasty', name: L('Jin dynasty (265–420)', '晋朝', '晉朝'), short: L('Jin', '晋', '晉'),
    // "Jin dynasty" is ambiguous with the Jurchen Jin (1115–1234); the normaliser disambiguates by date overlap.
    start: 265, end: 420, lane: 0, band: 'jin', match: { en: [/\bjin dynasty/i], zh: ['晉', '晋'] } },
  { id: 'western-jin', kind: 'subdynasty', name: L('Western Jin dynasty', '西晋', '西晉'), short: L('W. Jin', '西晋', '西晉'),
    start: 265, end: 316, parent: 'jin', lane: 0, band: 'jin', match: { en: [/western jin/i], zh: ['西晉', '西晋'] } },
  { id: 'eastern-jin', kind: 'subdynasty', name: L('Eastern Jin dynasty', '东晋', '東晉'), short: L('E. Jin', '东晋', '東晉'),
    start: 317, end: 420, parent: 'jin', lane: 0, band: 'jin', match: { en: [/eastern jin/i], zh: ['東晉', '东晋'] } },
  { id: 'sixteen-kingdoms', kind: 'era', name: L('Sixteen Kingdoms', '十六国', '十六國'), short: L('16 Kingdoms', '十六国', '十六國'),
    start: 304, end: 439, lane: 1, band: 'jin', match: { en: [/sixteen kingdoms/i], zh: ['十六國', '十六国'] } },
  { id: 'northern-southern', kind: 'era', name: L('Northern and Southern dynasties', '南北朝'), short: L('N. & S. Dynasties', '南北朝'),
    start: 420, end: 589, lane: 0, band: 'northern-southern', match: { en: [/northern and southern dynasties/i, /six dynasties/i], zh: ['南北朝', '六朝'] } },
  { id: 'southern-dynasties', kind: 'subdynasty', name: L('Southern dynasties', '南朝'), short: L('Southern', '南朝'),
    start: 420, end: 589, parent: 'northern-southern', lane: 0, band: 'northern-southern',
    match: { en: [/southern dynasties/i, /liu song/i, /southern qi/i, /\bliang dynasty/i, /\bchen dynasty/i], zh: ['南朝', '劉宋', '刘宋', '南齊', '南齐', '蕭梁', '萧梁', '南陳', '南陈'] } },
  { id: 'northern-dynasties', kind: 'subdynasty', name: L('Northern dynasties', '北朝'), short: L('Northern', '北朝'),
    start: 386, end: 581, parent: 'northern-southern', lane: 1, band: 'northern-southern', match: { en: [/northern dynasties/i], zh: ['北朝'] } },
  { id: 'northern-wei', kind: 'subdynasty', name: L('Northern Wei dynasty', '北魏'), short: L('N. Wei', '北魏'),
    start: 386, end: 534, parent: 'northern-dynasties', lane: 1, band: 'northern-southern', match: { en: [/northern wei/i], zh: ['北魏'] } },
  { id: 'eastern-western-wei', kind: 'subdynasty', name: L('Eastern & Western Wei', '东魏、西魏', '東魏、西魏'), short: L('E./W. Wei', '东西魏', '東西魏'),
    start: 534, end: 557, parent: 'northern-dynasties', lane: 1, band: 'northern-southern', match: { en: [/eastern wei/i, /western wei/i], zh: ['東魏', '东魏', '西魏'] } },
  { id: 'northern-qi-zhou', kind: 'subdynasty', name: L('Northern Qi & Northern Zhou', '北齐、北周', '北齊、北周'), short: L('N. Qi/Zhou', '齐周', '齊周'),
    start: 550, end: 581, parent: 'northern-dynasties', lane: 1, band: 'northern-southern', match: { en: [/northern qi/i, /northern zhou/i], zh: ['北齊', '北齐', '北周'] } },

  { id: 'sui', kind: 'dynasty', name: L('Sui dynasty', '隋朝'), short: L('Sui', '隋'),
    start: 581, end: 618, lane: 0, band: 'sui', match: { en: [/\bsui dynasty/i], zh: ['隋'] } },

  // ───────────────────────── Tang ─────────────────────────
  { id: 'tang', kind: 'dynasty', name: L('Tang dynasty', '唐朝'), short: L('Tang', '唐'),
    start: 618, end: 907, lane: 0, band: 'tang', match: { en: [/\btang dynasty/i], zh: ['唐'] } },
  { id: 'tang-early', kind: 'subperiod', name: L('Early Tang', '初唐'), short: L('Early', '初唐'), start: 618, end: 712, parent: 'tang', lane: 0, band: 'tang', match: { zh: ['初唐'] } },
  { id: 'tang-high', kind: 'subperiod', name: L('High Tang', '盛唐'), short: L('High', '盛唐'), start: 713, end: 765, parent: 'tang', lane: 0, band: 'tang', match: { zh: ['盛唐'] } },
  { id: 'tang-middle', kind: 'subperiod', name: L('Middle Tang', '中唐'), short: L('Middle', '中唐'), start: 766, end: 835, parent: 'tang', lane: 0, band: 'tang', match: { zh: ['中唐'] } },
  { id: 'tang-late', kind: 'subperiod', name: L('Late Tang', '晚唐'), short: L('Late', '晚唐'), start: 836, end: 907, parent: 'tang', lane: 0, band: 'tang', match: { zh: ['晚唐'] } },

  { id: 'five-dynasties', kind: 'era', name: L('Five Dynasties and Ten Kingdoms', '五代十国', '五代十國'), short: L('Five Dyn.', '五代', '五代'),
    start: 907, end: 979, lane: 0, band: 'five-dynasties', match: { en: [/five dynasties/i, /ten kingdoms/i, /wuyue/i, /southern tang/i], zh: ['五代', '十國', '十国', '吳越', '吴越', '南唐'] } },

  // ───────────────────────── Song and contemporaries ─────────────────────────
  { id: 'song', kind: 'dynasty', name: L('Song dynasty', '宋朝'), short: L('Song', '宋'),
    start: 960, end: 1279, lane: 0, band: 'song', match: { en: [/\bsong dynasty/i], zh: ['宋'] } },
  { id: 'northern-song', kind: 'subdynasty', name: L('Northern Song dynasty', '北宋'), short: L('N. Song', '北宋'),
    start: 960, end: 1127, parent: 'song', lane: 0, band: 'song', match: { en: [/northern song/i], zh: ['北宋'] } },
  { id: 'southern-song', kind: 'subdynasty', name: L('Southern Song dynasty', '南宋'), short: L('S. Song', '南宋'),
    start: 1127, end: 1279, parent: 'song', lane: 0, band: 'song', match: { en: [/southern song/i], zh: ['南宋'] } },
  { id: 'liao', kind: 'dynasty', name: L('Liao dynasty', '辽朝', '遼朝'), short: L('Liao', '辽', '遼'),
    start: 907, end: 1125, lane: 1, band: 'song', match: { en: [/\bliao dynasty/i, /\bliao\b/i, /khitan/i], zh: ['遼', '辽'] } },
  { id: 'western-xia', kind: 'dynasty', name: L('Western Xia', '西夏'), short: L('W. Xia', '西夏'),
    start: 1038, end: 1227, lane: 1, band: 'song', match: { en: [/western xia/i, /tangut/i], zh: ['西夏'] } },
  { id: 'jin-jurchen', kind: 'dynasty', name: L('Jin dynasty (1115–1234)', '金朝'), short: L('Jin', '金'),
    start: 1115, end: 1234, lane: 1, band: 'song', match: { en: [/\bjin dynasty/i, /jurchen/i], zh: ['金代', '金朝', '金'] } },

  // ───────────────────────── Yuan ─────────────────────────
  { id: 'yuan', kind: 'dynasty', name: L('Yuan dynasty', '元朝'), short: L('Yuan', '元'),
    start: 1271, end: 1368, lane: 0, band: 'yuan', match: { en: [/\byuan dynasty/i], zh: ['元'] } },

  // ───────────────────────── Ming ─────────────────────────
  { id: 'ming', kind: 'dynasty', name: L('Ming dynasty', '明朝'), short: L('Ming', '明'),
    start: 1368, end: 1644, lane: 0, band: 'ming', match: { en: [/\bming dynasty/i], zh: ['明'] } },
  { id: 'ming-early', kind: 'subperiod', name: L('Early Ming', '明代早期'), short: L('Early', '早期'), start: 1368, end: 1435, parent: 'ming', lane: 0, band: 'ming', match: { en: [/early ming/i], zh: ['明早期', '明代早期'] } },
  { id: 'ming-middle', kind: 'subperiod', name: L('Middle Ming', '明代中期'), short: L('Middle', '中期'), start: 1436, end: 1521, parent: 'ming', lane: 0, band: 'ming', match: { en: [/middle ming/i, /mid-ming/i], zh: ['明中期', '明代中期'] } },
  { id: 'ming-late', kind: 'subperiod', name: L('Late Ming', '明代晚期'), short: L('Late', '晚期'), start: 1522, end: 1644, parent: 'ming', lane: 0, band: 'ming', match: { en: [/late ming/i], zh: ['明晚期', '明代晚期'] } },

  // ───────────────────────── Qing ─────────────────────────
  { id: 'qing', kind: 'dynasty', name: L('Qing dynasty', '清朝'), short: L('Qing', '清'),
    start: 1644, end: 1911, lane: 0, band: 'qing', match: { en: [/\bqing dynasty/i], zh: ['清'] } },
  { id: 'qing-early', kind: 'subperiod', name: L('Early Qing', '清代早期'), short: L('Early', '早期'), start: 1644, end: 1722, parent: 'qing', lane: 0, band: 'qing', match: { en: [/early qing/i], zh: ['清早期', '清代早期'] } },
  { id: 'qing-high', kind: 'subperiod', name: L('High Qing', '清代中期'), short: L('High', '中期'), start: 1723, end: 1795, parent: 'qing', lane: 0, band: 'qing', match: { en: [/mid-qing/i, /middle qing/i], zh: ['清中期', '清代中期'] } },
  { id: 'qing-late', kind: 'subperiod', name: L('Late Qing', '清代晚期'), short: L('Late', '晚期'), start: 1796, end: 1911, parent: 'qing', lane: 0, band: 'qing', match: { en: [/late qing/i], zh: ['清晚期', '清代晚期'] } },

  // ───────────────────────── Modern ─────────────────────────
  { id: 'republic', kind: 'era', name: L('Republican period', '中华民国时期', '中華民國時期'), short: L('Republic', '民国', '民國'),
    start: 1912, end: 1949, lane: 0, band: 'republic', match: { en: [/republic(an)? period/i, /republic of china/i], zh: ['民國', '民国'] } },
  { id: 'contemporary', kind: 'era', name: L('Contemporary period', '当代', '當代'), short: L('Contemporary', '当代', '當代'),
    start: 1949, end: 2025, lane: 0, band: 'contemporary', match: { en: [/people's republic/i, /contemporary/i], zh: ['當代', '当代', '現代', '现代'] } },
];

// ── Reign periods (年号). Used for labels, finer timeline selection, and to parse reign marks. ──
type ReignDef = [id: string, en: string, hans: string, hant: string, start: number, end: number, parent: 'ming' | 'qing'];
const REIGN_DEFS: ReignDef[] = [
  ['hongwu', 'Hongwu', '洪武', '洪武', 1368, 1398, 'ming'],
  ['jianwen', 'Jianwen', '建文', '建文', 1399, 1402, 'ming'],
  ['yongle', 'Yongle', '永乐', '永樂', 1403, 1424, 'ming'],
  ['hongxi', 'Hongxi', '洪熙', '洪熙', 1425, 1425, 'ming'],
  ['xuande', 'Xuande', '宣德', '宣德', 1426, 1435, 'ming'],
  ['zhengtong', 'Zhengtong', '正统', '正統', 1436, 1449, 'ming'],
  ['jingtai', 'Jingtai', '景泰', '景泰', 1450, 1457, 'ming'],
  ['tianshun', 'Tianshun', '天顺', '天順', 1457, 1464, 'ming'],
  ['chenghua', 'Chenghua', '成化', '成化', 1465, 1487, 'ming'],
  ['hongzhi', 'Hongzhi', '弘治', '弘治', 1488, 1505, 'ming'],
  ['zhengde', 'Zhengde', '正德', '正德', 1506, 1521, 'ming'],
  ['jiajing', 'Jiajing', '嘉靖', '嘉靖', 1522, 1566, 'ming'],
  ['longqing', 'Longqing', '隆庆', '隆慶', 1567, 1572, 'ming'],
  ['wanli', 'Wanli', '万历', '萬曆', 1573, 1620, 'ming'],
  ['tianqi', 'Tianqi', '天启', '天啟', 1621, 1627, 'ming'],
  ['chongzhen', 'Chongzhen', '崇祯', '崇禎', 1628, 1644, 'ming'],
  ['shunzhi', 'Shunzhi', '顺治', '順治', 1644, 1661, 'qing'],
  ['kangxi', 'Kangxi', '康熙', '康熙', 1662, 1722, 'qing'],
  ['yongzheng', 'Yongzheng', '雍正', '雍正', 1723, 1735, 'qing'],
  ['qianlong', 'Qianlong', '乾隆', '乾隆', 1736, 1795, 'qing'],
  ['jiaqing', 'Jiaqing', '嘉庆', '嘉慶', 1796, 1820, 'qing'],
  ['daoguang', 'Daoguang', '道光', '道光', 1821, 1850, 'qing'],
  ['xianfeng', 'Xianfeng', '咸丰', '咸豐', 1851, 1861, 'qing'],
  ['tongzhi', 'Tongzhi', '同治', '同治', 1862, 1874, 'qing'],
  ['guangxu', 'Guangxu', '光绪', '光緒', 1875, 1908, 'qing'],
  ['xuantong', 'Xuantong', '宣统', '宣統', 1909, 1911, 'qing'],
];

function subperiodFor(parent: 'ming' | 'qing', start: number): string {
  const subs = PERIODS.filter((p) => p.parent === parent && p.kind === 'subperiod');
  return (subs.find((s) => start >= s.start && start <= s.end) ?? subs[0]).id;
}

export const REIGNS: Period[] = REIGN_DEFS.map(([id, en, hans, hant, start, end, parent]) => ({
  id, kind: 'reign' as const,
  name: L(`${en} reign`, `${hans}年间`, `${hant}年間`),
  short: L(en, hans, hant),
  start, end, parent: subperiodFor(parent, start), lane: 0, band: parent,
  match: { en: [new RegExp(`\\b${en}\\b`, 'i')], zh: hans === hant ? [hans] : [hans, hant] },
}));

export const ALL_PERIODS: Period[] = [...PERIODS, ...REIGNS];
export const PERIOD_BY_ID: Record<string, Period> = Object.fromEntries(ALL_PERIODS.map((p) => [p.id, p]));

/** Top-level bands shown on the first level of the timeline, in chronological order. */
export const BANDS: string[] = [
  'neolithic', 'erlitou', 'shang', 'western-zhou', 'eastern-zhou', 'qin', 'han', 'three-kingdoms', 'jin',
  'northern-southern', 'sui', 'tang', 'five-dynasties', 'song', 'yuan', 'ming', 'qing', 'republic', 'contemporary',
];

/** Band → the period that names it. */
export function bandPeriod(band: string): Period {
  return PERIOD_BY_ID[band] ?? PERIOD_BY_ID[band === 'erlitou' ? 'erlitou' : band];
}

/** Broader eras used to balance the daily challenge and as practice filters. */
export const ERA_GROUPS: { id: string; bands: string[]; name: Localized }[] = [
  { id: 'prehistory', bands: ['neolithic', 'erlitou'], name: L('Prehistory', '史前', '史前') },
  { id: 'bronze-age', bands: ['shang', 'western-zhou', 'eastern-zhou'], name: L('Shang and Zhou', '商周') },
  { id: 'early-imperial', bands: ['qin', 'han'], name: L('Qin and Han', '秦汉', '秦漢') },
  { id: 'division', bands: ['three-kingdoms', 'jin', 'northern-southern', 'sui'], name: L('Wei, Jin, Northern & Southern', '魏晋南北朝·隋', '魏晉南北朝·隋') },
  { id: 'tang', bands: ['tang', 'five-dynasties'], name: L('Tang and Five Dynasties', '唐·五代') },
  { id: 'song-yuan', bands: ['song', 'yuan'], name: L('Song, Liao, Jin and Yuan', '宋辽金元', '宋遼金元') },
  { id: 'ming', bands: ['ming'], name: L('Ming', '明') },
  { id: 'qing', bands: ['qing'], name: L('Qing', '清') },
  { id: 'modern', bands: ['republic', 'contemporary'], name: L('Modern and contemporary', '近现代', '近現代') },
];

export function eraGroupOf(band: string): string {
  return ERA_GROUPS.find((g) => g.bands.includes(band))?.id ?? 'qing';
}

/** Direct children of a period (sub-dynasties, sub-periods, reigns, cultures). */
export function childrenOf(id: string): Period[] {
  return ALL_PERIODS.filter((p) => p.parent === id).sort((a, b) => a.start - b.start || a.lane - b.lane);
}

/** Lane-1 (parallel) periods whose range falls within a band, e.g. Liao/Jin/Western Xia for Song. */
export function parallelOf(band: string): Period[] {
  return PERIODS.filter((p) => p.band === band && p.lane === 1 && !p.parent);
}

/** Last element of an array (Array.prototype.at needs Safari 15.4+, so we avoid it). */
export function last<T>(arr: T[]): T | undefined {
  return arr[arr.length - 1];
}

/** Chain from a period up to its band, e.g. kangxi → qing-early → qing. */
export function ancestry(id: string): Period[] {
  const out: Period[] = [];
  let p: Period | undefined = PERIOD_BY_ID[id];
  while (p) { out.push(p); p = p.parent ? PERIOD_BY_ID[p.parent] : undefined; }
  return out;
}

// ── Date formatting: dynasty first, numbers second, in each language's conventions ──

export function formatYear(y: number, lang: string): string {
  if (lang === 'en') return y < 0 ? `${-y} BCE` : `${y}`;
  return y < 0 ? `前${-y}` : `${y}`;
}

/** Short axis label: "3000 BCE", "1 CE", "1500" (en) · "前3000", "1500" (zh). */
export function axisYear(y: number, lang: string): string {
  if (lang === 'en') return y < 0 ? `${-y} BCE` : y <= 1000 ? `${y} CE` : `${y}`;
  return y < 0 ? `前${-y}` : `${y}`;
}

export function formatRange(start: number, end: number, lang: string, approx = false): string {
  if (lang === 'en') {
    const s = start < 0 && end < 0 ? `${-start}–${-end} BCE` : start < 0 ? `${-start} BCE–${end} CE` : start === end ? `${start} CE` : `${start}–${end} CE`;
    return approx ? `c. ${s}` : s;
  }
  const s = start === end ? `公元${formatYear(start, lang)}年` : start < 0 && end > 0
    ? `公元${formatYear(start, lang)}—${end}年`
    : `公元${formatYear(start, lang)}—${formatYear(end, lang)}年`;
  return approx ? `约${s}`.replace('约', lang === 'zh-Hant' ? '約' : '约') : s;
}

/** Piecewise-linear timeline scale: compresses prehistory so dynasties get readable widths. */
const SCALE_ANCHORS: [number, number][] = [
  [-6500, 0], [-1900, 0.1], [-1600, 0.13], [-1046, 0.2], [-770, 0.24], [-221, 0.3], [-206, 0.315],
  [220, 0.4], [280, 0.42], [420, 0.45], [589, 0.5], [618, 0.522], [907, 0.6], [960, 0.622],
  [1279, 0.71], [1368, 0.75], [1644, 0.84], [1911, 0.93], [1949, 0.96], [2025, 1],
];

export function yearToPos(y: number): number {
  const a = SCALE_ANCHORS;
  if (y <= a[0][0]) return 0;
  for (let i = 1; i < a.length; i++) {
    if (y <= a[i][0]) {
      const [y0, p0] = a[i - 1]; const [y1, p1] = a[i];
      return p0 + ((y - y0) / (y1 - y0)) * (p1 - p0);
    }
  }
  return 1;
}

export function posToYear(pos: number): number {
  const a = SCALE_ANCHORS;
  if (pos <= 0) return a[0][0];
  for (let i = 1; i < a.length; i++) {
    if (pos <= a[i][1]) {
      const [y0, p0] = a[i - 1]; const [y1, p1] = a[i];
      return Math.round(y0 + ((pos - p0) / (p1 - p0)) * (y1 - y0));
    }
  }
  return a[a.length - 1][0];
}
