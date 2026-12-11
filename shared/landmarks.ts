// Cities drawn on the map as orientation landmarks (they are not answers).
// Tier 1 is always visible; tier 2 appears once the player zooms in.
// Kiln towns (Jingdezhen, Longquan, Dehua, Yixing …) are deliberately NOT shown: they would give away
// the answer for most ceramics.

import type { Localized } from './types';

export interface Landmark { id: string; name: Localized; lat: number; lon: number; tier: 1 | 2; capital?: boolean }

const L = (en: string, hans: string, hant: string = hans): Localized => ({ en, 'zh-Hans': hans, 'zh-Hant': hant });

export const LANDMARKS: Landmark[] = [
  // tier 1 — major modern cities and the great historical capitals
  { id: 'beijing', name: L('Beijing', '北京'), lat: 39.90, lon: 116.40, tier: 1, capital: true },
  { id: 'shanghai', name: L('Shanghai', '上海'), lat: 31.23, lon: 121.47, tier: 1 },
  { id: 'xian', name: L('Xi’an', '西安'), lat: 34.27, lon: 108.94, tier: 1, capital: true },
  { id: 'luoyang', name: L('Luoyang', '洛阳', '洛陽'), lat: 34.62, lon: 112.45, tier: 1, capital: true },
  { id: 'kaifeng', name: L('Kaifeng', '开封', '開封'), lat: 34.80, lon: 114.31, tier: 1, capital: true },
  { id: 'nanjing', name: L('Nanjing', '南京'), lat: 32.06, lon: 118.79, tier: 1, capital: true },
  { id: 'hangzhou', name: L('Hangzhou', '杭州'), lat: 30.27, lon: 120.15, tier: 1, capital: true },
  { id: 'guangzhou', name: L('Guangzhou', '广州', '廣州'), lat: 23.13, lon: 113.26, tier: 1 },
  { id: 'chengdu', name: L('Chengdu', '成都'), lat: 30.66, lon: 104.06, tier: 1 },
  { id: 'chongqing', name: L('Chongqing', '重庆', '重慶'), lat: 29.56, lon: 106.55, tier: 1 },
  { id: 'wuhan', name: L('Wuhan', '武汉', '武漢'), lat: 30.59, lon: 114.30, tier: 1 },
  { id: 'lanzhou', name: L('Lanzhou', '兰州', '蘭州'), lat: 36.06, lon: 103.83, tier: 1 },
  { id: 'dunhuang', name: L('Dunhuang', '敦煌'), lat: 40.14, lon: 94.66, tier: 1 },
  { id: 'lhasa', name: L('Lhasa', '拉萨', '拉薩'), lat: 29.65, lon: 91.13, tier: 1 },
  { id: 'urumqi', name: L('Ürümqi', '乌鲁木齐', '烏魯木齊'), lat: 43.83, lon: 87.62, tier: 1 },
  { id: 'harbin', name: L('Harbin', '哈尔滨', '哈爾濱'), lat: 45.80, lon: 126.53, tier: 1 },
  { id: 'shenyang', name: L('Shenyang', '沈阳', '瀋陽'), lat: 41.80, lon: 123.43, tier: 1 },
  { id: 'kunming', name: L('Kunming', '昆明'), lat: 25.04, lon: 102.71, tier: 1 },
  { id: 'taipei', name: L('Taipei', '台北', '臺北'), lat: 25.03, lon: 121.56, tier: 1 },
  { id: 'hongkong', name: L('Hong Kong', '香港'), lat: 22.32, lon: 114.17, tier: 1 },
  // tier 2 — shown when zoomed in
  { id: 'tianjin', name: L('Tianjin', '天津'), lat: 39.13, lon: 117.20, tier: 2 },
  { id: 'suzhou', name: L('Suzhou', '苏州', '蘇州'), lat: 31.30, lon: 120.58, tier: 2 },
  { id: 'yangzhou', name: L('Yangzhou', '扬州', '揚州'), lat: 32.39, lon: 119.42, tier: 2 },
  { id: 'ningbo', name: L('Ningbo', '宁波', '寧波'), lat: 29.87, lon: 121.55, tier: 2 },
  { id: 'changsha', name: L('Changsha', '长沙', '長沙'), lat: 28.20, lon: 112.97, tier: 2 },
  { id: 'nanchang', name: L('Nanchang', '南昌'), lat: 28.68, lon: 115.86, tier: 2 },
  { id: 'hefei', name: L('Hefei', '合肥'), lat: 31.82, lon: 117.23, tier: 2 },
  { id: 'fuzhou', name: L('Fuzhou', '福州'), lat: 26.07, lon: 119.30, tier: 2 },
  { id: 'quanzhou', name: L('Quanzhou', '泉州'), lat: 24.91, lon: 118.59, tier: 2 },
  { id: 'xiamen', name: L('Xiamen', '厦门', '廈門'), lat: 24.48, lon: 118.09, tier: 2 },
  { id: 'jinan', name: L('Jinan', '济南', '濟南'), lat: 36.65, lon: 117.12, tier: 2 },
  { id: 'qufu', name: L('Qufu', '曲阜'), lat: 35.60, lon: 116.99, tier: 2 },
  { id: 'zhengzhou', name: L('Zhengzhou', '郑州', '鄭州'), lat: 34.75, lon: 113.62, tier: 2 },
  { id: 'anyang', name: L('Anyang', '安阳', '安陽'), lat: 36.10, lon: 114.39, tier: 2 },
  { id: 'taiyuan', name: L('Taiyuan', '太原'), lat: 37.87, lon: 112.55, tier: 2 },
  { id: 'datong', name: L('Datong', '大同'), lat: 40.08, lon: 113.30, tier: 2 },
  { id: 'hohhot', name: L('Hohhot', '呼和浩特'), lat: 40.84, lon: 111.75, tier: 2 },
  { id: 'yinchuan', name: L('Yinchuan', '银川', '銀川'), lat: 38.49, lon: 106.23, tier: 2 },
  { id: 'xining', name: L('Xining', '西宁', '西寧'), lat: 36.62, lon: 101.78, tier: 2 },
  { id: 'kashgar', name: L('Kashgar', '喀什'), lat: 39.47, lon: 75.99, tier: 2 },
  { id: 'changchun', name: L('Changchun', '长春', '長春'), lat: 43.82, lon: 125.32, tier: 2 },
  { id: 'guiyang', name: L('Guiyang', '贵阳', '貴陽'), lat: 26.65, lon: 106.63, tier: 2 },
  { id: 'nanning', name: L('Nanning', '南宁', '南寧'), lat: 22.82, lon: 108.37, tier: 2 },
  { id: 'haikou', name: L('Haikou', '海口'), lat: 20.04, lon: 110.32, tier: 2 },
];
