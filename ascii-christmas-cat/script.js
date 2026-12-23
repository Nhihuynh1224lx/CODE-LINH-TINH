/* ============================================================
   MERRY CHRISTMAS · ASCII CAT  🐱🎄
   ------------------------------------------------------------
   Kế thừa ý tưởng shader "ASCII Christmas Cat" (Codewithayansh):
     RAMP / EDGE · cellColor(cell) · lum(c) · phát hiện cạnh
   Nâng cấp lên bản thiệp Giáng sinh điện ảnh:
     • Lưới ASCII mịn (thang 70 cấp) → chuyển sắc mượt, chữ rõ
     • Mặt nạ viền riêng → nét viền sắc, không làm nhòe chữ/ký tự
     • Giữ nguyên màu lễ hội (vàng ấm, xanh thông, đỏ, kem mèo)
     • Lớp bloom riêng → sao, mắt, đèn, lửa phát sáng thật
     • Tuyết rơi, ô cửa đêm, trăng, quà, mũ ông già Noel
   ============================================================ */

const RAMP = " .'`^\",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$";
const EDGE = "/|-\\";

const view  = document.getElementById("scene");
const vctx  = view.getContext("2d");
const glow  = document.getElementById("glow");
const gctx  = glow.getContext("2d");

// Buffer cảnh màu + buffer mặt nạ viền (đều theo độ phân giải lưới ô)
const off   = document.createElement("canvas"), octx = off.getContext("2d", { willReadFrequently: true });
const edge  = document.createElement("canvas"), ectx = edge.getContext("2d", { willReadFrequently: true });

let W = 0, H = 0, cols = 0, rows = 0, cw = 0, ch = 0;
let SW = 0, SH = 0;
const SS = 2;                       // supersample buffer cảnh

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lum = (r, g, b) => (0.299 * r + 0.587 * g + 0.114 * b) / 255;

function resize(){
  W = window.innerWidth; H = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  for(const c of [view, glow]){ c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
  vctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  gctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Chọn ô mịn nhưng giới hạn tổng số ô để giữ mượt trên điện thoại
  ch = Math.max(5, Math.min(8, Math.round(Math.min(W, H) / 110)));
  cw = Math.max(3, Math.round(ch * 0.60));
  while((W / cw) * (H / ch) > 16500){ ch += 1; cw = Math.max(3, Math.round(ch * 0.60)); }
  cols = Math.ceil(W / cw); rows = Math.ceil(H / ch);
  SW = cols * SS; SH = rows * SS;
  off.width = edge.width = SW;
  off.height = edge.height = SH;
  renderFrame(elapsed);
}
window.addEventListener("resize", resize);

/* ---------- Các phần tử vẽ lại được ---------- */
function roundRect(ctx, x, y, w, h, r){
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
function treePath(ctx, tx, ty, th, tw){
  ctx.beginPath();
  for(let k = 0; k < 3; k++){
    const top = ty + k * th * 0.27, bot = top + th * 0.46, half = tw * (0.40 + k * 0.30);
    ctx.moveTo(tx, top); ctx.lineTo(tx - half, bot); ctx.lineTo(tx + half, bot); ctx.closePath();
  }
}

/* ---------- VẼ CẢNH MÀU (cellColor) ---------- */
function paintScene(t){
  const ctx = octx;
  ctx.clearRect(0, 0, SW, SH);

  const U = SH / 170;                 // đơn vị ảo theo chiều cao
  const vw = SW / U;                  // chiều ngang (đơn vị ảo)
  const cx = vw * 0.46, cy = 98;      // tâm đầu mèo
  const tx = vw * 0.80, ty = 62;      // đỉnh cây thông

  // Tiến trình lần lượt như reel
  const pNight  = smooth(0.0, 1.8, t);
  const pOut    = smooth(1.0, 3.2, t);
  const pFill   = smooth(2.8, 5.6, t);
  const pEyes   = smooth(5.4, 7.2, t);
  const pTree   = smooth(7.0, 10.2, t);
  const pMerry  = smooth(10.4, 13.0, t);
  const pMeow1  = smooth(6.6, 7.4, t) * (1 - smooth(10.0, 10.6, t));
  const pMeow2  = smooth(12.2, 13.0, t);

  /* --- Bầu trời đêm Giáng sinh --- */
  const sky = ctx.createLinearGradient(0, 0, 0, SH);
  sky.addColorStop(0, "#0a1428");
  sky.addColorStop(0.55, "#0d1830");
  sky.addColorStop(1, "#161c2a");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, SW, SH);

  // Ánh lò sưởi ấmapply dưới cùng
  const fire = ctx.createRadialGradient(vw * 0.42, U * 168, 0, vw * 0.42, U * 168, U * 66);
  fire.addColorStop(0, `rgba(255,150,60,${0.30 * pNight})`);
  fire.addColorStop(0.5, `rgba(210,90,40,${0.10 * pNight})`);
  fire.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = fire; ctx.fillRect(0, 0, SW, SH);

  /* --- Ô cửa sổ đêm + trăng + sao --- */
  ctx.save(); ctx.globalAlpha = pNight;
  const wx = U * 5, wy = U * 20, ww = U * 34, wh = U * 52;
  const win = ctx.createLinearGradient(wx, wy, wx, wy + wh);
  win.addColorStop(0, "#1c3a6b"); win.addColorStop(1, "#264c80");
  ctx.fillStyle = win; ctx.fillRect(wx, wy, ww, wh);
  // Trăng lưỡi liềm
  const mx = wx + ww * 0.55, my = wy + wh * 0.28, mr = U * 5.5;
  const mg = ctx.createRadialGradient(mx, my, 0, mx, my, mr * 3);
  mg.addColorStop(0, "rgba(255,240,180,.45)"); mg.addColorStop(1, "rgba(255,240,180,0)");
  ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mx, my, mr * 3, 0, 6.283); ctx.fill();
  ctx.fillStyle = "#fff2c2"; ctx.beginPath(); ctx.arc(mx, my, mr, 0, 6.283); ctx.fill();
  ctx.fillStyle = "#15294c"; ctx.beginPath(); ctx.arc(mx + mr * 0.45, my - mr * 0.25, mr * 0.9, 0, 6.283); ctx.fill();
  // Sao trong ô cửa
  for(let i = 0; i < 8; i++){
    const sx = wx + U * 3 + ((i * 13) % 28) * U;
    const sy = wy + U * 4 + ((i * 19) % 40) * U;
    const tw = 0.4 + 0.6 * Math.sin(t * 2.6 + i * 1.9);
    ctx.fillStyle = `rgba(255,250,220,${0.35 + 0.65 * tw})`;
    ctx.beginPath(); ctx.arc(sx, sy, U * 0.8, 0, 6.283); ctx.fill();
  }
  // Khung gỗ
  ctx.strokeStyle = "#6b4a38"; ctx.lineWidth = Math.max(1, U * 1.6);
  ctx.strokeRect(wx, wy, ww, wh);
  ctx.lineWidth = Math.max(1, U * 1.0);
  ctx.beginPath();
  ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh);
  ctx.moveTo(wx, wy + wh / 2); ctx.lineTo(wx + ww, wy + wh / 2);
  ctx.stroke();
  ctx.restore();

  /* --- Cây thông Giáng sinh --- */
  if(pTree > 0.001){
    const th = U * 82, tw = U * 31, grow = smooth(0, 1, pTree);
    ctx.save(); ctx.globalAlpha = grow;
    // Chậu / thân
    ctx.fillStyle = "#5c3a24";
    ctx.fillRect(tx - U * 2.6, ty + th * 0.78, U * 5.2, U * 14 * grow);
    // 3 tầng lá, mỗi tầng có tuyết phủ nhẹ
    for(let k = 0; k < 3; k++){
      const top = ty + k * th * 0.27, bot = top + th * 0.46, half = tw * (0.40 + k * 0.30);
      const gr = ctx.createLinearGradient(tx - half, top, tx + half, bot);
      gr.addColorStop(0, "#1f6b3f"); gr.addColorStop(0.45, "#349457"); gr.addColorStop(1, "#124a2a");
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.moveTo(tx, top); ctx.lineTo(tx - half, bot); ctx.lineTo(tx + half, bot); ctx.closePath(); ctx.fill();
      // Tuyết trên mép dưới
      ctx.strokeStyle = "rgba(225,245,235,.55)"; ctx.lineWidth = Math.max(1, U * 1.1);
      ctx.beginPath(); ctx.moveTo(tx - half, bot); ctx.lineTo(tx + half, bot); ctx.stroke();
    }
    // Dây đèn + bóng trang trí
    const decor = ["#ff4d6d", "#ffd24a", "#5ec9f2", "#ff9ec4", "#ffe07a", "#7fd1b9"];
    for(let i = 0; i < 15; i++){
      const fy = 0.10 + (i / 15) * 0.72;
      const spread = tw * (0.10 + fy * 0.78);
      const fx = tx + Math.sin(i * 2.5 + 0.6) * spread * 0.76;
      const py = ty + fy * th;
      const twk = 0.45 + 0.55 * Math.sin(t * 3.4 + i * 1.7);
      ctx.fillStyle = decor[i % decor.length];
      ctx.globalAlpha = grow * (0.4 + 0.6 * twk);
      ctx.beginPath(); ctx.arc(fx, py, U * (i % 3 === 0 ? 2.0 : 1.3), 0, 6.283); ctx.fill();
    }
    // Ngôi sao vàng trên đỉnh
    ctx.globalAlpha = grow;
    const sg = 0.65 + 0.35 * Math.sin(t * 4.2);
    const glow = ctx.createRadialGradient(tx, ty - U * 2, 0, tx, ty - U * 2, U * 14);
    glow.addColorStop(0, `rgba(255,225,110,${0.8 * sg})`); glow.addColorStop(1, "rgba(255,225,110,0)");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(tx, ty - U * 2, U * 14, 0, 6.283); ctx.fill();
    star(ctx, tx, ty - U * 2, U * 6, U * 2.6, "#fff3b0");
    ctx.restore();

    // Hộp quà dưới gốc cây
    ctx.save(); ctx.globalAlpha = grow;
    const gifts = [
      [tx - U * 18, ty + th * 0.86, U * 13, U * 11, "#c82848", "#ffd24a"],
      [tx + U * 6,  ty + th * 0.88, U * 15, U * 12, "#2a7fb8", "#ffe07a"],
      [tx - U * 4,  ty + th * 0.93, U * 11, U * 9,  "#e0a026", "#ffffff"]
    ];
    for(const [gx, gy, gw, gh, col, rib] of gifts){
      ctx.fillStyle = col; ctx.fillRect(gx, gy, gw, gh);
      ctx.fillStyle = rib;
      ctx.fillRect(gx + gw * 0.44, gy, gw * 0.12, gh);
      ctx.fillRect(gx, gy + gh * 0.42, gw, gh * 0.14);
    }
    ctx.restore();
  }

  /* --- Chú mèo Giáng sinh --- */
  drawCat(ctx, cx, cy, U, t, pOut, pFill, pEyes, pMerry);

  /* --- MERRY CHRISTMAS --- */
  if(pMerry > 0.001){
    ctx.save(); ctx.globalAlpha = pMerry;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.font = `900 ${U * 13}px Georgia, "Times New Roman", serif`;
    ctx.lineWidth = U * 2.6; ctx.strokeStyle = "#c8892a";
    ctx.strokeText("MERRY", vw * 0.5, U * 13);
    ctx.fillStyle = "#ffe284"; ctx.fillText("MERRY", vw * 0.5, U * 13);
    ctx.strokeText("CHRISTMAS", vw * 0.5, U * 26);
    ctx.fillStyle = "#ffe284"; ctx.fillText("CHRISTMAS", vw * 0.5, U * 26);
    ctx.restore();
  }

  /* --- Bong bóng thoại --- */
  const bub = pMeow1 > pMeow2 ? ["meow!", pMeow1] : ["merry meowmas!", pMeow2];
  if(bub[1] > 0.001){
    ctx.save(); ctx.globalAlpha = bub[1];
    const bx = cx + U * 48, by = cy - U * 12, label = bub[0];
    ctx.font = `700 ${U * 5.6}px "Segoe UI", sans-serif`;
    const bw = ctx.measureText(label).width + U * 10, bh = U * 12;
    ctx.fillStyle = "#ffffff";
    roundRect(ctx, bx - bw / 2, by - bh / 2, bw, bh, bh / 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(bx - bw * 0.24, by + bh * 0.40);
    ctx.lineTo(bx - bw * 0.44, by + bh * 0.92);
    ctx.lineTo(bx - bw * 0.02, by + bh * 0.45);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#5c1d3b"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(label, bx, by);
    ctx.restore();
  }

  /* --- Tuyết rơi --- */
  ctx.save(); ctx.globalAlpha = pNight * 0.85;
  for(let i = 0; i < 46; i++){
    const seed = i * 37.3;
    const fx = ((Math.sin(seed) * 43758.5453) % 1 + 1) % 1;
    const fy = (((Math.cos(seed * 1.7) * 19341.2) % 1 + 1) % 1 + t * (0.018 + (i % 5) * 0.006)) % 1;
    const sway = Math.sin(t * 1.4 + i) * U * 1.6;
    ctx.fillStyle = `rgba(235,244,255,${0.25 + (i % 4) * 0.16})`;
    ctx.beginPath(); ctx.arc(fx * SW + sway, fy * SH, U * (0.5 + (i % 3) * 0.28), 0, 6.283); ctx.fill();
  }
  ctx.restore();
}

function drawCat(ctx, cx, cy, U, t, pOut, pFill, pEyes, pHat){
  const breathe = 1 + 0.012 * Math.sin(t * 2.1);
  const headRx = U * 26, headRy = U * 23;
  const bodyRx = U * 22, bodyRy = U * 29, bodyCy = U * 38;

  ctx.save(); ctx.translate(cx, cy); ctx.scale(1, breathe);

  const silhouette = () => {
    // Tai
    ctx.beginPath();
    ctx.moveTo(-U * 18, -U * 11); ctx.quadraticCurveTo(-U * 25, -U * 33, -U * 17, -U * 35);
    ctx.quadraticCurveTo(-U * 7, -U * 31, -U * 6, -U * 19); ctx.closePath(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(U * 18, -U * 11); ctx.quadraticCurveTo(U * 25, -U * 33, U * 17, -U * 35);
    ctx.quadraticCurveTo(U * 7, -U * 31, U * 6, -U * 19); ctx.closePath(); ctx.stroke();
    // Đầu, thân, đuôi
    ctx.beginPath(); ctx.ellipse(0, 0, headRx, headRy, 0, 0, 6.283); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, bodyCy, bodyRx, bodyRy, 0, 0, 6.283); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(U * 18, bodyCy + U * 21);
    ctx.bezierCurveTo(U * 46, bodyCy + U * 32, U * 50, bodyCy - U * 4, U * 32, bodyCy - U * 2);
    ctx.stroke();
  };

  // 1) Đường viền sáng (chỉ để lấy nét viền, không lấp đầy)
  if(pOut > 0.001){
    ctx.save(); ctx.globalAlpha = pOut;
    ctx.strokeStyle = "#fff"; ctx.lineWidth = Math.max(1, U * 1.5); ctx.lineCap = "round";
    silhouette(); ctx.restore();
    // Đưa nét viền vào buffer mặt nạ
    ectx.save(); ectx.translate(cx, cy); ectx.scale(1, breathe);
    ectx.globalAlpha = pOut; ectx.strokeStyle = "#fff"; ectx.lineWidth = Math.max(1, U * 1.6); ectx.lineCap = "round";
    silhouette.call(ectx); ectx.restore();
  }

  // 2) Lông mèo kem ấm (để RAMP lên ký tự)
  if(pFill > 0.001){
    ctx.save(); ctx.globalAlpha = pFill;
    const fur = ctx.createRadialGradient(-U * 4, -U * 6, U * 2, 0, bodyCy * 0.35, U * 58);
    fur.addColorStop(0, "#fff6ea"); fur.addColorStop(0.5, "#e9d3c2"); fur.addColorStop(1, "#8a6a5c");
    ctx.fillStyle = fur;
    // Tai + lông tai hồng
    for(const s of [-1, 1]){
      ctx.beginPath();
      ctx.moveTo(s * U * 18, -U * 11); ctx.quadraticCurveTo(s * U * 25, -U * 33, s * U * 17, -U * 35);
      ctx.quadraticCurveTo(s * U * 7, -U * 31, s * U * 6, -U * 19); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#f3a8bd";
      ctx.beginPath(); ctx.moveTo(s * U * 16, -U * 16); ctx.lineTo(s * U * 18, -U * 30);
      ctx.lineTo(s * U * 10, -U * 22); ctx.closePath(); ctx.fill();
      ctx.fillStyle = fur;
    }
    ctx.beginPath(); ctx.ellipse(0, 0, headRx, headRy, 0, 0, 6.283); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, bodyCy, bodyRx, bodyRy, 0, 0, 6.283); ctx.fill();
    // Vệt lông mềm phá dải ngang trên thân
    ctx.strokeStyle = "rgba(255,250,240,.28)"; ctx.lineWidth = Math.max(1, U * 1.2);
    for(let k = -2; k <= 2; k++){
      ctx.beginPath();
      ctx.moveTo(k * U * 7, bodyCy - U * 20);
      ctx.quadraticCurveTo(k * U * 9, bodyCy, k * U * 7, bodyCy + U * 22);
      ctx.stroke();
    }
    // Mõm sáng
    const muzzle = ctx.createRadialGradient(0, U * 9, 0, 0, U * 9, U * 15);
    muzzle.addColorStop(0, "#fffaf2"); muzzle.addColorStop(1, "rgba(255,250,242,0)");
    ctx.fillStyle = muzzle; ctx.beginPath(); ctx.arc(0, U * 9, U * 15, 0, 6.283); ctx.fill();
    // Râu
    ctx.strokeStyle = "rgba(255,245,235,.7)"; ctx.lineWidth = Math.max(1, U * 0.8);
    for(const s of [-1, 1]) for(let i = -1; i <= 1; i++){
      ctx.beginPath(); ctx.moveTo(s * U * 9, U * 8 + i * U * 2.4);
      ctx.lineTo(s * U * 25, U * 5 + i * U * 6); ctx.stroke();
    }
    ctx.restore();
  }

  // 3) Mắt xanh ngọc phát sáng + mũi hồng
  if(pEyes > 0.001){
    const blink = (Math.sin(t * 1.05) > 0.988) ? 0.12 : 1;
    ctx.save(); ctx.globalAlpha = pEyes;
    for(const s of [-1, 1]){
      const ex = s * U * 10, ey = -U * 3;
      const g = ctx.createRadialGradient(ex, ey, 0, ex, ey, U * 9);
      g.addColorStop(0, "rgba(130,255,160,.95)"); g.addColorStop(0.5, "rgba(40,200,95,.65)");
      g.addColorStop(1, "rgba(40,200,95,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ex, ey, U * 9, 0, 6.283); ctx.fill();
      ctx.fillStyle = "#8affaa"; ctx.beginPath(); ctx.ellipse(ex, ey, U * 4, U * 4.4 * blink, 0, 0, 6.283); ctx.fill();
      ctx.fillStyle = "#0d2c18"; ctx.beginPath(); ctx.ellipse(ex, ey, U * 1.5, U * 3.1 * blink, 0, 0, 6.283); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(ex - U * 1.2, ey - U * 1.4, U * 1.0, 0, 6.283); ctx.fill();
    }
    ctx.fillStyle = "#ff6b93";
    ctx.beginPath(); ctx.moveTo(-U * 3.4, U * 6.5); ctx.lineTo(U * 3.4, U * 6.5); ctx.lineTo(0, U * 10.5); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // 4) Mũ ông già Noel
  if(pHat > 0.001){
    ctx.save(); ctx.globalAlpha = pHat;
    // Chóp mũ đỏ nghiêng sang phải
    ctx.fillStyle = "#d62848";
    ctx.beginPath();
    ctx.moveTo(-U * 19, -U * 22);
    ctx.quadraticCurveTo(-U * 4, -U * 58, U * 24, -U * 44);
    ctx.quadraticCurveTo(U * 12, -U * 34, U * 19, -U * 22);
    ctx.closePath(); ctx.fill();
    // Lông trắng viền mũ
    ctx.fillStyle = "#fffaf2";
    roundRect(ctx, -U * 21, -U * 26, U * 42, U * 8, U * 4); ctx.fill();
    // Bóng trắng đầu chóp
    ctx.beginPath(); ctx.arc(U * 24, -U * 44, U * 5, 0, 6.283); ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

/* ---------- Chuyển cảnh sang ASCII + vẽ bloom ---------- */
function renderFrame(t){
  paintScene(t);
  const img = octx.getImageData(0, 0, SW, SH).data;
  const em  = ectx.getImageData(0, 0, SW, SH).data;
  const N = RAMP.length;

  // Trung bình màu & độ sáng mỗi ô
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

  // Vẽ ký tự
  vctx.fillStyle = "#080c14";
  vctx.fillRect(0, 0, W, H);
  vctx.font = `bold ${ch * 1.18}px "Courier New", monospace`;
  vctx.textAlign = "center"; vctx.textBaseline = "middle";
  const scale = Math.min(W / SW, H / SH) * SS;

  for(let j = 0; j < rows; j++) for(let i = 0; i < cols; i++){
    const k = j * cols + i, l = L[k];
    let c;
    if(E[k] > 0.35){
      // Nét viền: chọn ký tự theo hướng cạnh của mặt nạ
      const a = (i > 0 ? E[k - 1] : 0) - (i < cols - 1 ? E[k + 1] : 0);
      const b = (j > 0 ? E[k - cols] : 0) - (j < rows - 1 ? E[k + cols] : 0);
      c = EDGE[Math.floor(((Math.atan2(b, a) + Math.PI) / Math.PI) * 4) % 4];
    }else{
      const idx = Math.floor(l * (N - 1));
      c = RAMP[clamp(idx, 0, N - 1)];
    }
    if(c === " " || l < 0.025) continue;
    const boost = 0.72 + l * 0.65;
    const r = Math.min(255, R[k] * boost) | 0;
    const g = Math.min(255, G[k] * boost) | 0;
    const bl = Math.min(255, B[k] * boost) | 0;
    vctx.fillStyle = `rgb(${r},${g},${bl})`;
    vctx.fillText(c, i * cw + cw / 2, j * ch + ch / 2);
  }

  // Lớp bloom: phát sáng mềm cho các điểm sáng (sao, mắt, đèn, lửa)
  gctx.clearRect(0, 0, W, H);
  const U = SH / 170, vw = SW / U, S = W / (vw * U) * U;    // px/đơn vị ảo
  const cx = vw * 0.46 * S, cy = 98 * S, tx = vw * 0.80 * S, ty = 62 * S;
  const pTree = smooth(7.0, 10.2, t), pEyes = smooth(5.4, 7.2, t), pMerry = smooth(10.4, 13.0, t);
  const bloom = (x, y, rad, col) => {
    const gr = gctx.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, col); gr.addColorStop(1, "rgba(0,0,0,0)");
    gctx.fillStyle = gr; gctx.beginPath(); gctx.arc(x, y, rad, 0, 6.283); gctx.fill();
  };
  bloom(vw * 0.42 * S, H * 0.98, U * 70 * S, "rgba(255,140,55,.22)");     // lò sưởi
  if(pEyes > 0){ bloom(cx - U * 10 * S, cy - U * 3 * S, U * 13 * S, `rgba(90,255,140,${.28 * pEyes})`);
                 bloom(cx + U * 10 * S, cy - U * 3 * S, U * 13 * S, `rgba(90,255,140,${.28 * pEyes})`); }
  if(pTree > 0){
    const sg = 0.7 + 0.3 * Math.sin(t * 4.2);
    bloom(tx, ty - U * 2 * S, U * 20 * S, `rgba(255,220,110,${.45 * pTree * sg})`);
    for(let i = 0; i < 6; i++){
      const fy = 0.18 + i * 0.11, fx = tx + Math.sin(i * 2.5) * U * 12 * S;
      bloom(fx, (ty + fy * U * 82) * S, U * 6 * S, `rgba(${i % 2 ? 255 : 120},${i % 2 ? 120 : 210},120,${.22 * pTree})`);
    }
  }
  if(pMerry > 0) bloom(W * 0.5, U * 22 * S, U * 55 * S, `rgba(255,200,90,${.14 * pMerry})`);
}

/* ---------- Vòng lặp & điều khiển ---------- */
const DURATION = 19;
let elapsed = 0, paused = false, last = performance.now();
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
