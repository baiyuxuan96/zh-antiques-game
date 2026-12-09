// Painters and calligraphers whose working life is documented as centred on one place.
// Used only when a museum gives no place of creation. The reveal screen states clearly that this is
// the artist's documented place of activity, not a recorded place of execution for the specific work.
// Artists who travelled widely or whose base is disputed (e.g. Shitao, Huang Gongwang) are deliberately omitted.

export interface ArtistBase {
  names: string[];      // pinyin / Wade–Giles / Chinese (Traditional + Simplified)
  place: string;        // gazetteer id
  radiusKm: number;
  activeFrom: number;   // used to sanity-check against the object's date
  activeTo: number;
}

export const ARTIST_BASES: ArtistBase[] = [
  // Suzhou (Wu school)
  { names: ['Shen Zhou', 'Shen Chou', '沈周'], place: 'city-suzhou', radiusKm: 60, activeFrom: 1450, activeTo: 1509 },
  { names: ['Wen Zhengming', 'Wen Cheng-ming', '文徵明', '文征明'], place: 'city-suzhou', radiusKm: 60, activeFrom: 1490, activeTo: 1559 },
  { names: ['Tang Yin', 'T\'ang Yin', '唐寅'], place: 'city-suzhou', radiusKm: 60, activeFrom: 1490, activeTo: 1523 },
  { names: ['Qiu Ying', 'Ch\'iu Ying', '仇英'], place: 'city-suzhou', radiusKm: 60, activeFrom: 1510, activeTo: 1552 },
  { names: ['Wen Jia', 'Wen Chia', '文嘉'], place: 'city-suzhou', radiusKm: 60, activeFrom: 1520, activeTo: 1583 },
  { names: ['Wen Boren', 'Wen Po-jen', '文伯仁'], place: 'city-suzhou', radiusKm: 60, activeFrom: 1520, activeTo: 1575 },
  { names: ['Lu Zhi', 'Lu Chih', '陸治', '陆治'], place: 'city-suzhou', radiusKm: 60, activeFrom: 1510, activeTo: 1576 },
  { names: ['Chen Chun', 'Ch\'en Shun', '陳淳', '陈淳'], place: 'city-suzhou', radiusKm: 60, activeFrom: 1500, activeTo: 1544 },
  { names: ['Qian Gu', 'Ch\'ien Ku', '錢穀', '钱穀'], place: 'city-suzhou', radiusKm: 60, activeFrom: 1530, activeTo: 1578 },
  { names: ['Zhu Yunming', 'Chu Yun-ming', '祝允明'], place: 'city-suzhou', radiusKm: 60, activeFrom: 1480, activeTo: 1527 },
  { names: ['Zhang Hong', 'Chang Hung', '張宏', '张宏'], place: 'city-suzhou', radiusKm: 60, activeFrom: 1600, activeTo: 1660 },
  // Songjiang / Huating
  { names: ['Dong Qichang', 'Tung Ch\'i-ch\'ang', '董其昌'], place: 'city-songjiang', radiusKm: 80, activeFrom: 1580, activeTo: 1636 },
  { names: ['Chen Jiru', 'Ch\'en Chi-ju', '陳繼儒', '陈继儒'], place: 'city-songjiang', radiusKm: 80, activeFrom: 1580, activeTo: 1639 },
  // Yangzhou
  { names: ['Jin Nong', 'Chin Nung', '金農', '金农'], place: 'city-yangzhou', radiusKm: 80, activeFrom: 1720, activeTo: 1763 },
  { names: ['Zheng Xie', 'Cheng Hsieh', 'Zheng Banqiao', '鄭燮', '郑燮', '鄭板橋', '郑板桥'], place: 'city-yangzhou', radiusKm: 80, activeFrom: 1720, activeTo: 1765 },
  { names: ['Huang Shen', 'Huang Shen', '黃慎', '黄慎'], place: 'city-yangzhou', radiusKm: 80, activeFrom: 1720, activeTo: 1770 },
  { names: ['Luo Pin', 'Lo P\'in', '羅聘', '罗聘'], place: 'city-yangzhou', radiusKm: 80, activeFrom: 1750, activeTo: 1799 },
  { names: ['Wang Shishen', 'Wang Shih-shen', '汪士慎'], place: 'city-yangzhou', radiusKm: 80, activeFrom: 1720, activeTo: 1759 },
  { names: ['Li Shan', 'Li Shan', '李鱓', '李鳝'], place: 'city-yangzhou', radiusKm: 80, activeFrom: 1710, activeTo: 1756 },
  // Nanjing
  { names: ['Gong Xian', 'Kung Hsien', '龔賢', '龚贤'], place: 'city-nanjing', radiusKm: 60, activeFrom: 1650, activeTo: 1689 },
  { names: ['Fan Qi', 'Fan Ch\'i', '樊圻'], place: 'city-nanjing', radiusKm: 60, activeFrom: 1640, activeTo: 1694 },
  // Shanghai school
  { names: ['Ren Bonian', 'Ren Yi', 'Jen Po-nien', '任伯年', '任頤', '任颐'], place: 'city-shanghai', radiusKm: 60, activeFrom: 1868, activeTo: 1895 },
  { names: ['Wu Changshuo', 'Wu Ch\'ang-shuo', 'Wu Junqing', '吳昌碩', '吴昌硕'], place: 'city-shanghai', radiusKm: 80, activeFrom: 1880, activeTo: 1927 },
  { names: ['Xugu', 'Hsu-ku', '虛谷', '虚谷'], place: 'city-shanghai', radiusKm: 80, activeFrom: 1860, activeTo: 1896 },
  { names: ['Wu Hufan', 'Wu Hu-fan', '吳湖帆', '吴湖帆'], place: 'city-shanghai', radiusKm: 60, activeFrom: 1915, activeTo: 1968 },
  // Southern Song academy, Hangzhou
  { names: ['Ma Yuan', 'Ma Yüan', '馬遠', '马远'], place: 'city-hangzhou', radiusKm: 50, activeFrom: 1180, activeTo: 1230 },
  { names: ['Xia Gui', 'Hsia Kuei', '夏圭', '夏珪'], place: 'city-hangzhou', radiusKm: 50, activeFrom: 1180, activeTo: 1230 },
  { names: ['Ma Lin', 'Ma Lin', '馬麟', '马麟'], place: 'city-hangzhou', radiusKm: 50, activeFrom: 1200, activeTo: 1260 },
  { names: ['Li Song', 'Li Sung', '李嵩'], place: 'city-hangzhou', radiusKm: 50, activeFrom: 1190, activeTo: 1230 },
  { names: ['Liang Kai', 'Liang K\'ai', '梁楷'], place: 'city-hangzhou', radiusKm: 50, activeFrom: 1200, activeTo: 1250 },
  { names: ['Liu Songnian', 'Liu Sung-nien', '劉松年', '刘松年'], place: 'city-hangzhou', radiusKm: 50, activeFrom: 1170, activeTo: 1230 },
  { names: ['Dai Jin', 'Tai Chin', '戴進', '戴进'], place: 'city-hangzhou', radiusKm: 80, activeFrom: 1420, activeTo: 1462 },
  // Northern Song court, Kaifeng
  { names: ['Emperor Huizong', 'Huizong', 'Zhao Ji', 'Hui-tsung', '宋徽宗', '趙佶', '赵佶'], place: 'city-kaifeng', radiusKm: 40, activeFrom: 1100, activeTo: 1126 },
  { names: ['Guo Xi', 'Kuo Hsi', '郭熙'], place: 'city-kaifeng', radiusKm: 60, activeFrom: 1060, activeTo: 1090 },
  { names: ['Cui Bai', 'Ts\'ui Po', '崔白'], place: 'city-kaifeng', radiusKm: 60, activeFrom: 1050, activeTo: 1080 },
  // Ming court, Beijing
  { names: ['Lü Ji', 'Lu Ji', 'Lü Chi', '呂紀', '吕纪'], place: 'city-beijing', radiusKm: 50, activeFrom: 1477, activeTo: 1505 },
  { names: ['Lin Liang', 'Lin Liang', '林良'], place: 'city-beijing', radiusKm: 50, activeFrom: 1450, activeTo: 1500 },
  // Qing court, Beijing
  { names: ['Giuseppe Castiglione', 'Lang Shining', 'Lang Shih-ning', '郎世寧', '郎世宁'], place: 'city-beijing', radiusKm: 40, activeFrom: 1715, activeTo: 1766 },
  { names: ['Jiao Bingzhen', 'Chiao Ping-chen', '焦秉貞', '焦秉贞'], place: 'city-beijing', radiusKm: 40, activeFrom: 1680, activeTo: 1726 },
  { names: ['Leng Mei', 'Leng Mei', '冷枚'], place: 'city-beijing', radiusKm: 40, activeFrom: 1700, activeTo: 1742 },
  { names: ['Ding Guanpeng', 'Ting Kuan-p\'eng', '丁觀鵬', '丁观鹏'], place: 'city-beijing', radiusKm: 40, activeFrom: 1726, activeTo: 1771 },
  { names: ['Zhang Zongcang', 'Chang Tsung-ts\'ang', '張宗蒼', '张宗苍'], place: 'city-beijing', radiusKm: 40, activeFrom: 1751, activeTo: 1756 },
  { names: ['Xu Yang', 'Hsü Yang', '徐揚', '徐扬'], place: 'city-beijing', radiusKm: 40, activeFrom: 1751, activeTo: 1776 },
  { names: ['Jin Tingbiao', 'Chin T\'ing-piao', '金廷標', '金廷标'], place: 'city-beijing', radiusKm: 40, activeFrom: 1757, activeTo: 1767 },
  { names: ['Qianlong Emperor', 'Qianlong emperor', 'Emperor Qianlong', '清高宗', '乾隆皇帝'], place: 'city-beijing', radiusKm: 60, activeFrom: 1736, activeTo: 1799 },
  // Anhui school
  { names: ['Hongren', 'Hung-jen', '弘仁', '漸江', '渐江'], place: 'city-huizhou', radiusKm: 60, activeFrom: 1640, activeTo: 1664 },
  // Lingnan school / modern
  { names: ['Gao Jianfu', 'Kao Chien-fu', '高劍父', '高剑父'], place: 'city-guangzhou', radiusKm: 60, activeFrom: 1905, activeTo: 1951 },
  { names: ['Gao Qifeng', 'Kao Ch\'i-feng', '高奇峰'], place: 'city-guangzhou', radiusKm: 60, activeFrom: 1905, activeTo: 1933 },
  { names: ['Qi Baishi', 'Ch\'i Pai-shih', '齊白石', '齐白石'], place: 'city-beijing', radiusKm: 40, activeFrom: 1917, activeTo: 1957 },
];

function norm(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/** Find an artist base whose name appears in `text` (artist field or NPM title). */
export function matchArtist(text: string | undefined): ArtistBase | null {
  if (!text) return null;
  const t = norm(text);
  for (const a of ARTIST_BASES) {
    for (const n of a.names) {
      if (/[一-鿿]/.test(n)) { if (text.includes(n)) return a; }
      else if (new RegExp(`(^|[^a-z])${norm(n).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z]|$)`).test(t)) return a;
    }
  }
  return null;
}
