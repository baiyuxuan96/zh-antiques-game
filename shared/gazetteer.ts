// Gazetteer of places used to turn museum text into map attributions.
//
// Rules (spec §6, §15):
//  * Coordinates are representative points. Every place carries an uncertainty radius; for provinces
//    and regions the point is NOT a claimed place of manufacture — scoring uses the radius as tolerance.
//  * Kiln/ware names are matched in titles, media and classifications ("Jingdezhen ware", "汝窯").
//  * City/province names are matched ONLY in fields that state a place of origin/manufacture — never in
//    titles (a painting titled "View of Suzhou" was not necessarily painted there) and never in
//    excavation / find-spot fields.

import type { GeoPrecision, Localized } from './types';

export type PlaceKind = 'site' | 'kiln' | 'city' | 'province' | 'region' | 'culture-area';

export interface Place {
  id: string;
  kind: PlaceKind;
  name: Localized;
  lat: number;
  lon: number;
  radiusKm: number;
  precision: GeoPrecision;
  macro: MacroRegion;            // for filtering + daily variety
  en?: RegExp[];
  zh?: string[];
  note?: Localized;
}

export type MacroRegion = 'north' | 'northeast' | 'northwest' | 'central' | 'east' | 'south' | 'southwest';

const L = (en: string, hans: string, hant: string = hans): Localized => ({ en, 'zh-Hans': hans, 'zh-Hant': hant });

export const MACRO_REGIONS: { id: MacroRegion; name: Localized }[] = [
  { id: 'north', name: L('North China', '华北', '華北') },
  { id: 'northeast', name: L('Northeast', '东北', '東北') },
  { id: 'northwest', name: L('Northwest', '西北') },
  { id: 'central', name: L('Central China', '华中', '華中') },
  { id: 'east', name: L('East China', '华东', '華東') },
  { id: 'south', name: L('South China', '华南', '華南') },
  { id: 'southwest', name: L('Southwest', '西南') },
];

// ── Provinces / historical regions (precision 2) ──
type ProvDef = [id: string, en: string, hans: string, hant: string, lat: number, lon: number, r: number, macro: MacroRegion, alt: string[]];
const PROVINCES: ProvDef[] = [
  ['beijing', 'Beijing', '北京', '北京', 39.9, 116.4, 60, 'north', ['peking', 'peiping', 'beiping', 'dadu', 'khanbaliq']],
  ['tianjin', 'Tianjin', '天津', '天津', 39.13, 117.2, 60, 'north', ['tientsin']],
  ['hebei', 'Hebei', '河北', '河北', 38.4, 115.3, 230, 'north', ['hopei', 'hopeh', 'chihli', 'zhili']],
  ['shanxi', 'Shanxi', '山西', '山西', 37.6, 112.3, 230, 'north', ['shansi']],
  ['neimenggu', 'Inner Mongolia', '内蒙古', '內蒙古', 41.6, 113.0, 450, 'north', ['inner mongolia', 'nei menggu', 'suiyuan', 'chahar', 'jehol', 'rehe']],
  ['liaoning', 'Liaoning', '辽宁', '遼寧', 41.3, 122.6, 220, 'northeast', ['fengtian', 'mukden']],
  ['jilin', 'Jilin', '吉林', '吉林', 43.7, 126.2, 250, 'northeast', ['kirin']],
  ['heilongjiang', 'Heilongjiang', '黑龙江', '黑龍江', 47.0, 128.0, 400, 'northeast', ['heilungkiang']],
  ['shanghai', 'Shanghai', '上海', '上海', 31.2, 121.47, 50, 'east', []],
  ['jiangsu', 'Jiangsu', '江苏', '江蘇', 32.8, 119.6, 220, 'east', ['kiangsu']],
  ['zhejiang', 'Zhejiang', '浙江', '浙江', 29.3, 120.2, 200, 'east', ['chekiang']],
  ['anhui', 'Anhui', '安徽', '安徽', 31.8, 117.2, 230, 'east', ['anhwei']],
  ['fujian', 'Fujian', '福建', '福建', 26.1, 118.2, 230, 'east', ['fukien']],
  ['jiangxi', 'Jiangxi', '江西', '江西', 27.6, 115.7, 240, 'east', ['kiangsi']],
  ['shandong', 'Shandong', '山东', '山東', 36.3, 118.2, 250, 'east', ['shantung']],
  ['henan', 'Henan', '河南', '河南', 33.9, 113.5, 260, 'central', ['honan']],
  ['hubei', 'Hubei', '湖北', '湖北', 30.9, 112.3, 270, 'central', ['hupei', 'hupeh']],
  ['hunan', 'Hunan', '湖南', '湖南', 27.6, 111.7, 250, 'central', []],
  ['guangdong', 'Guangdong', '广东', '廣東', 23.4, 113.4, 270, 'south', ['kwangtung']],
  ['guangxi', 'Guangxi', '广西', '廣西', 23.8, 108.8, 270, 'south', ['kwangsi']],
  ['hainan', 'Hainan', '海南', '海南', 19.2, 109.7, 130, 'south', []],
  ['chongqing', 'Chongqing', '重庆', '重慶', 29.9, 107.2, 170, 'southwest', ['chungking']],
  ['sichuan', 'Sichuan', '四川', '四川', 30.5, 104.0, 300, 'southwest', ['szechwan', 'szechuan', 'ssu-ch\'uan']],
  ['guizhou', 'Guizhou', '贵州', '貴州', 26.8, 106.8, 220, 'southwest', ['kweichow']],
  ['yunnan', 'Yunnan', '云南', '雲南', 24.9, 101.6, 330, 'southwest', []],
  ['shaanxi', 'Shaanxi', '陕西', '陝西', 35.2, 108.9, 270, 'northwest', ['shensi']],
  ['gansu', 'Gansu', '甘肃', '甘肅', 36.5, 103.5, 380, 'northwest', ['kansu']],
  ['ningxia', 'Ningxia', '宁夏', '寧夏', 37.3, 106.2, 170, 'northwest', []],
  ['qinghai', 'Qinghai', '青海', '青海', 35.7, 97.0, 480, 'northwest', ['tsinghai', 'kokonor']],
  ['xinjiang', 'Xinjiang', '新疆', '新疆', 41.5, 85.0, 850, 'northwest', ['sinkiang', 'turfan', 'turpan', 'khotan', 'kucha']],
  ['taiwan', 'Taiwan', '台湾', '臺灣', 23.7, 121.0, 150, 'east', ['formosa']],
  ['hongkong', 'Hong Kong', '香港', '香港', 22.38, 114.13, 30, 'south', []],
];

// ── Cities & archaeological sites (precision 1) ──
type CityDef = [id: string, en: string, hans: string, hant: string, lat: number, lon: number, r: number, macro: MacroRegion, en_re: RegExp[], zh: string[]];
const CITIES: CityDef[] = [
  ['city-beijing', 'Beijing', '北京', '北京', 39.91, 116.40, 25, 'north', [/\bbeijing\b/i, /\bpeking\b/i], ['北京']],
  ['city-suzhou', 'Suzhou', '苏州', '蘇州', 31.30, 120.58, 25, 'east', [/\bsuzhou\b/i, /\bsoochow\b/i, /\bsuchou\b/i], ['蘇州', '苏州']],
  ['city-hangzhou', 'Hangzhou', '杭州', '杭州', 30.27, 120.15, 25, 'east', [/\bhangzhou\b/i, /\bhangchow\b/i, /\blin'?an\b/i], ['杭州', '臨安', '临安']],
  ['city-yangzhou', 'Yangzhou', '扬州', '揚州', 32.39, 119.42, 25, 'east', [/\byangzhou\b/i, /\byangchow\b/i], ['揚州', '扬州']],
  ['city-nanjing', 'Nanjing', '南京', '南京', 32.06, 118.79, 25, 'east', [/\bnanjing\b/i, /\bnanking\b/i, /\bjinling\b/i], ['南京', '金陵']],
  ['city-songjiang', 'Songjiang (Huating)', '松江（华亭）', '松江（華亭）', 31.03, 121.23, 25, 'east', [/\bsongjiang\b/i, /\bhuating\b/i], ['松江', '華亭', '华亭']],
  ['city-shanghai', 'Shanghai', '上海', '上海', 31.23, 121.47, 25, 'east', [/\bshanghai\b/i], ['上海']],
  ['city-guangzhou', 'Guangzhou (Canton)', '广州', '廣州', 23.13, 113.26, 25, 'south', [/\bguangzhou\b/i, /\bcanton\b/i], ['廣州', '广州']],
  ['city-kaifeng', 'Kaifeng', '开封', '開封', 34.80, 114.31, 25, 'central', [/\bkaifeng\b/i, /\bbianliang\b/i], ['開封', '开封', '汴京']],
  ['city-luoyang', 'Luoyang', '洛阳', '洛陽', 34.62, 112.45, 25, 'central', [/\bluoyang\b/i, /\blo-yang\b/i], ['洛陽', '洛阳']],
  ['city-xian', 'Xi’an (Chang’an)', '西安（长安）', '西安（長安）', 34.27, 108.94, 25, 'northwest', [/\bxi'?an\b/i, /\bchang'?an\b/i, /\bsian\b/i], ['西安', '長安', '长安']],
  ['city-anyang', 'Anyang', '安阳', '安陽', 36.10, 114.39, 20, 'central', [/\banyang\b/i], ['安陽', '安阳', '殷墟']],
  ['city-chengdu', 'Chengdu', '成都', '成都', 30.66, 104.06, 25, 'southwest', [/\bchengdu\b/i], ['成都']],
  ['city-datong', 'Datong', '大同', '大同', 40.08, 113.30, 25, 'north', [/\bdatong\b/i, /\byungang\b/i], ['大同', '雲岡', '云冈']],
  ['city-dunhuang', 'Dunhuang', '敦煌', '敦煌', 40.14, 94.66, 30, 'northwest', [/\bdunhuang\b/i, /\btun-?huang\b/i], ['敦煌']],
  ['city-fuzhou', 'Fuzhou', '福州', '福州', 26.07, 119.30, 25, 'east', [/\bfuzhou\b/i, /\bfoochow\b/i], ['福州']],
  ['city-quanzhou', 'Quanzhou', '泉州', '泉州', 24.91, 118.59, 25, 'east', [/\bquanzhou\b/i], ['泉州']],
  ['city-huizhou', 'Huizhou (She county)', '徽州（歙县）', '徽州（歙縣）', 29.87, 118.43, 30, 'east', [/\bhuizhou\b/i, /\bshexian\b/i, /\bshe county\b/i], ['徽州', '歙縣', '歙县']],
  ['city-houma', 'Houma', '侯马', '侯馬', 35.62, 111.36, 25, 'north', [/\bhouma\b/i], ['侯馬', '侯马']],
  ['city-baoji', 'Baoji (Zhouyuan)', '宝鸡（周原）', '寶雞（周原）', 34.36, 107.24, 40, 'northwest', [/\bbaoji\b/i, /\bzhouyuan\b/i, /\bfufeng\b/i, /\bqishan\b/i], ['寶雞', '宝鸡', '周原', '扶風', '扶风']],
  ['city-changsha', 'Changsha', '长沙', '長沙', 28.20, 112.97, 25, 'central', [/\bchangsha\b(?! ware)/i], ['長沙', '长沙']],
  ['city-jingzhou', 'Jiangling (Jingzhou)', '江陵（荆州）', '江陵（荊州）', 30.33, 112.19, 30, 'central', [/\bjiangling\b/i, /\bjingzhou\b/i], ['江陵', '荊州', '荆州']],
  ['city-xuzhou', 'Xuzhou', '徐州', '徐州', 34.26, 117.19, 25, 'east', [/\bxuzhou\b/i], ['徐州']],
  ['city-linzi', 'Linzi', '临淄', '臨淄', 36.85, 118.33, 25, 'east', [/\blinzi\b/i], ['臨淄', '临淄']],
  ['city-jinan', 'Jinan', '济南', '濟南', 36.65, 117.12, 25, 'east', [/\bjinan\b/i], ['濟南', '济南']],
  ['city-qingzhou', 'Qingzhou', '青州', '青州', 36.69, 118.48, 25, 'east', [/\bqingzhou\b/i], ['青州']],
  ['city-longmen', 'Longmen', '龙门', '龍門', 34.55, 112.47, 15, 'central', [/\blongmen\b/i], ['龍門', '龙门']],
  ['city-tianlongshan', 'Tianlongshan (Taiyuan)', '天龙山（太原）', '天龍山（太原）', 37.71, 112.39, 25, 'north', [/\btianlongshan\b/i, /\btaiyuan\b/i], ['天龍山', '天龙山', '太原']],
  ['city-xiangtangshan', 'Xiangtangshan (Handan)', '响堂山（邯郸）', '響堂山（邯鄲）', 36.53, 114.15, 25, 'north', [/\bxiangtangshan\b/i, /\bhandan\b/i], ['響堂山', '响堂山', '邯鄲', '邯郸']],
  ['city-hunyuan', 'Hunyuan (Liyu)', '浑源（李峪）', '渾源（李峪）', 39.70, 113.70, 25, 'north', [/\bhunyuan\b/i, /\bliyu\b/i], ['渾源', '浑源', '李峪']],
  ['city-xinzheng', 'Xinzheng', '新郑', '新鄭', 34.40, 113.74, 20, 'central', [/\bxinzheng\b/i], ['新鄭', '新郑']],
  ['city-shouxian', 'Shouxian', '寿县', '壽縣', 32.58, 116.79, 20, 'east', [/\bshouxian\b/i, /\bshou county\b/i], ['壽縣', '寿县']],
  ['city-jincun', 'Jincun (Luoyang)', '金村（洛阳）', '金村（洛陽）', 34.75, 112.55, 15, 'central', [/\bjincun\b/i], ['金村']],
  ['city-shimao', 'Shimao (Shenmu)', '石峁（神木）', '石峁（神木）', 38.58, 110.29, 30, 'northwest', [/\bshimao\b/i, /\bshenmu\b/i], ['石峁', '神木']],
  ['city-xinzheng-alt', 'Xinzheng', '新郑', '新鄭', 34.40, 113.74, 20, 'central', [/\bxingzheng\b/i], []],
  ['city-quyang', 'Quyang', '曲阳', '曲陽', 38.62, 114.70, 20, 'north', [/\bquyang\b/i], ['曲陽', '曲阳']],
  ['city-jingdezhen', 'Jingdezhen', '景德镇', '景德鎮', 29.29, 117.21, 20, 'east', [], []],
];

// ── Kilns & ware types (precision 1–3 depending on how localised the production was) ──
type KilnDef = [id: string, en: string, hans: string, hant: string, lat: number, lon: number, r: number, prec: GeoPrecision, macro: MacroRegion, en_re: RegExp[], zh: string[]];
const KILNS: KilnDef[] = [
  ['kiln-jingdezhen', 'Jingdezhen kilns', '景德镇窑', '景德鎮窯', 29.29, 117.21, 25, 1, 'east', [/jingdezhen/i, /jingde zhen/i, /ching-?te-?chen/i, /\bhutian\b/i, /\bshufu\b/i, /\bkraak\b/i], ['景德鎮', '景德镇', '樞府', '枢府', '湖田']],
  ['kiln-longquan', 'Longquan kilns', '龙泉窑', '龍泉窯', 28.07, 119.14, 40, 1, 'east', [/longquan/i, /lung-?ch'?uan/i], ['龍泉', '龙泉']],
  ['kiln-ru', 'Ru kilns (Qingliangsi, Baofeng)', '汝窑（宝丰清凉寺）', '汝窯（寶豐清涼寺）', 33.87, 113.05, 30, 1, 'central', [/\bru ware\b/i, /\bru kiln/i, /\bju ware\b/i], ['汝窯', '汝窑']],
  ['kiln-jun', 'Jun kilns (Yuzhou area)', '钧窑（禹州一带）', '鈞窯（禹州一帶）', 34.16, 113.47, 120, 2, 'central', [/\bjun ware\b/i, /\bjun-?type\b/i, /\bchün ware\b/i, /\bjun kiln/i, /\bjunyao\b/i], ['鈞窯', '钧窑', '鈞瓷', '钧瓷']],
  ['kiln-ding', 'Ding kilns (Quyang)', '定窑（曲阳）', '定窯（曲陽）', 38.62, 114.70, 30, 1, 'north', [/\bding ware\b/i, /\bding kiln/i, /\bting ware\b/i, /\bdingyao\b/i], ['定窯', '定窑']],
  ['kiln-cizhou', 'Cizhou-type kilns (north China plain)', '磁州窑系（华北平原）', '磁州窯系（華北平原）', 36.4, 114.3, 220, 2, 'north', [/cizhou/i, /tz'?u-?chou/i], ['磁州']],
  ['kiln-yaozhou', 'Yaozhou kilns (Tongchuan)', '耀州窑（铜川）', '耀州窯（銅川）', 35.05, 109.07, 30, 1, 'northwest', [/yaozhou/i, /yao-?chou/i], ['耀州']],
  ['kiln-jian', 'Jian kilns (Jianyang)', '建窑（建阳）', '建窯（建陽）', 27.47, 118.23, 30, 1, 'east', [/\bjian ware\b/i, /\bjian kiln/i, /\bchien ware\b/i, /\bjianyao\b/i], ['建窯', '建窑', '建盞', '建盏']],
  ['kiln-jizhou', 'Jizhou kilns (Ji’an)', '吉州窑（吉安）', '吉州窯（吉安）', 27.07, 114.93, 30, 1, 'east', [/\bjizhou\b/i, /\bchi-?chou\b/i], ['吉州']],
  ['kiln-yue', 'Yue kilns (Shaoxing–Ningbo)', '越窑（绍兴—宁波）', '越窯（紹興—寧波）', 30.0, 121.0, 90, 2, 'east', [/\byue ware\b/i,/\byüeh ware\b/i, /\byue kiln/i, /\bshanglinhu\b/i], ['越窯', '越窑', '秘色']],
  ['kiln-changsha', 'Changsha kilns (Tongguan)', '长沙窑（铜官）', '長沙窯（銅官）', 28.33, 112.82, 30, 1, 'central', [/changsha ware/i, /changsha kiln/i, /tongguan/i], ['長沙窯', '长沙窑', '銅官', '铜官']],
  ['kiln-dehua', 'Dehua kilns', '德化窑', '德化窯', 25.49, 118.24, 25, 1, 'east', [/\bdehua\b/i, /\bte-?hua\b/i, /blanc de chine/i], ['德化']],
  ['kiln-yixing', 'Yixing', '宜兴', '宜興', 31.36, 119.82, 25, 1, 'east', [/\byixing\b/i, /\bi-?hsing\b/i], ['宜興', '宜兴']],
  ['kiln-xing', 'Xing kilns (Neiqiu)', '邢窑（内丘）', '邢窯（內丘）', 37.29, 114.51, 30, 1, 'north', [/\bxing ware\b/i, /\bxing kiln/i, /\bhsing ware\b/i], ['邢窯', '邢窑']],
  ['kiln-gongxian', 'Gongxian kilns (Gongyi)', '巩县窑（巩义）', '鞏縣窯（鞏義）', 34.75, 112.98, 30, 1, 'central', [/gongxian/i, /\bgongyi\b/i, /kung-?hsien/i], ['鞏縣', '巩县', '鞏義', '巩义']],
  ['kiln-guan-hangzhou', 'Southern Song Guan kilns (Hangzhou)', '南宋官窑（杭州）', '南宋官窯（杭州）', 30.22, 120.12, 60, 2, 'east', [/\bguan ware\b/i, /\bkuan ware\b/i], ['官窯', '官窑']],
  ['kiln-ge', 'Ge ware (production site disputed, Zhejiang)', '哥窑（窑址有争议，浙江）', '哥窯（窯址有爭議，浙江）', 29.3, 120.0, 220, 3, 'east', [/\bge ware\b/i, /\bko ware\b/i], ['哥窯', '哥窑']],
  ['kiln-qingbai', 'Qingbai wares (mainly Jingdezhen region)', '青白瓷（主要为景德镇一带）', '青白瓷（主要為景德鎮一帶）', 29.29, 117.21, 150, 2, 'east', [/qingbai/i, /ch'?ing-?pai/i, /yingqing/i, /ying-?ch'?ing/i], ['青白瓷', '青白釉', '影青']],
  ['kiln-zhangzhou', 'Zhangzhou kilns (Pinghe), "Swatow" ware', '漳州窑（平和）', '漳州窯（平和）', 24.37, 117.31, 40, 1, 'east', [/zhangzhou/i, /\bswatow\b/i], ['漳州', '平和窯', '平和窑']],
  ['kiln-shiwan', 'Shiwan kilns (Foshan)', '石湾窑（佛山）', '石灣窯（佛山）', 23.03, 113.06, 20, 1, 'south', [/\bshiwan\b/i], ['石灣', '石湾']],
  ['kiln-tongchuan-huangbao', 'Huangbao kilns', '黄堡窑', '黃堡窯', 35.05, 109.07, 25, 1, 'northwest', [/huangbao/i], ['黃堡', '黄堡']],
  ['kiln-henan', 'Henan kilns', '河南诸窑', '河南諸窯', 34.3, 113.3, 180, 2, 'central', [/\bhenan ware\b/i, /\bhenan-?type\b/i], []],
];

// ── Archaeological culture areas (precision 4) — approximate core distributions ──
type CultureDef = [id: string, en: string, hans: string, hant: string, lat: number, lon: number, r: number, macro: MacroRegion];
const CULTURE_AREAS: CultureDef[] = [
  ['culture-yangshao', 'Yangshao culture core area (middle Yellow River)', '仰韶文化核心区（黄河中游）', '仰韶文化核心區（黃河中游）', 34.7, 110.3, 420, 'central'],
  ['culture-majiayao', 'Majiayao culture area (upper Yellow River, Gansu–Qinghai)', '马家窑文化分布区（甘青地区）', '馬家窯文化分布區（甘青地區）', 36.0, 103.4, 320, 'northwest'],
  ['culture-hongshan', 'Hongshan culture area (western Liaoning, SE Inner Mongolia)', '红山文化分布区（辽西、内蒙古东南）', '紅山文化分布區（遼西、內蒙古東南）', 41.9, 120.0, 260, 'northeast'],
  ['culture-dawenkou', 'Dawenkou culture area (Shandong, northern Jiangsu)', '大汶口文化分布区（山东、苏北）', '大汶口文化分布區（山東、蘇北）', 35.4, 117.6, 260, 'east'],
  ['culture-liangzhu', 'Liangzhu culture area (Lake Tai basin)', '良渚文化分布区（太湖流域）', '良渚文化分布區（太湖流域）', 30.8, 120.3, 160, 'east'],
  ['culture-longshan', 'Longshan culture area (Shandong)', '龙山文化分布区（山东）', '龍山文化分布區（山東）', 36.1, 118.0, 280, 'east'],
  ['culture-shijiahe', 'Shijiahe culture area (Jianghan plain, Hubei)', '石家河文化分布区（江汉平原）', '石家河文化分布區（江漢平原）', 30.7, 113.0, 160, 'central'],
  ['culture-qijia', 'Qijia culture area (Gansu–Qinghai)', '齐家文化分布区（甘青地区）', '齊家文化分布區（甘青地區）', 35.8, 103.8, 300, 'northwest'],
  ['site-erlitou', 'Erlitou (Yanshi, Henan)', '二里头（河南偃师）', '二里頭（河南偃師）', 34.69, 112.69, 120, 'central'],
  ['site-sanxingdui', 'Sanxingdui (Guanghan, Sichuan)', '三星堆（四川广汉）', '三星堆（四川廣漢）', 30.99, 104.20, 80, 'southwest'],
  ['culture-dian', 'Dian culture area (Lake Dian, Yunnan)', '滇文化分布区（滇池地区）', '滇文化分布區（滇池地區）', 24.8, 102.7, 140, 'southwest'],
];

// ── Broad regions (precision 3) ──
type RegionDef = [id: string, en: string, hans: string, hant: string, lat: number, lon: number, r: number, macro: MacroRegion, en_re: RegExp[], zh: string[]];
const REGIONS: RegionDef[] = [
  ['region-north', 'Northern China', '中国北方', '中國北方', 37.0, 113.5, 550, 'north', [/\bnorth(ern)? china\b/i], ['華北', '华北', '北方']],
  ['region-south', 'Southern China', '中国南方', '中國南方', 26.5, 114.5, 650, 'south', [/\bsouth(ern)? china\b/i], ['華南', '华南', '南方']],
  ['region-central-plains', 'Central Plains', '中原', '中原', 34.6, 113.2, 280, 'central', [/\bcentral plains?\b/i], ['中原']],
  ['region-jiangnan', 'Jiangnan (lower Yangzi delta)', '江南（长江下游三角洲）', '江南（長江下游三角洲）', 30.9, 120.2, 200, 'east', [/\bjiangnan\b/i, /\byangzi delta\b/i, /\byangtze delta\b/i], ['江南']],
  ['region-southeast', 'Southeastern China', '中国东南', '中國東南', 27.0, 118.5, 400, 'east', [/\bsouth-?east(ern)? china\b/i], ['東南', '东南']],
  ['region-northwest', 'Northwestern China', '中国西北', '中國西北', 37.0, 103.0, 650, 'northwest', [/\bnorth-?west(ern)? china\b/i], ['西北']],
  ['region-northeast', 'Northeastern China (Manchuria)', '中国东北', '中國東北', 43.5, 125.0, 600, 'northeast', [/\bmanchuria\b/i, /\bnorth-?east(ern)? china\b/i], ['東北', '东北']],
  ['region-southwest', 'Southwestern China', '中国西南', '中國西南', 27.5, 104.0, 600, 'southwest', [/\bsouth-?west(ern)? china\b/i], ['西南']],
  ['region-sichuan-basin', 'Sichuan basin', '四川盆地', '四川盆地', 30.3, 105.0, 250, 'southwest', [/\bsichuan basin\b/i], ['四川盆地']],
  ['region-yellow-river', 'Yellow River valley', '黄河流域', '黃河流域', 35.0, 112.0, 500, 'central', [/\byellow river\b/i], ['黃河流域', '黄河流域']],
  ['region-yangzi', 'Yangzi River valley', '长江流域', '長江流域', 30.5, 114.0, 550, 'central', [/\byangzi river\b/i, /\byangtze river\b/i], ['長江流域', '长江流域']],
  ['region-lake-tai', 'Lake Tai region', '太湖地区', '太湖地區', 31.0, 120.3, 140, 'east', [/\blake tai\b/i, /\btaihu\b/i], ['太湖']],
  ['region-ordos', 'Ordos and the northern frontier zone', '鄂尔多斯及北方长城地带', '鄂爾多斯及北方長城地帶', 39.8, 110.0, 380, 'north', [/\bordos\b/i], ['鄂爾多斯', '鄂尔多斯']],
];

export const PLACES: Place[] = [
  ...PROVINCES.map(([id, en, hans, hant, lat, lon, r, macro, alt]): Place => ({
    id, kind: 'province', name: L(en, hans, hant), lat, lon, radiusKm: r, precision: 2, macro,
    en: [new RegExp(`\\b${en.replace(/ /g, '\\s')}\\b`, 'i'), ...alt.map((a) => new RegExp(`\\b${a.replace(/'/g, "'?")}\\b`, 'i'))],
    zh: [hans, hant, ...(id === 'neimenggu' ? ['內蒙', '内蒙'] : [])],
  })),
  ...CITIES.map(([id, en, hans, hant, lat, lon, r, macro, en_re, zh]): Place => ({ id, kind: 'city', name: L(en, hans, hant), lat, lon, radiusKm: r, precision: 1, macro, en: en_re, zh })),
  ...KILNS.map(([id, en, hans, hant, lat, lon, r, prec, macro, en_re, zh]): Place => ({ id, kind: 'kiln', name: L(en, hans, hant), lat, lon, radiusKm: r, precision: prec, macro, en: en_re, zh })),
  ...CULTURE_AREAS.map(([id, en, hans, hant, lat, lon, r, macro]): Place => ({ id, kind: 'culture-area', name: L(en, hans, hant), lat, lon, radiusKm: r, precision: 4, macro })),
  ...REGIONS.map(([id, en, hans, hant, lat, lon, r, macro, en_re, zh]): Place => ({ id, kind: 'region', name: L(en, hans, hant), lat, lon, radiusKm: r, precision: 3, macro, en: en_re, zh })),
];

export const PLACE_BY_ID: Record<string, Place> = Object.fromEntries(PLACES.map((p) => [p.id, p]));

export const KILN_IDS = new Set(KILNS.map((k) => k[0]));

/** Words that indicate an imitation / "-type" usage, which must NOT be read as a production site. */
const IMITATION_EN = /(imitat|in the style of|style of|copy of|after\s)/i;
const IMITATION_ZH = ['仿', '摹', '擬', '拟'];

function zhHit(text: string, needle: string): boolean {
  let i = text.indexOf(needle);
  while (i !== -1) {
    const prev = text.slice(Math.max(0, i - 2), i);
    if (!IMITATION_ZH.some((m) => prev.includes(m))) return true;
    i = text.indexOf(needle, i + 1);
  }
  return false;
}

function enHit(text: string, re: RegExp): boolean {
  const m = re.exec(text);
  if (!m) return false;
  const before = text.slice(Math.max(0, m.index - 25), m.index);
  return !IMITATION_EN.test(before);
}

export interface PlaceMatch { place: Place; text: string }

/** Find places of the given kinds mentioned in `text`. Most specific (lowest precision, smallest radius) first. */
export function matchPlaces(text: string, kinds: PlaceKind[]): PlaceMatch[] {
  if (!text) return [];
  text = text.replace(/[’‘`]/g, "'");
  const out: PlaceMatch[] = [];
  for (const place of PLACES) {
    if (!kinds.includes(place.kind)) continue;
    const hitEn = place.en?.find((re) => enHit(text, re));
    const hitZh = place.zh?.find((z) => z && zhHit(text, z));
    if (hitEn || hitZh) out.push({ place, text });
  }
  return out.sort((a, b) => a.place.precision - b.place.precision || a.place.radiusKm - b.place.radiusKm);
}

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

/** Nearest province (for labelling a player's pin in the reveal). */
export function nearestProvince(lat: number, lon: number): Place {
  let best = PLACES[0]; let bestD = Infinity;
  for (const p of PLACES) {
    if (p.kind !== 'province') continue;
    const d = haversineKm(lat, lon, p.lat, p.lon) / Math.max(p.radiusKm, 1);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}
