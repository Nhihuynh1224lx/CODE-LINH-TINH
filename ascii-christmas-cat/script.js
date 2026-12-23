/* ============================================================
   ASCII CHRISTMAS CAT 🐱🎄
   Hoàn thiện từ ý tưởng shader "ASCII Christmas Cat"
   của Codewithayansh (Facebook Reels).

   Ý tưởng gốc trong reel:
     const RAMP = " .:-=+*#%@";
     const EDGE = "/|-\\";
     vec3  c    = cellColor(cell);       // màu cảnh tại ô
     float L    = lum(c);                // độ sáng
     if (g > 0.18 && L > 0.04)           // cạnh -> ký tự viền
          idx = EDGE_0 + dir;
     else idx = floor(L * 1.3 * (RAMP_N - 1.0));  // nền -> ký tự độ sáng
     outColor = vec4(col * mask, 1.0);

   Bản này dựng lại bằng Canvas 2D để chạy mượt trên mọi máy
   (kể cả smartphone) mà không cần WebGL / texture atlas.
   ============================================================ */

const RAMP = " .:-=+*#%@";        // bậc thang độ sáng (tối -> sáng)
const EDGE = "/|-\\";             // ký tự viền theo hướng cạnh

const view   = document.getElementById("scene");
const vctx   = view.getContext("2d");
const off    = document.createElement("canvas");   // buffer cảnh gốc
const octx   = off.getContext("2d", { willReadFrequently: true });

let W = 0, H = 0;          // kích thước viewport (CSS px)
let cols = 0, rows = 0;    // số ô ASCII
let cw = 0, ch = 0;        // kích thước 1 ô
let SS = 2;                // supersample của buffer cảnh
let SW = 0, SH = 0;

function resize(){
  W = window.innerWidth;
  H = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  view.width  = Math.round(W * dpr);
  view.height = Math.round(H * dpr);
  vctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Chọn kích thước ô cho nhỏ gọn, nét trên cả mobile lẫn desktop
  ch = Math.max(8, Math.min(13, Math.round(Math.min(W, H) / 62)));
  cw = Math.round(ch * 0.62);
  cols = Math.ceil(W / cw);
  rows = Math.ceil(H / ch);

  SW = cols * SS;
  SH = rows * SS;
  off.width  = SW;
  off.height = SH;
  renderFrame(elapsed);
}
window.addEventListener("resize", resize);

/* ---------- Tiện ích làm mượt ---------- */
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const lum = (r, g, b) => (0.299 * r + 0.587 * g + 0.114 * b) / 255;

/* ---------- Vẽ cảnh gốc (cellColor) ---------- */
function paintScene(t){
  const ctx = octx;
  ctx.clearRect(0, 0, SW, SH);
  ctx.fillStyle = "#050608";
  ctx.fillRect(0, 0, SW, SH);

  // Tỉ lệ chung dựa trên chiều cao để mèo/cây luôn cân đối
  const U = SH / 178;                 // 1 đơn vị ảo = U px buffer
  const vw = SW / U;                  // chiều ngang tính theo đơn vị ảo
  const cx = vw * 0.44;               // tâm mèo (lệch trái một chút)
  const cy = 88;                      // tâm đầu mèo (đơn vị ảo)

  // Tiến trình các giai đoạn theo đúng trình tự reel
  const pOutline = smooth(0.4, 2.4, t);              // 1. đường viền mèo
  const pFill    = smooth(2.0, 5.0, t);              // 2. lấp đầy thân mèo
  const pEyes    = smooth(5.2, 7.2, t);              // 3. mắt xanh sáng lên
  const pTree    = smooth(7.4, 10.4, t);             // 4. cây thông + sao
  const pMerry   = smooth(10.6, 12.8, t);            // 5. MERRY CHRISTMAS
  const pMeow    = smooth(6.6, 7.4, t) * (1 - smooth(10.3, 10.9, t));
  const pMeow2   = smooth(11.8, 12.6, t);

  /* --- Nền phòng ấm: ô cửa sổ, chùm sáng mờ --- */
  const room = 0.35 + 0.25 * pFill + 0.25 * pTree;
  ctx.save();
  // Khung cửa sổ bên trái
  ctx.strokeStyle = `rgba(70, 82, 96, ${0.30 * room})`;
  ctx.lineWidth = Math.max(1, U * 0.7);
  ctx.strokeRect(U * 6, U * 24, U * 30, U * 46);
  ctx.beginPath();
  ctx.moveTo(U * 21, U * 24); ctx.lineTo(U * 21, U * 70);
  ctx.moveTo(U * 6,  U * 47); ctx.lineTo(U * 36, U * 47);
  ctx.stroke();
  // Bokeh ấm
  const bokeh = [
    [vw * 0.14, U * 118, U * 7, "rgba(255,170,80,.22)"],
    [vw * 0.24, U * 122, U * 5, "rgba(255,120,90,.18)"],
    [vw * 0.82, U * 128, U * 6, "rgba(255,150,90,.20)"],
    [vw * 0.10, U * 40,  U * 4, "rgba(255,210,120,.25)"]
  ];
  for(const [bx, by, br, col] of bokeh){
    const gr = ctx.createRadialGradient(bx, by, 0, bx, by, br);
    gr.addColorStop(0, col); gr.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.arc(bx, by, br, 0, 6.283); ctx.fill();
  }
  ctx.restore();

  /* --- Cây thông Giáng sinh (bên phải) --- */
  if(pTree > 0.001){
    const tx = vw * 0.80, ty = U * 62, th = U * 82, tw = U * 30;
    ctx.save();
    ctx.globalAlpha = pTree;
    // 3 tầng lá thông
    for(let k = 0; k < 3; k++){
      const top = ty + k * th * 0.24;
      const bot = top + th * 0.44;
      const half = tw * (0.42 + k * 0.29);
      const gr = ctx.createLinearGradient(tx - half, top, tx + half, bot);
      gr.addColorStop(0, "#1e6b3a"); gr.addColorStop(0.5, "#2f9b52"); gr.addColorStop(1, "#124a28");
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.moveTo(tx, top);
      ctx.lineTo(tx - half, bot);
      ctx.lineTo(tx + half, bot);
      ctx.closePath(); ctx.fill();
    }
    // Thân cây
    ctx.fillStyle = "#5a3a22";
    ctx.fillRect(tx - U * 2.5, ty + th * 0.78, U * 5, U * 16);
    // Đèn nhấp nháy trên cây
    const lights = ["#ff4d6d", "#ffd24a", "#5ec9f2", "#ff9ec4", "#ffd24a", "#7fd1b9"];
    for(let i = 0; i < 12; i++){
      const fy = 0.12 + (i / 12) * 0.72;
      const spread = tw * (0.12 + fy * 0.72);
      const fx = tx + Math.sin(i * 2.3) * spread * 0.72;
      const py = ty + fy * th;
      const twk = 0.45 + 0.55 * Math.sin(t * 3.2 + i * 1.7);
      ctx.fillStyle = lights[i % lights.length];
      ctx.globalAlpha = pTree * (0.35 + 0.65 * twk);
      ctx.beginPath(); ctx.arc(fx, py, U * 1.5, 0, 6.283); ctx.fill();
    }
    // Ngôi sao trên đỉnh
    const starGlow = 0.6 + 0.4 * Math.sin(t * 4);
    ctx.globalAlpha = pTree;
    const sg = ctx.createRadialGradient(tx, ty - U * 2, 0, tx, ty - U * 2, U * 12);
    sg.addColorStop(0, `rgba(255,230,120,${0.75 * starGlow})`);
    sg.addColorStop(1, "rgba(255,230,120,0)");
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.arc(tx, ty - U * 2, U * 12, 0, 6.283); ctx.fill();
    drawStar(ctx, tx, ty - U * 2, U * 5, U * 2.2, "#fff3b0");
    ctx.restore();
  }

  /* --- Chú mèo --- */
  drawCat(ctx, cx, cy, U, t, pOutline, pFill, pEyes);

  /* --- Dòng MERRY CHRISTMAS vàng phát sáng --- */
  if(pMerry > 0.001){
    ctx.save();
    ctx.globalAlpha = pMerry;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `900 ${U * 13}px Georgia, "Times New Roman", serif`;
    ctx.fillStyle = "#ffe07a";
    // Vẽ dày thêm (stroke) để chữ đọc rõ dù lưới ASCII thô
    ctx.strokeStyle = "#ffbe40";
    ctx.lineWidth = U * 2.2;
    ctx.strokeText("MERRY", vw * 0.44, U * 18);
    ctx.fillText("MERRY", vw * 0.44, U * 18);
    ctx.strokeText("CHRISTMAS", vw * 0.44, U * 31);
    ctx.fillText("CHRISTMAS", vw * 0.44, U * 31);
    ctx.restore();
  }

  /* --- Bong bóng thoại "meow!" / "merry meowmas!" --- */
  const bubble = pMeow > pMeow2 ? ["meow!", pMeow] : ["merry meowmas!", pMeow2];
  if(bubble[1] > 0.001){
    ctx.save();
    ctx.globalAlpha = bubble[1];
    const bx = cx + U * 44, by = cy - U * 22;
    const label = bubble[0];
    ctx.font = `700 ${U * 6.5}px "Segoe UI", sans-serif`;
    const tw = ctx.measureText(label).width + U * 10;
    const bh = U * 12;
    ctx.fillStyle = "#ffffff";
    roundRect(ctx, bx - tw / 2, by - bh / 2, tw, bh, bh / 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(bx - tw * 0.25, by + bh * 0.4);
    ctx.lineTo(bx - tw * 0.42, by + bh * 0.85);
    ctx.lineTo(bx - tw * 0.05, by + bh * 0.45);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#2a1b24";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(label, bx, by);
    ctx.restore();
  }

  /* --- Ánh sáng di chuyển (con trỏ phát hiện trong reel) --- */
  const orbX = vw * (0.2 + 0.6 * (0.5 + 0.5 * Math.sin(t * 0.7)));
  const orbY = U * (40 + 60 * (0.5 + 0.5 * Math.cos(t * 0.9)));
  const orb = ctx.createRadialGradient(orbX, orbY, 0, orbX, orbY, U * 10);
  orb.addColorStop(0, "rgba(255,225,150,.55)");
  orb.addColorStop(1, "rgba(255,225,150,0)");
  ctx.fillStyle = orb;
  ctx.beginPath(); ctx.arc(orbX, orbY, U * 10, 0, 6.283); ctx.fill();
}

function drawCat(ctx, cx, cy, U, t, pOutline, pFill, pEyes){
  const breathe = 1 + 0.012 * Math.sin(t * 2.2);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, breathe);

  // Khung đầu + tai + thân (đường viền)
  const headRx = U * 28, headRy = U * 25;
  const bodyRx = U * 24, bodyRy = U * 30;
  const bodyCy = U * 40;

  const catOutline = () => {
    // Tai trái
    ctx.beginPath();
    ctx.moveTo(-U * 20, -U * 12);
    ctx.quadraticCurveTo(-U * 26, -U * 34, -U * 18, -U * 36);
    ctx.quadraticCurveTo(-U * 8,  -U * 32, -U * 6,  -U * 20);
    ctx.closePath(); ctx.stroke();
    // Tai phải
    ctx.beginPath();
    ctx.moveTo(U * 20, -U * 12);
    ctx.quadraticCurveTo(U * 26, -U * 34, U * 18, -U * 36);
    ctx.quadraticCurveTo(U * 8,  -U * 32, U * 6,  -U * 20);
    ctx.closePath(); ctx.stroke();
    // Đầu
    ctx.beginPath(); ctx.ellipse(0, 0, headRx, headRy, 0, 0, 6.283); ctx.stroke();
    // Thân
    ctx.beginPath(); ctx.ellipse(0, bodyCy, bodyRx, bodyRy, 0, 0, 6.283); ctx.stroke();
    // Đuôi
    ctx.beginPath();
    ctx.moveTo(U * 20, bodyCy + U * 22);
    ctx.bezierCurveTo(U * 48, bodyCy + U * 34, U * 52, bodyCy - U * 4, U * 34, bodyCy - U * 2);
    ctx.stroke();
  };

  // 1) Đường viền hiện trước
  if(pOutline > 0.001){
    ctx.save();
    ctx.globalAlpha = pOutline;
    ctx.strokeStyle = "#f2e9ef";
    ctx.lineWidth = Math.max(1, U * 1.6);
    ctx.lineCap = "round";
    catOutline();
    ctx.restore();
  }

  // 2) Lấp đầy thân + đầu bằng gradient sáng (để RAMP lên ký tự)
  if(pFill > 0.001){
    ctx.save();
    ctx.globalAlpha = pFill;
    const fur = ctx.createRadialGradient(-U * 4, -U * 6, U * 2, 0, bodyCy * 0.4, U * 62);
    fur.addColorStop(0, "#f6eef2");
    fur.addColorStop(0.55, "#c9b6c1");
    fur.addColorStop(1, "#5a4a54");
    ctx.fillStyle = fur;
    // Tai
    ctx.beginPath();
    ctx.moveTo(-U * 20, -U * 12);
    ctx.quadraticCurveTo(-U * 26, -U * 34, -U * 18, -U * 36);
    ctx.quadraticCurveTo(-U * 8, -U * 32, -U * 6, -U * 20);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(U * 20, -U * 12);
    ctx.quadraticCurveTo(U * 26, -U * 34, U * 18, -U * 36);
    ctx.quadraticCurveTo(U * 8, -U * 32, U * 6, -U * 20);
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, 0, headRx, headRy, 0, 0, 6.283); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, bodyCy, bodyRx, bodyRy, 0, 0, 6.283); ctx.fill();
    // Mõm sáng hơn
    const muzzle = ctx.createRadialGradient(0, U * 10, 0, 0, U * 10, U * 16);
    muzzle.addColorStop(0, "#fff7fa"); muzzle.addColorStop(1, "rgba(255,247,250,0)");
    ctx.fillStyle = muzzle;
    ctx.beginPath(); ctx.arc(0, U * 10, U * 16, 0, 6.283); ctx.fill();
    // Râu
    ctx.strokeStyle = "rgba(235,220,230,.65)";
    ctx.lineWidth = Math.max(1, U * 0.9);
    for(const s of [-1, 1]){
      for(let i = -1; i <= 1; i++){
        ctx.beginPath();
        ctx.moveTo(s * U * 10, U * 9 + i * U * 2.5);
        ctx.lineTo(s * U * 26, U * 6 + i * U * 6);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // 3) Mắt xanh sáng lên (có chớp)
  if(pEyes > 0.001){
    const blink = (Math.sin(t * 1.1) > 0.985) ? 0.15 : 1;   // chớp nhẹ
    ctx.save();
    ctx.globalAlpha = pEyes;
    for(const s of [-1, 1]){
      const ex = s * U * 11, ey = -U * 4;
      const g = ctx.createRadialGradient(ex, ey, 0, ex, ey, U * 9);
      g.addColorStop(0, "rgba(120,255,150,.95)");
      g.addColorStop(0.5, "rgba(40,190,90,.7)");
      g.addColorStop(1, "rgba(40,190,90,0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(ex, ey, U * 9, 0, 6.283); ctx.fill();
      ctx.fillStyle = "#7dff9e";
      ctx.beginPath(); ctx.ellipse(ex, ey, U * 4.2, U * 4.6 * blink, 0, 0, 6.283); ctx.fill();
      ctx.fillStyle = "#103018";
      ctx.beginPath(); ctx.ellipse(ex, ey, U * 1.5, U * 3.2 * blink, 0, 0, 6.283); ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(ex - U * 1.3, ey - U * 1.5, U * 1.1, 0, 6.283); ctx.fill();
    }
    // Mũi hồng
    ctx.fillStyle = "#ff6b93";
    ctx.beginPath();
    ctx.moveTo(-U * 3.5, U * 7); ctx.lineTo(U * 3.5, U * 7); ctx.lineTo(0, U * 11);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function drawStar(ctx, x, y, R, r, color){
  ctx.save(); ctx.fillStyle = color; ctx.beginPath();
  for(let i = 0; i < 10; i++){
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const rad = i % 2 ? r : R;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath(); ctx.fill(); ctx.restore();
}
function roundRect(ctx, x, y, w, h, r){
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/* ---------- Chuyển cảnh sang ASCII ---------- */
function renderFrame(t){
  paintScene(t);
  const img = octx.getImageData(0, 0, SW, SH).data;

  // Lấy độ sáng trung bình mỗi ô
  const L = new Float32Array(cols * rows);
  const R = new Uint8Array(cols * rows);
  const G = new Uint8Array(cols * rows);
  const B = new Uint8Array(cols * rows);
  const RAMP_N = RAMP.length;

  for(let j = 0; j < rows; j++){
    for(let i = 0; i < cols; i++){
      let sr = 0, sg = 0, sb = 0, n = 0;
      for(let dy = 0; dy < SS; dy++){
        for(let dx = 0; dx < SS; dx++){
          const x = i * SS + dx, y = j * SS + dy;
          if(x >= SW || y >= SH) continue;
          const p = (y * SW + x) * 4;
          sr += img[p]; sg += img[p + 1]; sb += img[p + 2]; n++;
        }
      }
      const k = j * cols + i;
      R[k] = sr / n; G[k] = sg / n; B[k] = sb / n;
      L[k] = lum(R[k], G[k], B[k]);
    }
  }

  // Vẽ ký tự lên canvas hiển thị
  vctx.fillStyle = "#050608";
  vctx.fillRect(0, 0, W, H);
  vctx.font = `bold ${ch * 1.08}px "Courier New", monospace`;
  vctx.textAlign = "center";
  vctx.textBaseline = "middle";

  for(let j = 0; j < rows; j++){
    for(let i = 0; i < cols; i++){
      const k = j * cols + i;
      const l = L[k];
      if(l < 0.035) continue;                 // nền đen -> bỏ qua

      // Gradient (độ mạnh cạnh + hướng)
      const lL = i > 0 ? L[k - 1] : l;
      const lR = i < cols - 1 ? L[k + 1] : l;
      const lU = j > 0 ? L[k - cols] : l;
      const lD = j < rows - 1 ? L[k + cols] : l;
      const gx = lR - lL, gy = lD - lU;
      const g = Math.hypot(gx, gy);

      let chChar;
      if(g > 0.24 && l > 0.04){
        // Chọn ký tự viền theo hướng cạnh
        const ang = Math.atan2(gy, gx);
        let dir = Math.floor(((ang + Math.PI) / Math.PI) * 4) % 4;
        chChar = EDGE[dir];
      }else{
        const idx = Math.floor(l * 1.3 * (RAMP_N - 1));
        chChar = RAMP[clamp(idx, 0, RAMP_N - 1)];
      }
      if(chChar === " ") continue;

      // Tăng nhẹ độ sáng để ký tự nổi trên nền đen
      const boost = Math.min(1.35, 0.75 + l * 0.8);
      const r = Math.min(255, R[k] * boost) | 0;
      const gg = Math.min(255, G[k] * boost) | 0;
      const b = Math.min(255, B[k] * boost) | 0;
      vctx.fillStyle = `rgb(${r},${gg},${b})`;
      vctx.fillText(chChar, i * cw + cw / 2, j * ch + ch / 2);
    }
  }
}

/* ---------- Vòng lặp thời gian ---------- */
const DURATION = 15.5;      // tổng thời gian 1 lần chạy (giây)
let elapsed = 0, paused = false, last = performance.now();

function loop(now){
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if(!paused){
    elapsed += dt;
    if(elapsed > DURATION) elapsed = 0;   // lặp lại để xem lại hiệu ứng
    renderFrame(elapsed);
  }
  requestAnimationFrame(loop);
}

document.getElementById("replayBtn").addEventListener("click", () => {
  elapsed = 0; paused = false;
  document.getElementById("pauseBtn").textContent = "⏸ Tạm dừng";
  renderFrame(0);
});
document.getElementById("pauseBtn").addEventListener("click", (e) => {
  paused = !paused;
  e.currentTarget.textContent = paused ? "▶ Tiếp tục" : "⏸ Tạm dừng";
});

resize();
requestAnimationFrame(loop);
