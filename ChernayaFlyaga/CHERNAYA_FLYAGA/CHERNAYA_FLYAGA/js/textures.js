import * as THREE from 'three';
export const TEX = {};
export function seeded(seed = 1337) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function surface(kind) {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const x = c.getContext('2d');
  const r = seeded(kind.length * 4231);
  const colors = {
    stone: '#60645c',
    dirt: '#343e36',
    wood: '#594638',
    plaster: '#9b9a82',
    roof: '#394345',
    paper: '#c5b68f',
  };
  x.fillStyle = colors[kind];
  x.fillRect(0, 0, 512, 512);
  if (kind === 'stone') {
    x.fillStyle = '#282f2d';
    x.fillRect(0, 0, 512, 512);
    for (let row = 0; row < 8; row++)
      for (let col = -1; col < 5; col++) {
        const xx = col * 128 + (row % 2) * 64,
          yy = row * 64;
        const shade = 59 + r() * 31;
        x.fillStyle = `rgb(${shade},${shade + 6},${shade + 2})`;
        x.beginPath();
        x.roundRect(xx + 3, yy + 3, 122, 58, 5 + r() * 7);
        x.fill();
        x.strokeStyle = '#a5a79744';
        x.lineWidth = 2;
        x.beginPath();
        x.moveTo(xx + 10, yy + 5);
        x.lineTo(xx + 115, yy + 5);
        x.stroke();
      }
  }
  if (kind === 'wood') {
    for (let i = 0; i < 8; i++) {
      x.fillStyle = `hsl(28,18%,${24 + r() * 12}%)`;
      x.fillRect(i * 64 + 2, 0, 60, 512);
      for (let j = 0; j < 24; j++) {
        x.strokeStyle = `rgba(15,12,9,${0.1 + r() * 0.3})`;
        x.lineWidth = 0.5 + r() * 2;
        const b = i * 64 + r() * 62;
        x.beginPath();
        x.moveTo(b, 0);
        x.bezierCurveTo(b + r() * 18 - 9, 170, b + r() * 18 - 9, 350, b, 512);
        x.stroke();
      }
    }
  }
  if (kind === 'roof') {
    for (let y = 0; y < 512; y += 32)
      for (let xx = -32; xx < 512; xx += 64) {
        x.fillStyle = `hsl(170,7%,${20 + r() * 13}%)`;
        x.fillRect(xx + ((y / 32) % 2) * 32 + 1, y + 1, 62, 30);
        x.fillStyle = '#a8a68a33';
        x.fillRect(xx + ((y / 32) % 2) * 32 + 1, y + 1, 62, 2);
      }
  }
  if (kind === 'dirt') {
    for (let i = 0; i < 4500; i++) {
      x.fillStyle = `rgba(${r() > 0.6 ? '115,124,101' : '16,24,21'},${r() * 0.5})`;
      x.beginPath();
      x.ellipse(r() * 512, r() * 512, r() * 6 + 1, r() * 3 + 1, r() * 3, 0, 7);
      x.fill();
    }
  }
  const im = x.getImageData(0, 0, 512, 512);
  for (let i = 0; i < im.data.length; i += 4) {
    const n = (r() - 0.5) * 16;
    for (let k = 0; k < 3; k++) im.data[i + k] += n;
  }
  x.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.userData.shared = true;
  return t;
}
export function initTextures() {
  TEX.ground_dirt = surface('dirt');
  TEX.wall_stone = surface('stone');
  TEX.wood = surface('wood');
  TEX.plaster = surface('plaster');
  TEX.roof = surface('roof');
  TEX.paper = surface('paper');
}
export function tiledTexture(key, u, v) {
  if (!TEX[key]) return null;
  const t = TEX[key].clone();
  t.repeat.set(u, v);
  t.needsUpdate = true;
  return t;
}
