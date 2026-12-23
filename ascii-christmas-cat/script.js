/* ============================================================
   MERRY CHRISTMAS · ASCII CAT 🐱🎄
   Hai lớp canvas: #scene (ký tự ASCII, trong suốt) + #glow (bloom)
   Timeline 5 giai đoạn · Tọa độ buffer (SW,SH) ↔ màn hình (W,H) chuẩn xác
   ============================================================ */

const RAMP = " .'`^\",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$";
const EDGE = "/|-\\";

const view = document.getElementById("scene");
const vctx = view.getContext("2d");
const glow = document.getElementById("glow");
const gctx = glow.getContext("2d");

const off  = document.createElement("canvas"), octx = off.getContext("2d", { willReadFrequently: true });
const edge = document.createElement("canvas"), ectx = edge.getContext("2d", { willReadFrequently: true });

let W = 0, H = 0, cols = 0, rows = 0, cw = 0, ch = 0;
let SW = 0, SH = 0, U = 0, AX = 1, DW = 0, SC = 1;
const SS = 2;
const DH = 170; // chiều cao không gian thiết kế (theo đơn vị U)

let elapsed = 0, paused = false, last = performance.now();
let borderPts = [];

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lum = (r, g, b) => (0.299 * r + 0.587 * g + 0.114 * b) / 255;

/* Hệ tọa độ thiết kế → buffer (SW, SH):
   U  = đơn vị theo trục Y của buffer
   AX = hệ số hiệu chỉnh tỉ lệ (vì ô ký tự cao hơn rộng) để hình tròn
        trong không gian thiết kế hiện ra tròn tròn trên màn hình thật. */
const X = v => v * U * AX;
const Y = v => v * U;
/* Map buffer → màn hình (bắt buộc cho #glow) */
const toX = x => (x / SW) * W;
const toY = y => (y / SH) * H;

/* Các hình nguyên thủy trong không gian thiết kế (tự động đúng tỉ lệ) */
const ell  = (c, x, y, rx, ry) => c.ellipse(X(x), Y(y), X(rx), Y(ry), 0, 0, 6.283);
const dot  = (c, x, y, r) => { c.beginPath(); ell(c, x, y, r, r); c.fill(); };

function roundRectBuf(ctx, x, y, w, h, r){
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function star(ctx, x, y, R, r, color){
  ctx.save(); ctx.fillStyle = color; ctx.beginPath();
  for(let i = 0; i < 10; i++){
    const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r : R;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath(); ctx.fill(); ctx.restore();
}

/* Đường viền chữ nhật bo góc (bằng điểm rời rạc để chạy vệt sáng có đuôi) */
function buildBorder(){
  const m = 6, r = 12, x = m, y = m, w = DW - 2 * m, h = DH - 2 * m;
  const pts = [];
  const add = (px, py) => pts.push({ x: px, y: py });
  const step = 1.1;
  for(let px = x + r; px <= x + w - r; px += step) add(px, y);
  for(let a = -Math.PI / 2; a <= 0; a += 0.07) add(x + w - r + Math.cos(a) * r, y + r + Math.sin(a) * r);
  for(let py = y + r; py <= y + h - r; py += step) add(x + w, py);
  for(let a = 0; a <= Math.PI / 2; a += 0.07) add(x + w - r + Math.cos(a) * r, y + h - r + Math.sin(a) * r);
  for(let px = x + w - r; px >= x + r; px -= step) add(px, y + h);
  for(let a = Math.PI / 2; a <= Math.PI; a += 0.07) add(x + r + Math.cos(a) * r, y + h - r + Math.sin(a) * r);
  for(let py = y + h - r; py >= y + r; py -= step) add(x, py);
  for(let a = Math.PI; a <= 3 * Math.PI / 2; a += 0.07) add(x + r + Math.cos(a) * r, y + r + Math.sin(a) * r);
  return pts;
}

function resize(){
  W = window.innerWidth; H = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  for(const c of [view, glow]){ c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
  vctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  gctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  ch = Math.max(6, Math.min(9, Math.round(Math.min(W, H) / 100)));
  cw = Math.max(4, Math.round(ch * 0.62));
  while((W / cw) * (H / ch) > 15000){ ch += 1; cw = Math.max(4, Math.round(ch * 0.62)); }
  cols = Math.ceil(W / cw); rows = Math.ceil(H / ch);
  SW = cols * SS; SH = rows * SS;
  off.width = edge.width = SW;
  off.height = edge.height = SH;

  U = SH / DH;
  AX = ch / cw;
  DW = SW / (U * AX); // ≈ 170 * W / H (đúng tỉ lệ màn hình)
  // Thu nhỏ nhân vật & cây thông trên màn hình dọc để không bị cắt
  SC = clamp(DW / 150, 0.56, 1);
  borderPts = buildBorder();
  renderFrame(elapsed);
}
window.addEventListener("resize", resize);

/* ---------- Giai đoạn 1: vệt sáng vàng chạy quanh viền ---------- */
function borderHead(t){
  const N = borderPts.length;
  // 1 vòng trọn trong 2.5s, sau đó chạy nhẹ tiếp đến hết vòng lặp
  const speed = t < 2.5 ? N / 2.5 : N / 6.5;
  return (t < 2.5 ? t * speed : N + (t - 2.5) * speed) % N;
}
function drawBorder(ctx, t, p){
  if(p <= 0.001 || !borderPts.length) return;
  const N = borderPts.length;
  ctx.save(); ctx.lineJoin = "round"; ctx.lineCap = "round";

  // Viền nền mờ
  ctx.globalAlpha = p * 0.20;
  ctx.strokeStyle = "#ffb300";
  ctx.lineWidth = Math.max(1, 0.9 * U);
  ctx.beginPath();
  for(let i = 0; i < N; i++){
    const pt = borderPts[i];
    i ? ctx.lineTo(X(pt.x), Y(pt.y)) : ctx.moveTo(X(pt.x), Y(pt.y));
  }
  ctx.closePath(); ctx.stroke();

  // Vệt sáng có đuôi mờ (gold #ffe082 → #ffb300)
  const head = borderHead(t);
  const trail = Math.round(N * 0.14);
  const intensity = t < 2.5 ? 1 : 0.55;
  for(let k = trail; k >= 0; k--){
    const i0 = ((Math.floor(head) - k) % N + N) % N;
    const a = borderPts[i0], b = borderPts[(i0 + 1) % N];
    const f = 1 - k / trail;
    ctx.globalAlpha = p * (0.14 + 0.86 * f * f) * intensity;
    ctx.strokeStyle = f > 0.65 ? "#ffe082" : (f > 0.3 ? "#ffca45" : "#ffb300");
    ctx.lineWidth = Math.max(1, (0.9 + 2.3 * f) * U);
    ctx.beginPath();
    ctx.moveTo(X(a.x), Y(a.y)); ctx.lineTo(X(b.x), Y(b.y));
    ctx.stroke();
  }
  ctx.restore();
}

/* ---------- Giai đoạn 2: phố đêm, cửa sổ sáng, tuyết ---------- */
function drawStars(ctx, t, p){
  if(p <= 0.001) return;
  ctx.save(); ctx.globalAlpha = p;
  for(let i = 0; i < 18; i++){
    const sx = 10 + ((i * 41.7) % (DW - 20));
    const sy = 10 + ((i * 23.3) % 62);
    const tw = 0.4 + 0.6 * Math.sin(t * 2.4 + i * 1.9);
    ctx.fillStyle = `rgba(255,250,220,${0.28 + 0.6 * tw})`;
    dot(ctx, sx, sy, 0.55 + (i % 3) * 0.22);
  }
  ctx.restore();
}
function drawTown(ctx, t, p){
  if(p <= 0.001) return;
  ctx.save(); ctx.globalAlpha = p;
  const base = DH - 6; // đường chân trời sát viền dưới
  let i = 0;
  for(let x = 8; x < DW - 14; ){
    const s = i * 17.13;
    const rnd = k => (((Math.sin(s * k) * 43758.5453) % 1) + 1) % 1;
    const w = 15 + rnd(1) * 10;
    const h = 17 + rnd(2.3) * 16;
    const roof = 7 + rnd(3.1) * 5;
    const top = base - h;

    // Thân nhà (bóng tối xanh đen)
    ctx.fillStyle = "#1b2c49";
    ctx.fillRect(X(x), Y(top), X(w), Y(h));
    // Mái nhọn + tuyết mỏng phủ mái
    ctx.beginPath();
    ctx.moveTo(X(x - 1.4), Y(top));
    ctx.lineTo(X(x + w / 2), Y(top - roof));
    ctx.lineTo(X(x + w + 1.4), Y(top));
    ctx.closePath();
    ctx.fillStyle = "#243b5e"; ctx.fill();
    ctx.strokeStyle = "rgba(232,244,255,.72)";
    ctx.lineWidth = Math.max(1, 0.9 * U);
    ctx.stroke();

    // Vài ô cửa sổ sáng đèn vàng ấm áp
    for(let r = 0; r < 2; r++) for(let c = 0; c < 2; c++){
      if(((i * 7 + r * 3 + c * 5) % 5) === 0) continue;
      const tw = 0.72 + 0.28 * Math.sin(t * 2.0 + i * 1.3 + r * 2.1 + c);
      const wx = x + w * (0.20 + c * 0.38), wy = top + h * (0.24 + r * 0.34);
      ctx.fillStyle = `rgba(255,210,120,${0.62 + 0.38 * tw})`;
      ctx.fillRect(X(wx), Y(wy), X(2.6), Y(3.2));
    }
    x += w + 1.6; i++;
  }
  ctx.restore();
}

/* Vị trí neo chung cho mèo & cây thông (dùng cho cả #scene lẫn #glow) */
function sceneAnchors(){
  const gap = 16 * SC;
  const total = (48 + 60) * SC + gap;
  const left = (DW - total) / 2;
  const cx = left + 24 * SC;
  const tx = left + 48 * SC + gap + 30 * SC;
  return { cx, cy: 92, tx, ty: 48 };
}

/* ---------- Giai đoạn 2: cây thông 3 tầng bên phải mèo ---------- */
function drawTree(ctx, t, p, tx, ty){
  if(p <= 0.001) return;
  const grow = smooth(0, 1, p);
  ctx.save();
  ctx.translate(X(tx), Y(ty));
  ctx.scale(SC, SC);
  ctx.translate(-X(tx), -Y(ty));
  ctx.globalAlpha = grow;
  const th = 78, tw = 30;

  // Thân cây
  ctx.fillStyle = "#5b3b26";
  ctx.fillRect(X(tx - 2.4), Y(ty + th * 0.78), X(4.8), Y(13 * grow));

  // 3 tầng xanh đậm + tuyết phủ nhẹ
  for(let k = 0; k < 3; k++){
    const top = ty + k * th * 0.26, bot = top + th * 0.44, half = tw * (0.38 + k * 0.30);
    const gr = ctx.createLinearGradient(X(tx - half), Y(top), X(tx + half), Y(bot));
    gr.addColorStop(0, "#1e6b3f"); gr.addColorStop(0.5, "#2e8c53"); gr.addColorStop(1, "#12482a");
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.moveTo(X(tx), Y(top)); ctx.lineTo(X(tx - half), Y(bot)); ctx.lineTo(X(tx + half), Y(bot));
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(235,248,255,.78)";
    ctx.lineWidth = Math.max(1, 1.0 * U);
    ctx.beginPath();
    ctx.moveTo(X(tx - half * 0.82), Y(bot - 1.8));
    ctx.quadraticCurveTo(X(tx), Y(bot + 1.4), X(tx + half * 0.82), Y(bot - 1.8));
    ctx.stroke();
  }

  // Dây đèn nhiều màu nhấp nháy
  const decor = ["#ff4d6d", "#ffd24a", "#5ec9f2", "#ff9ec4", "#ffe07a", "#7fd1b9"];
  for(let i = 0; i < 16; i++){
    const fy = 0.10 + (i / 16) * 0.72;
    const spread = tw * (0.10 + fy * 0.78);
    const fx = tx + Math.sin(i * 2.5 + 0.6) * spread * 0.72;
    const twk = 0.4 + 0.6 * Math.sin(t * 3.6 + i * 1.7);
    ctx.fillStyle = decor[i % decor.length];
    ctx.globalAlpha = grow * (0.45 + 0.55 * twk);
    dot(ctx, fx, ty + fy * th, i % 3 === 0 ? 1.7 : 1.2);
  }

  // Ngôi sao vàng phát sáng trên đỉnh
  ctx.globalAlpha = grow;
  star(ctx, X(tx), Y(ty - 2), 5.6 * U, 2.4 * U, "#fff3b0");

  // Hộp quà dưới gốc
  const gifts = [
    [tx - 16, ty + th * 0.86, 11, 10, "#d62848", "#ffd24a"],
    [tx + 5,  ty + th * 0.88, 13, 11, "#2a7fb8", "#ffe07a"],
    [tx - 4,  ty + th * 0.94, 10, 8,  "#e0a026", "#ffffff"]
  ];
  for(const [gx, gy, gw, gh, col, rib] of gifts){
    ctx.fillStyle = col; ctx.fillRect(X(gx), Y(gy), X(gw), Y(gh));
    ctx.fillStyle = rib;
    ctx.fillRect(X(gx + gw * 0.44), Y(gy), X(gw * 0.12), Y(gh));
    ctx.fillRect(X(gx), Y(gy + gh * 0.42), X(gw), Y(gh * 0.14));
  }
  ctx.restore();
}

/* Nháy mắt: 1 cái rõ ở GĐ4 (~6.9s) + thỉnh thoảng về sau */
function blinkAmount(t){
  let b = 0;
  for(const c of [6.9, 11.3, 14.4]){
    const d = Math.abs(t - c);
    if(d < 0.17) b = Math.max(b, 1 - d / 0.17);
  }
  return b;
}

/* ---------- Giai đoạn 3 & 4: chú mèo + chớp mắt + giơ tay vẫy ---------- */
function drawCat(ctx, t, cx, cy, pOut, pFill, pEyes, pHat){
  const breathe = 1 + 0.012 * Math.sin(t * 2.1);
  const eyeOpen = Math.max(0.08, 1 - 0.92 * blinkAmount(t));

  // GĐ4: giơ cánh tay trước lên vẫy chào bằng smooth()/easing
  const waveUp = smooth(6.5, 7.4, t);
  const waveOsc = waveUp * 0.22 * Math.sin((t - 7.4) * 7.0);
  const armAngle = 0.95 + (-1.15 - 0.95) * waveUp + waveOsc;
  const shx = 16, shy = 26, armLen = 22;
  const tipX = shx + Math.cos(armAngle) * armLen;
  const tipY = shy + Math.sin(armAngle) * armLen;

  const withTransform = (target, fn) => {
    target.save();
    target.translate(X(cx), Y(cy));
    target.scale(SC, SC);
    target.scale(1, breathe);
    fn(target);
    target.restore();
  };

  const traceOutline = target => {
    target.strokeStyle = "#fff";
    target.lineWidth = Math.max(1, 1.35 * U);
    target.lineCap = "round"; target.lineJoin = "round";
    for(const s of [-1, 1]){
      target.beginPath();
      target.moveTo(X(s * 17), Y(-10));
      target.quadraticCurveTo(X(s * 24), Y(-31), X(s * 17), Y(-32));
      target.quadraticCurveTo(X(s * 7), Y(-28), X(s * 6), Y(-18));
      target.closePath(); target.stroke();
    }
    target.beginPath(); ell(target, 0, 0, 24, 21); target.stroke();
    target.beginPath(); ell(target, 0, 34, 20, 26); target.stroke();
    target.beginPath();
    target.moveTo(X(18), Y(46));
    target.bezierCurveTo(X(44), Y(54), X(48), Y(18), X(32), Y(20));
    target.stroke();
    target.beginPath();
    target.moveTo(X(shx), Y(shy)); target.lineTo(X(tipX), Y(tipY)); target.stroke();
    target.beginPath(); ell(target, tipX, tipY, 4.2, 4.2); target.stroke();
  };

  // Nét viền sắc gọn: vẽ lên octx + mặt nạ viền ectx (clearRect mỗi frame)
  if(pOut > 0.001){
    withTransform(ctx, c => { c.globalAlpha = pOut; traceOutline(c); });
    withTransform(ectx, c => {
      c.globalAlpha = pOut;
      c.lineWidth = Math.max(1, 1.5 * U);
      traceOutline(c);
    });
  }

  // Lông kem ấm chuyển sắc mượt bằng RAMP
  if(pFill > 0.001){
    withTransform(ctx, c => {
      c.globalAlpha = pFill;
      const fur = c.createRadialGradient(X(-4), Y(-6), 2 * U, 0, Y(12), X(58));
      fur.addColorStop(0, "#fff8ee"); fur.addColorStop(0.55, "#edd7c5"); fur.addColorStop(1, "#947060");
      for(const s of [-1, 1]){
        c.fillStyle = fur;
        c.beginPath();
        c.moveTo(X(s * 17), Y(-10));
        c.quadraticCurveTo(X(s * 24), Y(-31), X(s * 17), Y(-32));
        c.quadraticCurveTo(X(s * 7), Y(-28), X(s * 6), Y(-18));
        c.closePath(); c.fill();
        // Lòng tai hồng
        c.fillStyle = "#f5afc4";
        c.beginPath();
        c.moveTo(X(s * 15), Y(-15)); c.lineTo(X(s * 18), Y(-27)); c.lineTo(X(s * 9), Y(-20));
        c.closePath(); c.fill();
      }
      c.fillStyle = fur;
      c.beginPath(); ell(c, 0, 0, 24, 21); c.fill();
      c.beginPath(); ell(c, 0, 34, 20, 26); c.fill();
      // Đuôi
      c.strokeStyle = "#e6cdb8"; c.lineWidth = X(6); c.lineCap = "round";
      c.beginPath();
      c.moveTo(X(18), Y(46));
      c.bezierCurveTo(X(44), Y(54), X(48), Y(18), X(32), Y(20));
      c.stroke();
      // Mõm sáng
      const muzzle = c.createRadialGradient(0, Y(8), 0, 0, Y(8), X(14));
      muzzle.addColorStop(0, "#fffaf2"); muzzle.addColorStop(1, "rgba(255,250,242,0)");
      c.fillStyle = muzzle;
      c.beginPath(); ell(c, 0, 8, 14, 12); c.fill();
      // Râu mảnh
      c.strokeStyle = "rgba(255,245,235,.85)"; c.lineWidth = Math.max(1, 0.85 * U);
      for(const s of [-1, 1]) for(let i = -1; i <= 1; i++){
        c.beginPath();
        c.moveTo(X(s * 9), Y(7 + i * 2.2));
        c.lineTo(X(s * 24), Y(4 + i * 5.5));
        c.stroke();
      }
      // Cánh tay giơ lên
      c.strokeStyle = "#ecd5c2"; c.lineWidth = X(7); c.lineCap = "round";
      c.beginPath(); c.moveTo(X(shx), Y(shy)); c.lineTo(X(tipX), Y(tipY)); c.stroke();
      c.fillStyle = "#fff4e6";
      c.beginPath(); ell(c, tipX, tipY, 4.2, 4.2); c.fill();
    });
  }

  // Mắt xanh ngọc sáng, chớp tự nhiên
  if(pEyes > 0.001){
    withTransform(ctx, c => {
      c.globalAlpha = pEyes;
      for(const s of [-1, 1]){
        const ex = s * 9, ey = -3;
        c.fillStyle = "#8affaa";
        c.beginPath(); ell(c, ex, ey, 3.8, 4.2 * eyeOpen); c.fill();
        c.fillStyle = "#0d2c18";
        c.beginPath(); ell(c, ex, ey, 1.4, 3.0 * eyeOpen); c.fill();
        c.fillStyle = "#fff";
        if(eyeOpen > 0.3) dot(c, ex - 1.1, ey - 1.3, 0.95);
      }
      c.fillStyle = "#ff6b93";
      c.beginPath();
      c.moveTo(X(-3.2), Y(5.5)); c.lineTo(X(3.2), Y(5.5)); c.lineTo(X(0), Y(9.2));
      c.closePath(); c.fill();
    });
  }

  // Mũ ông già Noel đỏ viền lông trắng
  if(pHat > 0.001){
    withTransform(ctx, c => {
      c.globalAlpha = pHat;
      c.fillStyle = "#e02d4f";
      c.beginPath();
      c.moveTo(X(-18), Y(-20));
      c.quadraticCurveTo(X(-2), Y(-54), X(22), Y(-42));
      c.quadraticCurveTo(X(11), Y(-33), X(18), Y(-20));
      c.closePath(); c.fill();
      c.fillStyle = "#fffaf2";
      roundRectBuf(c, X(-20), Y(-24), X(40), Y(7.5), Y(3.7)); c.fill();
      c.beginPath(); ell(c, 22, -42, 4.6, 4.6); c.fill();
    });
  }
}

/* ---------- Giai đoạn 5: chữ "MERRY CHRISTMAS" vàng champagne ---------- */
function drawMerry(ctx, t, p){
  if(p <= 0.001) return;
  const float = (1 - p) * 4; // trượt nhẹ khi hiện ra
  const f = Math.min(13, (DW - 40) / (9 * 0.95)); // vừa khung, có viền thở trên mọi tỉ lệ
  ctx.save();
  ctx.globalAlpha = p;
  ctx.translate(X(DW * 0.5), Y(0));
  ctx.scale(AX, 1); // bù co giãn glyph do ô ký tự
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = `900 ${f * U}px Georgia,"Times New Roman",serif`;
  ctx.lineWidth = Math.max(1, 2.0 * U);
  ctx.strokeStyle = "#b87a20";
  ctx.strokeText("MERRY", 0, Y(17) + float * U);
  ctx.fillStyle = "#ffe694"; ctx.fillText("MERRY", 0, Y(17) + float * U);
  ctx.strokeText("CHRISTMAS", 0, Y(30) + float * U);
  ctx.fillStyle = "#ffe694"; ctx.fillText("CHRISTMAS", 0, Y(30) + float * U);
  ctx.restore();
}

/* ---------- Tuyết rơi lất phất ---------- */
function drawSnow(ctx, t, p){
  if(p <= 0.001) return;
  ctx.save(); ctx.globalAlpha = p * 0.92;
  for(let i = 0; i < 55; i++){
    const seed = i * 37.3;
    const fx = (((Math.sin(seed) * 43758.5453) % 1) + 1) % 1;
    const fy = ((((Math.cos(seed * 1.7) * 19341.2) % 1) + 1) % 1 + t * (0.022 + (i % 5) * 0.006)) % 1;
    const dx = fx * DW + Math.sin(t * 1.4 + i) * 1.8;
    ctx.fillStyle = `rgba(235,246,255,${0.35 + (i % 4) * 0.16})`;
    dot(ctx, dx, fy * DH, 0.55 + (i % 3) * 0.3);
  }
  ctx.restore();
}

/* ---------- Vẽ cảnh màu vào buffer off + mặt nạ viền edge ---------- */
function paintScene(t){
  const ctx = octx;
  // BẮT BUỘC: clearRect cả 2 buffer trước mỗi frame, KHÔNG tô nền đặc
  ctx.clearRect(0, 0, SW, SH);
  ectx.clearRect(0, 0, SW, SH);

  // Timeline 5 giai đoạn
  const pBorder = smooth(0.0, 0.6, t);   // GĐ1: 0 → 2.5s
  const pTown   = smooth(2.0, 4.2, t);   // GĐ2: 2.0 → 4.5s
  const pTree   = smooth(2.2, 4.5, t);
  const pSnow   = smooth(1.8, 3.6, t);
  const pOut    = smooth(3.5, 4.8, t);   // GĐ3: 3.5 → 6.5s
  const pFill   = smooth(4.2, 5.8, t);
  const pEyes   = smooth(5.0, 6.4, t);
  const pHat    = smooth(5.2, 6.5, t);
  // GĐ4 (6.5 → 8.5s) nằm trong drawCat (blink + wave) & blinkAmount()
  const pMerry  = smooth(8.0, 10.5, t);  // GĐ5: 8.0 → 12.0s

  const { cx, cy, tx, ty } = sceneAnchors();

  drawStars(ctx, t, pTown);
  drawTown(ctx, t, pTown);
  drawTree(ctx, t, pTree, tx, ty);
  drawCat(ctx, t, cx, cy, pOut, pFill, pEyes, pHat);
  drawMerry(ctx, t, pMerry);
  drawSnow(ctx, t, pSnow);
  drawBorder(ctx, t, pBorder);
}

/* ---------- Lớp #glow: map chuẩn buffer → màn hình bằng toX/toY ---------- */
function renderGlow(t){
  gctx.clearRect(0, 0, W, H);
  const gUnit = H / DH; // đơn vị thiết kế → px màn hình
  const bloom = (dx, dy, r, col) => {
    const x = toX(X(dx)), y = toY(Y(dy)), rad = r * gUnit;
    const gr = gctx.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, col); gr.addColorStop(1, "rgba(0,0,0,0)");
    gctx.fillStyle = gr; gctx.beginPath(); gctx.arc(x, y, rad, 0, 6.283); gctx.fill();
  };
  const pBorder = smooth(0.0, 0.6, t), pTown = smooth(2.0, 4.2, t);
  const pTree   = smooth(2.2, 4.5, t), pEyes = smooth(5.0, 6.4, t);
  const pMerry  = smooth(8.0, 10.5, t);
  const { cx, cy, tx, ty } = sceneAnchors();

  // Vệt sáng vàng mềm đi cùng đầu tia trên #glow
  if(pBorder > 0 && borderPts.length){
    const N = borderPts.length, head = borderHead(t);
    const intensity = t < 2.5 ? 1 : 0.55;
    for(let k = 0; k < 11; k++){
      const pt = borderPts[((Math.floor(head) - k) % N + N) % N];
      const f = 1 - k / 11;
      bloom(pt.x, pt.y, 3.5 + 5.5 * f, `rgba(255,205,95,${(0.09 + 0.24 * f * f) * pBorder * intensity})`);
    }
  }
  // Ánh ấm dịu phía sau mèo & cửa sổ phố đêm
  bloom(cx, cy + 14 * SC, 56 * SC, `rgba(255,170,80,${0.10 * pTown})`);
  if(pTown > 0){
    for(let i = 0; i < 5; i++){
      bloom(14 + i * (DW - 28) / 5, 150, 7, `rgba(255,200,110,${0.15 * pTown})`);
    }
  }
  // Đốm sáng bloom ở mắt (nhấn mạnh lúc chớp mắt)
  if(pEyes > 0){
    const boost = 0.28 + 0.22 * blinkAmount(t);
    bloom(cx - 9 * SC, cy - 3 * SC, 10 * SC, `rgba(110,255,165,${boost * pEyes})`);
    bloom(cx + 9 * SC, cy - 3 * SC, 10 * SC, `rgba(110,255,165,${boost * pEyes})`);
  }
  // Ngôi sao & dây đèn cây thông
  if(pTree > 0){
    const sg = 0.7 + 0.3 * Math.sin(t * 4.2);
    bloom(tx, ty - 2 * SC, 20 * SC, `rgba(255,220,110,${0.55 * pTree * sg})`);
    for(let i = 0; i < 6; i++){
      const fy = 0.18 + i * 0.11, fx = tx + Math.sin(i * 2.5) * 11 * SC;
      bloom(fx, ty + fy * 78 * SC, 6 * SC, `rgba(${i % 2 ? 255 : 120},${i % 2 ? 120 : 210},140,${0.26 * pTree})`);
    }
  }
  // Bloom nhẹ cho dòng chữ MERRY CHRISTMAS
  if(pMerry > 0){
    bloom(DW * 0.5, 22, 46, `rgba(255,205,95,${0.22 * pMerry})`);
    bloom(DW * 0.5, 34, 40, `rgba(255,205,95,${0.16 * pMerry})`);
  }
}

/* ---------- Chuyển cảnh sang ASCII + vẽ bloom ---------- */
function renderFrame(t){
  paintScene(t);
  const img = octx.getImageData(0, 0, SW, SH).data;
  const em  = ectx.getImageData(0, 0, SW, SH).data;
  const N = RAMP.length;

  const L = new Float32Array(cols * rows), E = new Float32Array(cols * rows);
  const R = new Uint8Array(cols * rows), G = new Uint8Array(cols * rows), B = new Uint8Array(cols * rows);
  for(let j = 0; j < rows; j++) for(let i = 0; i < cols; i++){
    let sr = 0, sg = 0, sb = 0, se = 0, n = 0;
    for(let dy = 0; dy < SS; dy++) for(let dx = 0; dx < SS; dx++){
      const x = i * SS + dx, y = j * SS + dy;
      if(x >= SW || y >= SH) continue;
      const p = (y * SW + x) * 4;
      sr += img[p]; sg += img[p + 1]; sb += img[p + 2]; se += em[p]; n++;
    }
    const k = j * cols + i;
    R[k] = sr / n; G[k] = sg / n; B[k] = sb / n;
    L[k] = lum(R[k], G[k], B[k]); E[k] = se / n / 255;
  }

  // clearRect vctx — KHÔNG tô nền đặc để gradient trời đêm CSS hiện rõ
  vctx.clearRect(0, 0, W, H);
  vctx.font = `bold ${ch * 1.15}px "Courier New", monospace`;
  vctx.textAlign = "center"; vctx.textBaseline = "middle";
  for(let j = 0; j < rows; j++) for(let i = 0; i < cols; i++){
    const k = j * cols + i, l = L[k];
    let c;
    if(E[k] > 0.35){
      const a = (i > 0 ? E[k - 1] : 0) - (i < cols - 1 ? E[k + 1] : 0);
      const b = (j > 0 ? E[k - cols] : 0) - (j < rows - 1 ? E[k + cols] : 0);
      c = EDGE[Math.floor(((Math.atan2(b, a) + Math.PI) / Math.PI) * 4) % 4];
    }else{
      c = RAMP[clamp(Math.floor(l * (N - 1)), 0, N - 1)];
    }
    if(c === " " || l < 0.04) continue;
    const boost = 0.85 + l * 0.65;
    const r = Math.min(255, R[k] * boost) | 0;
    const g = Math.min(255, G[k] * boost) | 0;
    const bl = Math.min(255, B[k] * boost) | 0;
    vctx.fillStyle = `rgb(${r},${g},${bl})`;
    vctx.fillText(c, i * cw + cw / 2, j * ch + ch / 2);
  }

  renderGlow(t);
}

/* ---------- Vòng lặp & điều khiển (giữ nguyên 2 nút) ---------- */
const DURATION = 16;
function loop(now){
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if(!paused){ elapsed += dt; if(elapsed > DURATION) elapsed = 0; renderFrame(elapsed); }
  requestAnimationFrame(loop);
}
const pauseBtn = document.getElementById("pauseBtn");
document.getElementById("replayBtn").addEventListener("click", () => {
  elapsed = 0; paused = false; pauseBtn.textContent = "❚❚"; renderFrame(0);
});
pauseBtn.addEventListener("click", () => {
  paused = !paused; pauseBtn.textContent = paused ? "▶" : "❚❚";
});

resize();
requestAnimationFrame(loop);
