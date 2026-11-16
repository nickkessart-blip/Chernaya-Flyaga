const cache = {};

function drawNote(ctx) {
  ctx.fillStyle = '#d8c8a0';
  ctx.beginPath();
  ctx.moveTo(12, 6);
  ctx.lineTo(48, 6);
  ctx.lineTo(54, 12);
  ctx.lineTo(54, 58);
  ctx.lineTo(12, 58);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a89878';
  ctx.beginPath();
  ctx.moveTo(48, 6);
  ctx.lineTo(54, 12);
  ctx.lineTo(48, 12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#3a2415';
  ctx.lineWidth = 1.5;
  const lines = [24, 30, 36, 42, 48];
  for (let i = 0; i < lines.length; i++) {
    const w = 34 - (i % 2) * 6;
    ctx.beginPath();
    ctx.moveTo(18, lines[i]);
    ctx.lineTo(18 + w, lines[i]);
    ctx.stroke();
  }
}

function drawMatchbox(ctx) {
  ctx.fillStyle = '#7a4422';
  ctx.fillRect(8, 22, 48, 22);
  ctx.fillStyle = '#5a3016';
  ctx.fillRect(8, 22, 48, 4);
  ctx.fillStyle = '#e8c878';
  ctx.fillRect(14, 28, 22, 12);
  ctx.fillStyle = '#2a0a05';
  ctx.fillRect(46, 24, 8, 18);
}

function drawKey(ctx) {
  ctx.strokeStyle = '#d4a868';
  ctx.fillStyle = '#d4a868';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(32, 20, 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(32, 30);
  ctx.lineTo(32, 54);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(32, 44);
  ctx.lineTo(44, 44);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(32, 50);
  ctx.lineTo(42, 50);
  ctx.stroke();
}

function drawBottle(ctx) {
  ctx.fillStyle = '#3a2010';
  ctx.fillRect(28, 6, 8, 14);
  ctx.fillStyle = '#5a3016';
  ctx.beginPath();
  ctx.moveTo(26, 20);
  ctx.lineTo(38, 20);
  ctx.lineTo(44, 32);
  ctx.lineTo(44, 56);
  ctx.lineTo(20, 56);
  ctx.lineTo(20, 32);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(200, 160, 120, 0.4)';
  ctx.fillRect(24, 24, 4, 26);
  ctx.fillStyle = '#8a5020';
  ctx.fillRect(22, 44, 20, 10);
}

function drawTobacco(ctx) {
  ctx.fillStyle = '#7a5a3a';
  ctx.beginPath();
  ctx.arc(32, 42, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3a2a1a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(20, 28);
  ctx.lineTo(44, 28);
  ctx.stroke();
  ctx.fillStyle = '#5a3a1a';
  ctx.beginPath();
  ctx.arc(32, 24, 8, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#4a2a0a';
  ctx.beginPath();
  ctx.arc(32, 24, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawGeneric(ctx) {
  ctx.fillStyle = '#3a3630';
  ctx.fillRect(8, 8, 48, 48);
  ctx.strokeStyle = '#6a5a45';
  ctx.lineWidth = 2;
  ctx.strokeRect(8, 8, 48, 48);
  ctx.fillStyle = '#8a7a5a';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', 32, 34);
}

export function getIcon(type) {
  if (cache[type]) return cache[type];
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (type === 'note') drawNote(ctx);
  else if (type === 'matchbox') drawMatchbox(ctx);
  else if (type === 'key') drawKey(ctx);
  else if (type === 'bottle') drawBottle(ctx);
  else if (type === 'tobacco') drawTobacco(ctx);
  else drawGeneric(ctx);
  cache[type] = c.toDataURL();
  return cache[type];
}
