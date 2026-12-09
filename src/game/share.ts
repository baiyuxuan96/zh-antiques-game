import { band } from '../../shared/scoring';
import type { Session } from './storage';
import { sessionMax, sessionTotal } from './storage';

const EMOJI = ['⬜', '🟥', '🟧', '🟨', '🟩'];

/** Two rows of squares — place, then time — revealing performance but no answers. */
export function shareText(s: Session, title: string, labels: { place: string; time: string }, url: string, fmt: (n: number) => string): string {
  const place = s.rounds.map((r) => (r.geoPoints === null ? '▫️' : EMOJI[band(r.geoPoints)])).join('');
  const time = s.rounds.map((r) => EMOJI[band(r.chronoPoints)]).join('');
  const lines = [title, `${fmt(sessionTotal(s))} / ${fmt(sessionMax(s))}`];
  if (!s.timeOnly) lines.push(`${place} ${labels.place}`);
  lines.push(`${time} ${labels.time}`, url);
  return lines.join('\n');
}

const COLORS = ['#e4dccb', '#b5452f', '#c97a3a', '#c9a24a', '#5d7f62'];

/** Draws a shareable PNG results card. */
export async function shareCard(s: Session, o: { title: string; subtitle: string; scoreLine: string; placeLabel: string; timeLabel: string; url: string }): Promise<Blob | null> {
  const W = 1080, H = 1080;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  if (!g) return null;
  g.fillStyle = '#f4eee2'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#b5452f'; g.lineWidth = 6; g.strokeRect(40, 40, W - 80, H - 80);
  g.strokeStyle = 'rgba(31,27,22,.25)'; g.lineWidth = 1.5; g.strokeRect(58, 58, W - 116, H - 116);

  g.fillStyle = '#b5452f'; g.fillRect(W - 220, 110, 110, 110);
  g.fillStyle = '#f4eee2'; g.font = '600 46px "Songti SC", "Noto Serif SC", "SimSun", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('鑒古', W - 165, 167, 96);

  g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = '#1f1b16';
  g.font = '600 64px "EB Garamond", "Songti SC", "Noto Serif SC", serif';
  g.fillText(o.title, 110, 180);
  g.font = '400 34px "EB Garamond", "Songti SC", "Noto Serif SC", serif'; g.fillStyle = '#4a4239';
  g.fillText(o.subtitle, 110, 235);
  g.font = '600 96px "EB Garamond", "Songti SC", serif'; g.fillStyle = '#1f1b16';
  g.fillText(o.scoreLine, 110, 380);

  const n = s.ids.length;
  const size = Math.min(72, (W - 220 - (n - 1) * 14) / n);
  const drawRow = (y: number, vals: (number | null)[], label: string) => {
    g.font = '400 30px "EB Garamond", "Songti SC", serif'; g.fillStyle = '#4a4239';
    g.fillText(label, 110, y - 18);
    vals.forEach((v, i) => {
      g.fillStyle = v === null ? '#ece3d1' : COLORS[band(v)];
      g.fillRect(110 + i * (size + 14), y, size, size);
    });
  };
  if (!s.timeOnly) drawRow(520, s.rounds.map((r) => r.geoPoints), o.placeLabel);
  drawRow(s.timeOnly ? 520 : 690, s.rounds.map((r) => r.chronoPoints), o.timeLabel);

  g.font = '400 28px "EB Garamond", serif'; g.fillStyle = '#8a7f70';
  g.fillText(o.url, 110, H - 110);
  return new Promise((res) => c.toBlob(res, 'image/png'));
}
