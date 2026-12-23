/* ============================================================
   ASCII CHRISTMAS CAT 🐱🎄
   Hai lớp canvas: #scene (ký tự ASCII) + #glow (ánh sáng bloom)
   Vòng lặp 16s · 6 giai đoạn · Nền đêm đen tuyền #04070d
   ============================================================ */

const RAMP = " .'`^\",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$";
const EDGE = "/|-\\";

const view = document.getElementById("scene");
const vctx = view.getContext("2d");
const glow = document.getElementById("glow");
const gctx = glow.getContext("2d");

/* 2 buffer ẩn: off (cảnh màu) + edge (mặt nạ viền), supersampling SS = 2 */
const off  = document.createElement("canvas"), octx = off.getContext("2d", { willReadFrequently: true });
const edge = document.createElement("canvas"), ectx = edge.getContext("2d", { willReadFrequently: true });

let W = 0, H = 0, cols = 0, rows = 0, cw = 0, ch = 0;
let SW = 0, SH = 0, U = 0, AX = 1, DW = 0, SC = 1;
const SS = 2;
const DH = 170; // chiều cao không gian thiết kế theo đơn vị U

let elapsed = 0, paused = false, last = performance.now();
let outlineHead = null; // vị trí đốm sáng vàng (tọa độ thiết kế) truyền sang #glow

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeOutBack = t => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const lum = (r, g, b) => (0.299 * r + 0.587 * g + 0.114 * b) / 255;

/* Đơn vị U = SH / 170, mọi tọa độ nhân U; AX hiệu chỉnh tỉ lệ ô ký tự */
const X = v => v * U * AX;
const Y = v => v * U;
/* Map buffer (SW,SH) → màn hình (W,H) cho lớp #glow */
const toX = x => (x / SW) * W;
const toY = y => (y / SH) * H;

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

/* ---------- Mảng điểm đường cong Bézier cho đường viền chú mèo ---------- */
function pushBezier(pts, p0, p1, p2, p3, n, skipFirst = false){
  for(let i = skipFirst ? 1 : 0; i <= n; i++){
    const t = i / n, u = 1 - t;
    pts.push({
      x: u*u*u*p0[0] + 3*u*u*t*p1[0] + 3*u*t*t*p2[0] + t*t*t*p3[0],
      y: u*u*u*p0[1] + 3*u*u*t*p1[1] + 3*u*t*t*p2[1] + t*t*t*p3[1]
    });
  }
}
function buildCatOutline(){
  // TỈ LỆ CHIBI: đầu tròn LỚN, thân nhỏ gọn bên dưới
  const body = [];
  // Tai trái: chân ngoài → đỉnh → chân trong
  pushBezier(body, [-22,-12], [-26,-24], [-27,-36], [-24,-40], 10);
  pushBezier(body, [-24,-40], [-19,-33], [-12,-26], [-8,-24], 8, true);
  // Đỉnh đầu giữa 2 tai (tròn)
  pushBezier(body, [-8,-24], [-3,-28], [3,-28], [8,-24], 8, true);
  // Tai phải: chân trong → đỉnh → chân ngoài
  pushBezier(body, [8,-24], [12,-26], [19,-33], [24,-40], 8, true);
  pushBezier(body, [24,-40], [27,-36], [26,-24], [22,-12], 10, true);
  // Má phải tròn → cằm → nối vào thân
  pushBezier(body, [22,-12], [30,-2], [28,14], [16,24], 12, true);
  // Thân phải → đáy → thân trái (nhỏ gọn, hẹp hơn đầu)
  pushBezier(body, [16,24], [21,34], [20,50], [12,56], 10, true);
  pushBezier(body, [12,56], [5,59], [-5,59], [-12,56], 10, true);
  pushBezier(body, [-12,56], [-20,50], [-21,34], [-16,24], 10, true);
  // Má trái tròn → về tai trái
  pushBezier(body, [-16,24], [-28,14], [-30,-2], [-22,-12], 12, true);

  // Đuôi cong mềm mại (chỉ vẽ GĐ1, không đưa vào mặt nạ edge)
  const tail = [];
  pushBezier(tail, [14,52], [34,60], [46,44], [42,28], 14);
  pushBezier(tail, [42,28], [40,20], [33,18], [30,26], 10, true);

  return { body, tail, all: body.concat(tail) };
}
const OUTLINE = buildCatOutline();

function sceneAnchors(){
  const gap = 14 * SC;
  const total = (52 + 62) * SC + gap;
  const left = (DW - total) / 2 - 4 * SC; // lùi nhẹ sang trái để cây + hộp quà không cắt ở màn hình hẹp
  return {
    cx: left + 26 * SC, cy: 88,
    tx: left + 52 * SC + gap + 31 * SC, ty: 40
  };
}

function resize(){
  W = window.innerWidth; H = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  for(const c of [view, glow]){ c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
  vctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  gctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  ch = Math.max(5, Math.min(7, Math.round(Math.min(W, H) / 120)));
  cw = Math.max(3, Math.round(ch * 0.58));
  while((W / cw) * (H / ch) > 30000){ ch += 1; cw = Math.max(3, Math.round(ch * 0.58)); }
  cols = Math.ceil(W / cw); rows = Math.ceil(H / ch);
  SW = cols * SS; SH = rows * SS;
  off.width = edge.width = SW;
  off.height = edge.height = SH;

  U = SH / DH;
  AX = ch / cw;
  DW = SW / (U * AX); // ≈ 170 * W / H
  SC = clamp(DW / 150, 0.48, 1);
  renderFrame(elapsed);
}
window.addEventListener("resize", resize);

/* Biến đổi chung cho mèo: dịch tới (cx,cy) rồi scale SC (đúng U) */
function withCat(target, cx, cy, breathe, fn){
  target.save();
  target.translate(X(cx), Y(cy));
  target.scale(SC, SC);
  target.scale(1, breathe);
  fn(target);
  target.restore();
}

/* ---------- Giai đoạn 1 (0.0–2.6s): đốm sáng vàng vẽ theo viền Bézier ---------- */
function drawOutlineTrace(ctx, t, cx, cy){
  const p = smooth(0.0, 2.6, t);
  const all = OUTLINE.all;
  const count = Math.floor(p * all.length);
  outlineHead = null;
  if(count <= 0) return;

  const draw = (target, isEdge) => {
    target.save();
    target.strokeStyle = isEdge ? "#ffffff" : "#ffe082";
    target.fillStyle  = isEdge ? "#ffffff" : "#fff3c4";
    target.lineWidth  = Math.max(1, (isEdge ? 1.15 : 2.0) * U);
    target.lineCap = "round"; target.lineJoin = "round";
    withCat(target, cx, cy, 1, c => {
      c.beginPath();
      for(let i = 0; i < count; i++){
        const pt = all[i];
        // Nhấc bút ở đoạn bắt đầu đuôi để không kẻ đường chéo qua mặt mèo
        (i === 0 || i === OUTLINE.body.length) ? c.moveTo(X(pt.x), Y(pt.y)) : c.lineTo(X(pt.x), Y(pt.y));
      }
      c.stroke();
      // nét chấm ASCII rải dọc đường đã đi
      for(let i = 0; i < count; i += 2){
        dot(c, all[i].x, all[i].y, 0.9);
      }
      if(!isEdge){
        const h = all[Math.min(count, all.length - 1)];
        dot(c, h.x, h.y, 2.6); // đốm sáng vàng đầu vệt
      }
    });
    target.restore();
  };
  draw(ctx, false);
  draw(ectx, true);

  const h = all[Math.min(count, all.length - 1)];
  outlineHead = { x: cx + h.x * SC, y: cy + h.y * SC };
}

/* ---------- Giai đoạn 6 (12.6–16.0s): nháy mắt + giơ tay vẫy ---------- */
function blinkAmount(t){
  let b = 0;
  for(const c of [13.0, 14.7, 15.6]){
    const d = Math.abs(t - c);
    if(d < 0.16) b = Math.max(b, 1 - d / 0.16);
  }
  return b;
}
function armState(t){
  const up = smooth(12.6, 13.5, t);
  const osc = up * 0.26 * Math.sin((t - 13.5) * 7.5);
  const angle = 0.85 + (-0.75 - 0.85) * up + osc; // từ xuống → giơ lên sang phải vẫy
  const shx = 15, shy = 34, len = 22;
  return { shx, shy, tx: shx + Math.cos(angle) * len, ty: shy + Math.sin(angle) * len, up };
}

/* ---------- Giai đoạn 2 (2.5–5.0s): tô mèo mướp xám trắng ---------- */
function drawCat(ctx, t, cx, cy, pFill, pTraceDone){
  const breathe = 1 + 0.012 * Math.sin(t * 2.1);
  const eyeOpen = Math.max(0.08, 1 - 0.92 * blinkAmount(t));
  const arm = armState(t);

  // Giữ nét viền sắc gọn trên mặt nạ edge sau khi vẽ xong outline (chỉ thân, không tâm đuôi)
  if(pTraceDone > 0.001){
    ectx.save(); ectx.globalAlpha = pTraceDone * 0.8;
    withCat(ectx, cx, cy, breathe, c => {
      c.strokeStyle = "#ffffff"; c.lineWidth = Math.max(1, 1.0 * U);
      c.lineCap = "round"; c.lineJoin = "round";
      c.beginPath();
      for(let i = 0; i < OUTLINE.body.length; i++){
        const pt = OUTLINE.body[i];
        i ? c.lineTo(X(pt.x), Y(pt.y)) : c.moveTo(X(pt.x), Y(pt.y));
      }
      c.stroke();
      c.beginPath();
      c.moveTo(X(arm.shx), Y(arm.shy)); c.lineTo(X(arm.tx), Y(arm.ty)); c.stroke();
    });
    ectx.restore();
  }

  if(pFill <= 0.001) return;
  ctx.save(); ctx.globalAlpha = pFill;
  withCat(ctx, cx, cy, breathe, c => {
    // Bộ lông xám trắng: gradient CÓ HƯỚNG (sáng trên-trái → tối dưới-phải)
    // để thang RAMP tạo ra khối hình có chiều sâu, không phải mảng @ đặc
    const fur = c.createLinearGradient(X(-28), Y(-30), X(26), Y(56));
    fur.addColorStop(0, "#ffffff"); fur.addColorStop(0.35, "#efede9");
    fur.addColorStop(0.65, "#c2c2ca"); fur.addColorStop(1, "#848692");

    // Đuôi cong mềm mại (vẽ trước thân để nối tự nhiên)
    c.strokeStyle = "#b8b8c0"; c.lineWidth = X(8); c.lineCap = "round";
    c.beginPath();
    c.moveTo(X(14), Y(52));
    c.bezierCurveTo(X(34), Y(60), X(46), Y(44), X(42), Y(28));
    c.stroke();
    c.strokeStyle = "#7a7c88"; c.lineWidth = X(3);
    c.beginPath();
    c.moveTo(X(16), Y(52));
    c.bezierCurveTo(X(34), Y(58), X(44), Y(44), X(42), Y(28));
    c.stroke();

    // Thân ngồi NHỎ GỌN (rõ ràng nhỏ hơn đầu → tỉ lệ chibi dễ thương)
    c.fillStyle = fur;
    c.beginPath(); ell(c, 0, 40, 18, 18); c.fill();

    // Tai vểnh + lòng tai hồng (vẽ trước đầu để chân tai được che gọn)
    for(const s of [-1, 1]){
      c.fillStyle = fur;
      c.beginPath();
      c.moveTo(X(s * 22), Y(-12));
      c.quadraticCurveTo(X(s * 27), Y(-30), X(s * 24), Y(-40));
      c.quadraticCurveTo(X(s * 14), Y(-30), X(s * 8), Y(-24));
      c.closePath(); c.fill();
      c.fillStyle = "#f3a8be";
      c.beginPath();
      c.moveTo(X(s * 20), Y(-16)); c.lineTo(X(s * 23), Y(-35)); c.lineTo(X(s * 12), Y(-25));
      c.closePath(); c.fill();
    }

    // ĐẦU TRÒN TO (chibi)
    c.fillStyle = fur;
    c.beginPath(); ell(c, 0, 0, 28, 25); c.fill();

    // Vằn trán chữ M (mướp xám)
    c.strokeStyle = "#5f5f6c"; c.lineWidth = Math.max(1, 2.2 * U); c.lineCap = "round";
    c.beginPath();
    c.moveTo(X(-11), Y(-19)); c.lineTo(X(-7), Y(-12)); c.lineTo(X(0), Y(-17));
    c.lineTo(X(7), Y(-12)); c.lineTo(X(11), Y(-19));
    c.stroke();
    // Vằn má
    for(const s of [-1, 1]){
      c.lineWidth = Math.max(1, 1.3 * U);
      for(let i = 0; i < 2; i++){
        c.beginPath();
        c.moveTo(X(s * 18), Y(2 + i * 4)); c.lineTo(X(s * 25), Y(3 + i * 4));
        c.stroke();
      }
    }

    // Ngực trắng
    const chest = c.createRadialGradient(0, Y(30), 0, 0, Y(30), X(14));
    chest.addColorStop(0, "#ffffff"); chest.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = chest;
    c.beginPath(); ell(c, 0, 30, 12, 14); c.fill();

    // Mõm sáng (2 gò má nhô ra)
    const muzzle = c.createRadialGradient(0, Y(11), 0, 0, Y(11), X(15));
    muzzle.addColorStop(0, "#ffffff"); muzzle.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = muzzle;
    c.beginPath(); ell(c, 0, 11, 15, 10); c.fill();

    // Râu trắng dài mảnh
    c.strokeStyle = "rgba(255,255,255,.95)"; c.lineWidth = Math.max(1, 0.9 * U);
    for(const s of [-1, 1]) for(let i = -1; i <= 1; i++){
      c.beginPath();
      c.moveTo(X(s * 8), Y(11 + i * 1.6)); c.lineTo(X(s * 30), Y(8 + i * 6));
      c.stroke();
    }

    // Mũi hồng + miệng ω nhỏ
    c.fillStyle = "#f28aa6";
    c.beginPath();
    c.moveTo(X(-3.4), Y(7)); c.lineTo(X(3.4), Y(7)); c.lineTo(X(0), Y(11));
    c.closePath(); c.fill();
    c.strokeStyle = "#9a7a84"; c.lineWidth = Math.max(1, 0.8 * U);
    c.beginPath();
    c.moveTo(X(0), Y(11)); c.quadraticCurveTo(X(-3.5), Y(15), X(-6), Y(12));
    c.moveTo(X(0), Y(11)); c.quadraticCurveTo(X(3.5), Y(15), X(6), Y(12));
    c.stroke();

    // Mắt xanh ngọc LỚN, có viền tối & đốm sáng → biểu cảm rõ
    for(const s of [-1, 1]){
      const ex = s * 12, ey = -3;
      c.fillStyle = "#16362c";
      c.beginPath(); ell(c, ex, ey, 6.2, 6.8 * eyeOpen); c.fill();
      c.fillStyle = "#63f5ad";
      c.beginPath(); ell(c, ex, ey, 5.1, 5.7 * eyeOpen); c.fill();
      c.fillStyle = "#092c1e";
      c.beginPath(); ell(c, ex, ey, 1.7, 4.3 * eyeOpen); c.fill();
      c.fillStyle = "#ffffff";
      if(eyeOpen > 0.3) dot(c, ex - 1.7, ey - 2.0, 1.5);
    }

    // Nơ đỏ dưới cằm (2 cánh + nút giữa)
    c.fillStyle = "#e5324f";
    c.beginPath();
    c.moveTo(X(-1), Y(24)); c.lineTo(X(-14), Y(19)); c.lineTo(X(-14), Y(30)); c.closePath(); c.fill();
    c.beginPath();
    c.moveTo(X(1), Y(24)); c.lineTo(X(14), Y(19)); c.lineTo(X(14), Y(30)); c.closePath(); c.fill();
    c.fillStyle = "#ff7a92";
    c.beginPath(); ell(c, 0, 24, 4, 4); c.fill();

    // Cánh tay trước (giơ lên vẫy ở GĐ6)
    c.strokeStyle = "#dcdce2"; c.lineWidth = X(7); c.lineCap = "round";
    c.beginPath(); c.moveTo(X(arm.shx), Y(arm.shy)); c.lineTo(X(arm.tx), Y(arm.ty)); c.stroke();
    c.fillStyle = "#ffffff";
    c.beginPath(); ell(c, arm.tx, arm.ty, 4.2, 4.2); c.fill();
  });
  ctx.restore();
}

/* ---------- Giai đoạn 3 (4.8–7.6s): phố đêm, sao, cây thông 4 tầng, tuyết ---------- */
function drawStars(ctx, t, p){
  if(p <= 0.001) return;
  ctx.save(); ctx.globalAlpha = p;
  for(let i = 0; i < 20; i++){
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
  const base = DH - 6;
  let i = 0;
  for(let x = 8; x < DW - 14; ){
    const s = i * 17.13;
    const rnd = k => (((Math.sin(s * k) * 43758.5453) % 1) + 1) % 1;
    const w = 15 + rnd(1) * 10, h = 17 + rnd(2.3) * 16, roof = 7 + rnd(3.1) * 5;
    const top = base - h;
    ctx.fillStyle = "#182438";
    ctx.fillRect(X(x), Y(top), X(w), Y(h));
    ctx.beginPath();
    ctx.moveTo(X(x - 1.4), Y(top)); ctx.lineTo(X(x + w / 2), Y(top - roof));
    ctx.lineTo(X(x + w + 1.4), Y(top)); ctx.closePath();
    ctx.fillStyle = "#22314a"; ctx.fill();
    for(let r = 0; r < 2; r++) for(let c = 0; c < 2; c++){
      if(((i * 7 + r * 3 + c * 5) % 5) === 0) continue;
      const tw = 0.72 + 0.28 * Math.sin(t * 2 + i * 1.3 + r * 2.1 + c);
      const wx = x + w * (0.20 + c * 0.38), wy = top + h * (0.24 + r * 0.34);
      ctx.fillStyle = `rgba(255,210,120,${0.62 + 0.38 * tw})`;
      ctx.fillRect(X(wx), Y(wy), X(2.6), Y(3.2));
    }
    x += w + 1.6; i++;
  }
  ctx.restore();
}
function drawTree(ctx, t, p, tx, ty){
  if(p <= 0.001) return;
  const grow = smooth(0, 1, p);
  ctx.save();
  ctx.translate(X(tx), Y(ty)); ctx.scale(SC, SC); ctx.translate(-X(tx), -Y(ty));
  ctx.globalAlpha = grow;
  const th = 92, tw = 30;

  ctx.fillStyle = "#5b3b26";
  ctx.fillRect(X(tx - 2.4), Y(ty + th * 0.82), X(4.8), Y(12 * grow));

  // Cây thông CAO 4 TẦNG
  for(let k = 0; k < 4; k++){
    const top = ty + k * th * 0.20, bot = top + th * 0.36, half = tw * (0.28 + k * 0.24);
    const gr = ctx.createLinearGradient(X(tx - half), Y(top), X(tx + half), Y(bot));
    gr.addColorStop(0, "#1c6b3e"); gr.addColorStop(0.5, "#2d8c52"); gr.addColorStop(1, "#104429");
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.moveTo(X(tx), Y(top)); ctx.lineTo(X(tx - half), Y(bot)); ctx.lineTo(X(tx + half), Y(bot));
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(235,248,255,.75)"; ctx.lineWidth = Math.max(1, 0.9 * U);
    ctx.beginPath();
    ctx.moveTo(X(tx - half * 0.8), Y(bot - 1.5));
    ctx.quadraticCurveTo(X(tx), Y(bot + 1.4), X(tx + half * 0.8), Y(bot - 1.5));
    ctx.stroke();
  }

  // Dây đèn đỏ / vàng / xanh nhấp nháy
  const decor = ["#ff4d6d", "#ffd24a", "#5ee7a0", "#ff9ec4", "#ffe07a", "#5ec9f2"];
  for(let i = 0; i < 20; i++){
    const fy = 0.08 + (i / 20) * 0.78;
    const spread = tw * (0.10 + fy * 0.82);
    const fx = tx + Math.sin(i * 2.5 + 0.6) * spread * 0.72;
    const twk = 0.4 + 0.6 * Math.sin(t * 3.6 + i * 1.7);
    ctx.fillStyle = decor[i % decor.length];
    ctx.globalAlpha = grow * (0.45 + 0.55 * twk);
    dot(ctx, fx, ty + fy * th, i % 3 === 0 ? 1.7 : 1.2);
  }

  // Ngôi sao vàng phát sáng trên đỉnh
  ctx.globalAlpha = grow;
  star(ctx, X(tx), Y(ty - 2), 5.8 * U, 2.5 * U, "#fff3b0");

  // Hộp quà dưới chân cây (3 hộp, nơ chữ thập + nơ búi trên đỉnh để nổi rõ dạng ASCII)
  const baseY = ty + th * 0.98;
  const gifts = [
    [tx - 23, baseY - 13, 14, 13, "#d62848", "#ffe27a"], // đỏ + nơ vàng
    [tx + 8,  baseY - 14, 14, 14, "#2a7fb8", "#ffd24a"], // xanh dương + nơ vàng
    [tx - 6,  baseY - 10, 12, 10, "#e6a526", "#fff6d8"]  // vàng + nơ trắng
  ];
  for(const [gx, gy, gw, gh, body, rib] of gifts){
    ctx.fillStyle = body;
    ctx.fillRect(X(gx), Y(gy), X(gw), Y(gh));
    // Viền sáng mỏng để hộp tách khỏi nền tối và nhau
    ctx.strokeStyle = "rgba(255,248,225,.65)"; ctx.lineWidth = Math.max(1, 0.7 * U);
    ctx.strokeRect(X(gx), Y(gy), X(gw), Y(gh));
    // Nơ chữ thập
    ctx.fillStyle = rib;
    ctx.fillRect(X(gx + gw * 0.40), Y(gy), X(gw * 0.20), Y(gh));
    ctx.fillRect(X(gx), Y(gy + gh * 0.38), X(gw), Y(gh * 0.20));
    // Nơ búi 2 cánh ở đỉnh hộp
    const bx = gx + gw * 0.5, by = gy;
    ctx.beginPath();
    ctx.ellipse(X(bx - 2.4), Y(by - 1.6), X(2.4), Y(1.7), 0, 0, 6.283);
    ctx.ellipse(X(bx + 2.4), Y(by - 1.6), X(2.4), Y(1.7), 0, 0, 6.283);
    ctx.fill();
  }
  ctx.restore();
}
function drawSnow(ctx, t, p){
  if(p <= 0.001) return;
  ctx.save(); ctx.globalAlpha = p * 0.9;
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

/* ---------- Giai đoạn 4 & 6: bong bóng thoại (vẽ sắc nét lên #scene) ---------- */
/* #scene dùng tọa độ màn hình (W,H): toX(X(v)) === toY(Y(v)) === v * H / DH */
const SU = () => H / DH;
function drawBubble(ctx, t, cx, cy){
  const p1 = smooth(7.6, 8.15, t);
  const p2 = smooth(12.6, 13.15, t);
  if(p2 <= 0.001 && p1 <= 0.001) return;
  const second = t >= 12.6;
  const label = second ? "merry meowmas!" : "meow!";
  const pop = second ? easeOutBack(p2) : easeOutBack(p1);
  const u = SU();
  ctx.save();
  ctx.font = `700 ${5.6 * u}px "Segoe UI", sans-serif`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const bw = ctx.measureText(label).width + 11 * u, bh = 12 * u;
  // Đặt bong bóng bên trên-đầu mèo, kẹp trong khung để không cắt ở màn hình hẹp
  const bx = clamp((cx + 34 * SC) * u, bw / 2 + 8, W - bw / 2 - 8);
  const by = (cy - 34 * SC) * u;
  ctx.globalAlpha = clamp(pop, 0, 1);
  ctx.translate(bx, by);
  ctx.scale(clamp(pop, 0.01, 1.3), clamp(pop, 0.01, 1.3));
  ctx.fillStyle = "#ffffff";
  roundRectBuf(ctx, -bw / 2, -bh / 2, bw, bh, bh / 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-bw * 0.24, bh * 0.40); ctx.lineTo(-bw * 0.44, bh * 0.92);
  ctx.lineTo(-bw * 0.02, bh * 0.45); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#5c1d3b";
  ctx.fillText(label, 0, 0);
  ctx.restore();
}

/* ---------- Giai đoạn 5 (9.8–12.2s): "Merry" rồi "Christmas" dạng ASCII art ---------- */
/* Vẽ vào buffer off để đi qua RAMP/EDGE → chữ được tạo bởi ký tự ASCII,
   vẫn giữ dáng serif in nghiêng màu vàng ấm, đồng nhất với toàn bộ thiệp */
function drawTitle(ctx, t){
  // Kích thước tính bằng pixel buffer: đủ lớn (~14–16 hàng ký tự) để đọc rõ dạng ASCII
  const F = Math.min(20, (SW - X(10) - 12 * U * AX) / (9 * 0.66 * AX));
  const draw = (label, y, p) => {
    if(p <= 0.001) return;
    const float = (1 - p) * 4;
    ctx.save(); ctx.globalAlpha = p;
    ctx.translate(X(10), Y(y + float));
    ctx.scale(AX, 1); // bù co giãn glyph do ô ký tự
    ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.font = `italic 900 ${F}px Georgia, "Times New Roman", serif`;
    ctx.fillStyle = "#fff3c4"; ctx.fillText(label, 0, 0); // tương phản cao → ký tự đậm rõ
    ctx.restore();
  };
  draw("Merry", 16, smooth(9.8, 11.0, t));
  draw("Christmas", 38, smooth(11.0, 12.2, t));
}

/* ---------- Vẽ cảnh màu vào off + mặt nạ viền edge ---------- */
function paintScene(t){
  const { cx, cy, tx, ty } = sceneAnchors();
  const pBg    = smooth(4.8, 7.6, t);
  const pFill  = smooth(2.5, 5.0, t);
  const pTrace = smooth(2.6, 3.0, t);

  drawStars(octx, t, pBg);
  drawTown(octx, t, pBg);
  drawTree(octx, t, pBg, tx, ty);
  drawOutlineTrace(octx, t, cx, cy);
  drawCat(octx, t, cx, cy, pFill, pTrace);
  drawTitle(octx, t);
  drawSnow(octx, t, pBg);
}

/* ---------- Lớp #glow: bloom map chuẩn bằng toX / toY ---------- */
function renderGlow(t){
  const gUnit = H / DH;
  const bloom = (dx, dy, r, col) => {
    const x = toX(X(dx)), y = toY(Y(dy)), rad = r * gUnit;
    const gr = gctx.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, col); gr.addColorStop(1, "rgba(0,0,0,0)");
    gctx.fillStyle = gr; gctx.beginPath(); gctx.arc(x, y, rad, 0, 6.283); gctx.fill();
  };
  const { cx, cy, tx, ty } = sceneAnchors();
  const pFill = smooth(2.5, 5.0, t), pBg = smooth(4.8, 7.6, t);
  const pMerry = smooth(9.8, 11.0, t), pXmas = smooth(11.0, 12.2, t);

  // Đốm sáng vàng đầu vệt vẽ viền (GĐ1)
  if(outlineHead && t < 2.75){
    bloom(outlineHead.x, outlineHead.y, 14, "rgba(255,215,110,.75)");
  }
  // Ánh mắt xanh ngọc (GĐ2+)
  if(pFill > 0){
    const boost = 0.35 + 0.22 * blinkAmount(t);
    bloom(cx - 12 * SC, cy - 3 * SC, 12 * SC, `rgba(94,240,168,${boost * pFill})`);
    bloom(cx + 12 * SC, cy - 3 * SC, 12 * SC, `rgba(94,240,168,${boost * pFill})`);
  }
  // Ngôi sao & dây đèn cây thông (GĐ3+)
  if(pBg > 0){
    const sg = 0.7 + 0.3 * Math.sin(t * 4.2);
    bloom(tx, ty - 2 * SC, 20 * SC, `rgba(255,220,110,${0.6 * pBg * sg})`);
    for(let i = 0; i < 6; i++){
      const fy = 0.18 + i * 0.11, fx = tx + Math.sin(i * 2.5) * 11 * SC;
      bloom(fx, ty + fy * 92 * SC, 6 * SC, `rgba(${i % 2 ? 255 : 94},${i % 2 ? 110 : 220},140,${0.28 * pBg})`);
    }
  }
  // Chữ Merry / Christmas (GĐ5+)
  if(pMerry > 0) bloom(28, 18, 30, `rgba(255,205,95,${0.22 * pMerry})`);
  if(pXmas > 0)  bloom(42, 31, 34, `rgba(255,205,95,${0.22 * pXmas})`);
}

/* ---------- Chuyển cảnh sang ASCII + vẽ bloom ---------- */
function renderFrame(t){
  // BẮT BUỘC: clearRect cả 4 context ở đầu mỗi frame
  octx.clearRect(0, 0, SW, SH);
  ectx.clearRect(0, 0, SW, SH);
  vctx.clearRect(0, 0, W, H);
  gctx.clearRect(0, 0, W, H);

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

  vctx.font = `bold ${ch * 1.15}px "Courier New", monospace`;
  vctx.textAlign = "center"; vctx.textBaseline = "middle";
  for(let j = 0; j < rows; j++) for(let i = 0; i < cols; i++){
    const k = j * cols + i, l = L[k];
    let c;
    if(E[k] > 0.55){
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

  // Bong bóng thoại vẽ sắc nét lên #scene (chữ Merry/Christmas đã đi qua ASCII ở paintScene)
  const { cx, cy } = sceneAnchors();
  drawBubble(vctx, t, cx, cy);

  renderGlow(t);
}

/* ---------- Vòng lặp & điều khiển ---------- */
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
