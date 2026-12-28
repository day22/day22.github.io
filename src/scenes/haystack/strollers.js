// Two people and their dog walking the wet sand, small against the rock. The
// picture holds their reflection too, below the line of their feet.

export const FEET_Y = -0.225;
const TALL = 0.058;
const BOX = { width: 0.44, height: 0.15, under: 0.066 }; // under: room for the reflection
const PACE = 0.0105;

export function createStrollers(width) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = Math.round((width * BOX.height) / BOX.width);
  const g = canvas.getContext('2d');
  const scale = width / BOX.width;
  const at = { x: -0.12, dir: 1 };
  let last = 0;

  const line = (points, thick, color) => {
    g.strokeStyle = color;
    g.lineWidth = thick;
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
  };
  const oval = (x, y, rx, ry, color, turn = 0) => {
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
    g.fill();
  };

  // Drawn with their height as 1, y up, walking toward +x.
  const person = (x, tall, beat, coat, scarf) => {
    g.save();
    g.translate(x, 0);
    g.scale(tall, tall);
    const swing = Math.sin(beat);
    line([[0, 0.46], [swing * 0.07 + 0.02, 0.25], [swing * 0.15, 0.02]], 0.085, '#1e1733');
    line([[0, 0.46], [-swing * 0.07 + 0.02, 0.25], [-swing * 0.15, 0.02]], 0.085, '#272041');
    g.fillStyle = coat;
    g.beginPath();
    g.moveTo(-0.13, 0.36);
    g.quadraticCurveTo(-0.13, 0.7, -0.08, 0.82);
    g.lineTo(0.08, 0.82);
    g.quadraticCurveTo(0.14, 0.62, 0.13, 0.36);
    g.fill();
    oval(0.012, 0.925, 0.072, 0.085, '#3a2740');
    line([[-0.07, 0.82], [0.07, 0.83]], 0.055, scarf);
    line([[-0.06, 0.82], [-0.2, 0.76 + Math.sin(beat * 0.7) * 0.03]], 0.04, scarf);
    // The sun is on their left
    g.save();
    g.scale(at.dir, 1);
    line([[-0.115, 0.42], [-0.075, 0.8]], 0.022, 'rgba(255, 178, 128, 0.75)');
    g.restore();
    g.restore();
  };
  const dog = (x, y, beat, dir) => {
    g.save();
    g.translate(x, y);
    g.scale(dir * 0.42, 0.42);
    const run = Math.sin(beat);
    [[-0.34, run], [-0.27, -run], [0.27, run], [0.34, -run]].forEach(([lx, k]) =>
      line([[lx, 0.42], [lx + k * 0.16, 0.02]], 0.085, '#241a33')
    );
    oval(0, 0.52, 0.42, 0.155, '#33233c');
    oval(0.46, 0.76, 0.15, 0.12, '#33233c');
    oval(0.61, 0.72, 0.1, 0.055, '#33233c');
    oval(0.38, 0.74, 0.05, 0.12, '#1e1530', 0.3);
    line([[0.3, 0.6], [0.42, 0.72]], 0.18, '#33233c');
    line([[-0.38, 0.58], [-0.62, 0.84 + Math.sin(beat * 2.3) * 0.08]], 0.065, '#33233c');
    g.restore();
  };

  const party = (time) => {
    const beat = time * 4.1;
    const roam = Math.sin(time * 0.23) * 1.5 + Math.sin(time * 0.61) * 0.45;
    const going = Math.cos(time * 0.23) * 0.345 + Math.cos(time * 0.61) * 0.27 + 0.18;
    const hop = Math.abs(Math.sin(time * 7)) * 0.05;
    // Holding hands
    line([[-0.2, 0.62], [0, 0.42], [0.2, 0.6]], 0.05, '#2a2142');
    person(-0.24, 1, beat, '#40305a', '#c8605c');
    person(0.24, 0.92, beat + 1.1, '#5a3a58', '#e6a870');
    dog(1.15 + roam, hop, time * 14, going > 0 ? 1 : -1);
  };

  return {
    canvas,
    at,
    box: ({ half }) => {
      at.edge = half + 0.25;
      return [at.x - BOX.width / 2, FEET_Y - BOX.under, BOX.width, BOX.height];
    },
    repaint(flock, time) {
      const dt = Math.min(0.1, time - last);
      last = time;
      at.x += at.dir * PACE * dt;
      if (at.x * at.dir > (at.edge || 1)) at.dir = -at.dir;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, canvas.width, canvas.height);
      g.lineCap = 'round';
      g.lineJoin = 'round';
      const foot = canvas.height - BOX.under * scale;
      const s = TALL * scale;
      g.setTransform(s * at.dir, 0, 0, s * 0.94, canvas.width / 2, foot);
      party(time);
      // Fade the reflection as it nears us.
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = 'destination-in';
      const fade = g.createLinearGradient(0, foot, 0, canvas.height);
      fade.addColorStop(0, 'rgba(0, 0, 0, 0.5)');
      fade.addColorStop(1, 'rgba(0, 0, 0, 0)');
      g.fillStyle = fade;
      g.fillRect(0, 0, canvas.width, canvas.height);
      g.globalCompositeOperation = 'source-over';
      g.setTransform(s * at.dir, 0, 0, -s, canvas.width / 2, foot);
      party(time);
    },
  };
}
