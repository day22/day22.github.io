import { canvasFor } from '../shared/paint';
import { seeded } from '../shared/random';
import { crest, HILL } from './school';

// The livelier part of the crowd: people who shift about, film the birds on
// their phones, and throw up their arms when the hawk misses.

export const FANS = { left: HILL.left, bottom: -0.24, width: HILL.width, height: 0.24 };
const EVERY = 3; // repaint on one flock step in three

export function createFans(width) {
  const { canvas, g, scale, X, Y } = canvasFor(FANS, width);
  const random = seeded(404);
  const tones = ['#203547', '#2a3446', '#33324a', '#1c2f3f', '#3b3a50'];
  const people = Array.from({ length: 34 }, (_, i) => {
    const k = random();
    const x = FANS.left + 0.04 + ((i + random() * 0.8) / 34) * (FANS.width - 0.08);
    return {
      x,
      y: crest(x) - 0.006 - k * 0.11,
      h: (0.019 + k * 0.025) * (random() < 0.25 ? 0.7 : 1.05),
      tone: tones[Math.floor(random() * tones.length)],
      phone: random() < 0.4,
      own: random(),
      side: random() < 0.5 ? -1 : 1,
    };
  }).sort((a, b) => b.y - a.y);
  let turn = 0;

  const draw = ({ x, y, h, tone, phone, own, side }, time, cheer) => {
    const joy = Math.max(0, Math.min(1, cheer * 1.6 - own * 0.5));
    const s = h * scale;
    const hop = Math.abs(Math.sin(time * (6 + own * 3) + own * 20)) * 0.16 * joy;
    const sway = Math.sin(time * (0.5 + own * 0.5) + own * 30) * 0.035;
    g.setTransform(s, 0, 0, -s, X(x), Y(y) - hop * s);
    g.fillStyle = tone;
    g.strokeStyle = tone;
    g.beginPath();
    g.moveTo(-0.12, 0);
    g.lineTo(-0.16 + sway * 0.6, 0.73);
    g.quadraticCurveTo(sway, 0.88, 0.16 + sway * 0.6, 0.73);
    g.lineTo(0.12, 0);
    g.fill();
    g.beginPath();
    g.ellipse(sway * 1.3, 0.97, 0.11, 0.12, 0, 0, Math.PI * 2);
    g.fill();
    const arm = (from, tx, ty) => {
      g.lineWidth = 0.075;
      g.beginPath();
      g.moveTo(from + sway * 0.6, 0.72);
      g.lineTo(tx + sway, ty);
      g.stroke();
    };
    const wave = Math.sin(time * 11 + own * 9) * 0.09 * joy;
    const point = phone ? 1 : Math.max(0, Math.sin(time * 0.4 + own * 25)) ** 4;
    const up = Math.max(joy, point);
    arm(side * 0.13, side * (0.2 + 0.1 * up) + wave, 0.36 + 0.84 * up);
    arm(-side * 0.13, -side * (0.2 + 0.1 * joy) - wave, 0.36 + 0.84 * joy);
    if (phone) {
      const px = side * 0.3 + wave + sway;
      const shine = g.createRadialGradient(px, 1.24, 0, px, 1.24, 0.5);
      shine.addColorStop(0, 'rgba(170, 215, 255, 0.4)');
      shine.addColorStop(1, 'rgba(150, 200, 255, 0)');
      g.fillStyle = shine;
      g.fillRect(px - 0.5, 0.74, 1, 1);
      g.fillStyle = '#d5ecff';
      g.fillRect(px - 0.09, 1.19, 0.18, 0.11);
    }
    g.fillStyle = 'rgba(255, 186, 130, 0.26)';
    g.beginPath();
    g.arc(-0.045 + sway * 1.3, 1.0, 0.065, 0, Math.PI * 2);
    g.fill();
  };

  return {
    canvas,
    repaint(flock, time) {
      turn = (turn + 1) % EVERY;
      if (turn) return false;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, canvas.width, canvas.height);
      g.lineCap = 'round';
      people.forEach((p) => draw(p, time, flock.hawk.cheer));
      return true;
    },
  };
}
