/* ============================================================
   KOH NOREA BRIDGE · PHNOM PENH — Pháo hoa pixel art
   Lấy cảm hứng từ clip "Koh Norea Bridge" của Kim Theara
   Trời đêm + cầu dây văng + mặt nước phản chiếu + tên lửa
   + pháo hoa liễu + vệ tinh + lấp lánh + xe qua cầu
   ============================================================ */
(() => {
  "use strict";

  const scene = document.getElementById("scene");
  const glow = document.getElementById("glow");
  const sctx = scene.getContext("2d");
  const gctx = glow.getContext("2d");
  const baseC = document.createElement("canvas");
  const bctx = baseC.getContext("2d");
  const dustC = document.createElement("canvas");
  const dctx = dustC.getContext("2d");

  const H = 640;
  let W = 360, S = 1, deckY = 538, waterY = 552, waterH = 88;
  let dust = null, dustImg = null;

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  /* RNG có seed để nền luôn giống nhau */
  function mulberry32(a){
    return function(){
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  let rng = mulberry32(20251224);
  const R = (a, b) => a + (b - a) * rng();

  /* ---------- Bảng màu pháo hoa ---------- */
  const PALETTES = [
    { name: "gold",    gold: true, rgb: [255, 190, 110] },
    { name: "red",     r: 255, g: 86,  b: 70,  rgb: [255, 86, 70] },
    { name: "emerald", r: 96,  g: 242, b: 150, rgb: [96, 242, 150] },
    { name: "blue",    r: 120, g: 180, b: 255, rgb: [120, 180, 255] },
    { name: "pink",    r: 255, g: 132, b: 200, rgb: [255, 132, 200] },
    { name: "white",   r: 255, g: 244, b: 224, rgb: [255, 244, 224] },
  ];
  const GOLD = PALETTES[0];

  /* ---------- Vẽ pixel cộng dồn vào buffer dust ---------- */
  function putDust(x, y, r, g, b){
    if(x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) << 2;
    if(r > dust[i]) dust[i] = r;
    if(g > dust[i + 1]) dust[i + 1] = g;
    if(b > dust[i + 2]) dust[i + 2] = b;
    dust[i + 3] = 255;
  }

  /* Một hạt sáng: màu vàng theo công thức gốc, màu khác theo palette */
  function sprinkle(x, y, light, pal){
    if(light <= 0.09) return;
    const xi = x | 0, yi = y | 0;
    if(xi < 0 || xi >= W || yi < 0 || yi >= deckY - 10) return;
    let r, g, b;
    if(pal.gold){
      const v = light;
      r = v * 230; g = v * (139 + 50 * v); b = v * (60 + 95 * v);
    }else{
      r = light * pal.r; g = light * pal.g; b = light * pal.b;
    }
    if(r > 255) r = 255;
    if(g > 255) g = 255;
    if(b > 255) b = 255;
    const i = (yi * W + xi) << 2;
    if(r > dust[i]) dust[i] = r;
    if(g > dust[i + 1]) dust[i + 1] = g;
    if(b > dust[i + 2]) dust[i + 2] = b;
    dust[i + 3] = 255;
  }

  /* Dấu cộng lấp lánh 1px / 3px như trong clip */
  function cross(x, y, b){
    if(b < 0.45) return;
    x = Math.round(x); y = Math.round(y);
    putDust(x, y, 255, 253, 235);
    if(b > 1){
      putDust(x - 1, y, 255, 223, 170);
      putDust(x + 1, y, 255, 223, 170);
      putDust(x, y - 1, 255, 244, 211);
      putDust(x, y + 1, 255, 244, 211);
    }
  }

  function roundRect(c, x, y, w, h, r){
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  /* ---------- Dựng nền tĩnh: trời, sao, phố, cầu ---------- */
  function buildBase(){
    rng = mulberry32(20251224);
    bctx.clearRect(0, 0, W, H);

    // 1) Trời đêm chuyển sắc
    const sky = bctx.createLinearGradient(0, 0, 0, deckY);
    sky.addColorStop(0, "rgb(3,5,11)");
    sky.addColorStop(0.62, "rgb(7,10,20)");
    sky.addColorStop(1, "rgb(27,22,41)");
    bctx.fillStyle = sky;
    bctx.fillRect(0, 0, W, deckY + 1);

    // 2) Sao nền (tĩnh)
    for(let i = 0; i < 560; i++){
      const x = Math.floor(R(0, W));
      const y = Math.floor(Math.pow(R(0, 1), 1.25) * (deckY - 24));
      const b = Math.floor(R(15, 68));
      bctx.fillStyle = `rgb(${b},${b},${Math.min(255, b + 16)})`;
      bctx.fillRect(x, y, 1, 1);
    }

    // 3) Phố ven sông 2 lớp (mái nhà + cửa sổ sáng đèn)
    const layerCol = ["#12142a", "#080e1c"];
    const winCols = ["#b28254", "#edc586", "#706e88", "#595272"];
    for(let layer = 0; layer < 2; layer++){
      let x = -4;
      while(x < W){
        const w = Math.max(4, Math.floor(R(4, 16)));
        const expo = -Math.log(Math.max(1e-6, R(0, 1))) * 13;
        const h = Math.floor(6 + Math.min(47, expo) * (1 - layer * 0.65) * Math.max(0.72, S));
        const y = waterY - h;
        bctx.fillStyle = layerCol[layer];
        bctx.fillRect(x, y, w, h);
        if(h > 28 * Math.max(0.72, S)){
          bctx.fillStyle = "#35334a";
          bctx.fillRect(x + 2, y - 2, Math.max(1, w - 5), 1);
          bctx.fillStyle = "#e55b4c";
          bctx.fillRect(x + 3, y - 3, 1, 1);
        }
        for(let row = y + 2; row < waterY - 2; row += 4){
          for(let col = x + 1; col < x + w - 1; col += 3){
            if(R(0, 1) < 0.32){
              bctx.fillStyle = winCols[Math.floor(R(0, winCols.length))];
              bctx.fillRect(col, row, 1, 1);
            }
          }
        }
        x += w + 1;
      }
    }

    // 4) Cầu dây văng: 2 trụ tháp + dây cáp xanh/đỏ + hoạ tiết trắng
    const pylons = [
      { x: Math.round(W * 0.159), h: 68 * S, span: 106 * S },
      { x: Math.round(W * 0.674), h: 99 * S, span: 154 * S },
    ];
    for(const p of pylons){
      const topY = deckY - Math.round(p.h);
      for(const side of [-1, 1]){
        for(let j = 0; j < 14; j++){
          const ax = p.x + side * 4;
          const ay = topY + Math.round(p.h * (0.22 + 0.028 * j));
          const ex = p.x + side * Math.round(p.span * (1 - 0.051 * j));
          bctx.strokeStyle = (j < 4 || j > 9) ? "#577ee3" : "#e22b59";
          bctx.lineWidth = 1;
          bctx.beginPath();
          bctx.moveTo(ax + 0.5, ay + 0.5);
          bctx.lineTo(ex + 0.5, deckY + 0.5);
          bctx.stroke();
        }
        // Hoạ tiết xương cá trắng trên dây cáp
        const cx = p.x + side * Math.round(p.span * 0.31);
        const cy = deckY - Math.round(p.h * 0.245);
        const size = p.h > 80 ? 7 : 5;
        bctx.strokeStyle = "#fbeada";
        for(let u = -size; u <= size; u++){
          const level = Math.round(cy + side * u * 0.45);
          const rise = u === 0 ? 6 : Math.abs(u) === size - 3 ? 4 : Math.abs(u) < size ? 2 : 1;
          bctx.beginPath();
          bctx.moveTo(cx + u + 0.5, level - rise + 0.5);
          bctx.lineTo(cx + u + 0.5, level + 0.5);
          bctx.stroke();
        }
      }
      // Thân trụ tháp
      bctx.fillStyle = "#171a33";
      roundRect(bctx, p.x - 3, topY, 6, deckY + 1 - topY, 3);
      bctx.fill();
      bctx.strokeStyle = "#f0bc89";
      bctx.lineWidth = 1;
      roundRect(bctx, p.x - 3, topY, 6, deckY + 1 - topY, 3);
      bctx.stroke();
      bctx.strokeStyle = "#ffefd2";
      bctx.beginPath();
      bctx.ellipse(p.x, topY + 1, 3, Math.max(2, Math.round(p.h * 0.18) / 2), 0, 0, Math.PI * 2);
      bctx.stroke();
      bctx.strokeStyle = "#a3bafe";
      bctx.beginPath();
      bctx.moveTo(p.x + 0.5, topY + Math.round(p.h * 0.18) + 0.5);
      bctx.lineTo(p.x + 0.5, deckY + 0.5);
      bctx.stroke();
      // Móng trụ
      bctx.fillStyle = "#030611";
      bctx.beginPath();
      bctx.moveTo(p.x - 11, deckY + 6);
      bctx.lineTo(p.x + 11, deckY + 6);
      bctx.lineTo(p.x + 5, deckY + 12);
      bctx.lineTo(p.x + 5, deckY + 15);
      bctx.lineTo(p.x - 5, deckY + 15);
      bctx.lineTo(p.x - 5, deckY + 12);
      bctx.closePath();
      bctx.fill();
    }

    // 5) Mặt cầu: lan can, đèn, vạch
    bctx.fillStyle = "#0a0c18";
    bctx.fillRect(0, deckY, W, 6);
    bctx.fillStyle = "#7d7198";
    bctx.fillRect(0, deckY, W, 1);
    bctx.fillStyle = "#44445a";
    bctx.fillRect(0, deckY + 5, W, 1);
    for(let x = 0; x < W; x += 17){
      bctx.fillStyle = "#68637a";
      bctx.fillRect(x, deckY - 5, 1, 5);
      bctx.fillStyle = "#ffdfab";
      bctx.fillRect(x, deckY - 6, 2, 1);
    }
    for(let x = 0; x < W; x += 4){
      bctx.fillStyle = "#b6895a";
      bctx.fillRect(x, deckY + 4, 1, 1);
    }

    // 6) Quầng sáng mềm cho nền (bloom)
    const small = document.createElement("canvas");
    small.width = Math.max(1, W >> 2);
    small.height = Math.max(1, H >> 2);
    const sm = small.getContext("2d");
    sm.imageSmoothingEnabled = true;
    sm.drawImage(baseC, 0, 0, small.width, small.height);
    bctx.save();
    bctx.globalCompositeOperation = "lighter";
    bctx.globalAlpha = 0.36;
    bctx.imageSmoothingEnabled = true;
    bctx.drawImage(small, 0, 0, W, H);
    bctx.restore();
  }

  /* ---------- Sao nhấp nháy ---------- */
  let twStars = [];
  function buildStars(){
    rng = mulberry32(777);
    twStars = [];
    for(let i = 0; i < 46; i++){
      twStars.push({
        x: Math.floor(R(0, W)),
        y: Math.floor(R(6, deckY - 80)),
        ph: R(0, 6.28),
        sp: R(0.8, 2.4),
        b: R(60, 150),
      });
    }
  }
  function drawTwinkleStars(t){
    for(const s of twStars){
      const a = 0.3 + 0.7 * Math.abs(Math.sin(t * s.sp + s.ph));
      const v = Math.round(s.b * a);
      sctx.fillStyle = `rgb(${v},${v},${Math.min(255, v + 16)})`;
      sctx.fillRect(s.x, s.y, 1, 1);
    }
  }

  /* ---------- Tên lửa ---------- */
  const rockets = [];
  const bursts = [];
  const noise = new Float32Array(110);
  {
    rng = mulberry32(42);
    for(let i = 0; i < 110; i++) noise[i] = (rng() * 2 - 1) + (rng() * 2 - 1);
  }

  function launchRocket(x1, y1, rise, pal, big){
    rockets.push({
      x0: clamp(x1, W * 0.06, W * 0.94),
      y0: deckY,
      x1, y1, rise, pal, big,
      t0: showT,
    });
  }

  function drawRocket(r){
    const p = (showT - r.t0) / r.rise;
    if(p < 0) return;
    const N = 110;
    for(let k = 0; k < N; k++){
      const u = p - (k / (N - 1)) * 0.115;
      if(u <= 0) continue;
      const uu = Math.min(1, u);
      const x = r.x0 + (r.x1 - r.x0) * uu + 8 * S * Math.sin(u * 6.28) + noise[k] * 3 * S;
      const y = r.y0 - (r.y0 - r.y1) * u * (1.52 - 0.52 * u);
      const b = Math.pow(1 - k / (N - 1), 2);
      sprinkle(x, y, b, r.pal);
    }
    const uh = Math.min(1, p);
    const hx = r.x0 + (r.x1 - r.x0) * uh + 8 * S * Math.sin(p * 6.28) + noise[0] * 3 * S;
    const hy = r.y0 - (r.y0 - r.y1) * p * (1.52 - 0.52 * p);
    cross(hx, hy, 1.5);
  }

  /* ---------- Pháo hoa liễu + vệ tinh ---------- */
  const SATELLITES = [
    { dx: -135, dy: -31, delay: 1.4 },
    { dx: 112, dy: -84, delay: 1.75 },
    { dx: 19, dy: 56, delay: 2.25 },
    { dx: 162, dy: 28, delay: 2.9 },
    { dx: -85, dy: -106, delay: 3.16 },
  ];

  function makeBurst(x, y, pal, big){
    const n = big ? (W < 420 ? 900 : 1150) : 300;
    const L = big ? 24 : 14;
    const power = big ? 1 : 0.56;          // pháo nhỏ bay gọn hơn nhiều
    const b = {
      x, y, age: 0, pal, big, n, L, sats: [],
      vx: new Float32Array(n), vy: new Float32Array(n),
      grav: new Float32Array(n), drag: new Float32Array(n),
      life: new Float32Array(n), phase: new Float32Array(n), freq: new Float32Array(n),
      speed: new Float32Array(n), offset: new Float32Array(n),
      lag: new Float32Array(n * L), lagExp: new Float32Array(n * L),
    };
    const baseLag = new Float32Array(L);
    for(let j = 0; j < L; j++) baseLag[j] = (j / (L - 1)) * (big ? 1.7 : 0.55);
    for(let i = 0; i < n; i++){
      const ang = R(0, 6.283);
      const rad = R(0.75, 1.02) * Math.sqrt(1 - Math.pow(R(-1, 1), 2));
      b.vx[i] = 391 * S * power * rad * Math.cos(ang);
      b.vy[i] = 322 * S * power * rad * Math.sin(ang);
      b.grav[i] = R(1.24, 2.18) * S;
      b.drag[i] = R(0.52, 0.94);
      b.life[i] = big ? (R(7.2, 13.1) - b.vy[i] * 0.005 / S) : R(1.7, 2.9);
      b.phase[i] = R(0, 6.28);
      b.freq[i] = R(2, 10);
      b.speed[i] = R(2, 6);
      b.offset[i] = R(0, 6.28);
      const mult = R(0.7, 1.2);
      for(let j = 0; j < L; j++){
        const lg = baseLag[j] * mult;
        b.lag[i * L + j] = lg;
        b.lagExp[i * L + j] = Math.exp(-lg * 1.6);
      }
    }
    if(big){
      const ss = S * 0.95;
      for(const s of SATELLITES){
        const sn = 260;
        const sat = {
          x: clamp(x + s.dx * ss, 14, W - 14),
          y: clamp(y + s.dy * ss, 18, deckY - 90),
          delay: s.delay, n: sn,
          dx: new Float32Array(sn), dy: new Float32Array(sn), tw: new Float32Array(sn),
        };
        for(let i = 0; i < sn; i++){
          // Phân bố đĩa tròn đều cho chùm vệ tinh trông gọn và tròn hơn
          const a = R(0, 6.283);
          const rr = Math.sqrt(R(0, 1));
          sat.dx[i] = Math.cos(a) * rr;
          sat.dy[i] = Math.sin(a) * rr;
          sat.tw[i] = R(0.12, 1.55);
        }
        b.sats.push(sat);
      }
    }
    bursts.push(b);
  }

  function drawBurst(b){
    const a = b.age;
    if(a < 0) return;

    // Chớp nổ
    if(a < 0.28){
      const fl = 6 * Math.exp(-5 * a);
      if(fl > 0.45) cross(b.x, b.y, fl);
      const rr = Math.round(9 * S * (1 - Math.exp(-a * 14)));
      const inten = Math.exp(-a * 9);
      for(let dy = -rr; dy <= rr; dy++){
        for(let dx = -rr; dx <= rr; dx++){
          if(dx * dx + dy * dy <= rr * rr) sprinkle(b.x + dx, b.y + dy, inten * 0.9, b.pal);
        }
      }
    }

    const { n, L, vx, vy, grav, drag, life, phase, freq, lag, lagExp, speed, offset } = b;
    const windK = 0.19 * S;

    // Đuôi liễu
    for(let i = 0; i < n; i++){
      if(a > life[i] + 1.7) continue;
      const px = vx[i], py = vy[i], gr = grav[i], dr = drag[i], lf = life[i];
      const row = i * L;
      for(let j = 0; j < L; j++){
        const lg = lag[row + j];
        const time = a - lg;
        if(time <= 0) continue;
        const radius = 1 - Math.exp(-time * dr);
        const fall = gr * time * time;
        const wind = windK * time * time;
        const x = b.x + px * radius + wind;
        const y = b.y + py * radius + fall;
        const fade = lf - time;
        if(fade <= 0) continue;
        const burn = (fade > 1 ? 1 : fade) * lagExp[row + j];
        if(burn <= 0.09) continue;
        const wink = Math.sin(phase[i] + a * freq[i]);
        const w2 = wink * wink, w4 = w2 * w2, w8 = w4 * w4;
        const light = burn * (0.48 + 1.46 * w8);
        if(light <= 0.09) continue;
        sprinkle(x, y, light, b.pal);
      }
    }

    // Lấp lánh ở đầu đuôi
    for(let i = 0; i < n; i++){
      if(a > life[i]) continue;
      const radius = 1 - Math.exp(-a * drag[i]);
      const x = b.x + vx[i] * radius + windK * a * a;
      const y = b.y + vy[i] * radius + grav[i] * a * a;
      if(y > deckY - 8) continue;
      const s = Math.sin(a * speed[i] + offset[i]);
      if(s <= 0) continue;
      const s2 = s * s, s4 = s2 * s2, s8 = s4 * s4, s16 = s8 * s8;
      const blink = s16 * s4 * s2; // s^22
      if(blink > 0.42) cross(x, y, blink * (0.82 + 0.075 * a));
    }

    // Vệ tinh nhỏ
    for(const sat of b.sats){
      const dt = a - sat.delay;
      if(dt <= 0 || dt >= 2.8) continue;
      const r = 80 * S * (1 - Math.exp(-2 * dt));
      const env = Math.exp(-dt);
      const drop = 8 * S * dt * dt;
      for(let i = 0; i < sat.n; i++){
        const light = env * sat.tw[i];
        if(light <= 0.09) continue;
        sprinkle(sat.x + r * sat.dx[i], sat.y + r * sat.dy[i] + drop, light, b.pal);
      }
    }
  }

  /* ---------- Xe chạy qua cầu ---------- */
  function drawTraffic(t){
    for(let j = 0; j < 10; j++){
      let x = (j * 59 * S + (j % 2 ? -1 : 1) * t * 18 * S) % W;
      if(x < 0) x += W;
      sctx.fillStyle = j % 2 ? "#fff9df" : "#ff6651";
      sctx.fillRect(Math.round(x), deckY + 1 + (j % 2), 2, 1);
    }
  }

  /* ---------- Mặt nước: gợn sóng phản chiếu cảnh phía trên ---------- */
  function drawWater(t){
    sctx.globalCompositeOperation = "source-over";
    sctx.globalAlpha = 1;
    sctx.fillStyle = "rgb(5,9,23)";
    sctx.fillRect(0, waterY, W, waterH);
    for(let d = 0; d < waterH; d++){
      let srcY = Math.round(deckY - 6 - d * 1.52);
      if(srcY < 0) srcY = 0;
      const rip = Math.sin(d * 2.4 + t * 3) + Math.sin(d * 0.82 - t * 2);
      const off = Math.round(rip * (1.2 + 0.10 * d));
      const wave = 0.13 + 0.34 * Math.pow(0.5 + 0.5 * Math.sin(d * 1.9 + t * 2.6), 4);
      sctx.globalAlpha = wave;
      sctx.drawImage(scene, 0, srcY, W, 1, off, waterY + d, W, 1);
    }
    sctx.globalAlpha = 1;
    // Vệt vàng lấp lánh dưới chân pháo hoa
    sctx.globalCompositeOperation = "lighter";
    for(const b of bursts){
      const inten = Math.exp(-b.age * 0.5) * (b.big ? 0.42 : 0.22);
      if(inten < 0.02) continue;
      const cx = b.x, cy = waterY + waterH * 0.5;
      const rad = Math.max(W * 0.45, 120 * S);
      const c = b.pal.rgb;
      const gr = sctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
      gr.addColorStop(0, `rgba(${c[0]},${c[1]},${c[2]},${inten})`);
      gr.addColorStop(0.55, `rgba(${c[0]},${c[1]},${c[2]},${inten * 0.28})`);
      gr.addColorStop(1, "rgba(0,0,0,0)");
      sctx.fillStyle = gr;
      sctx.fillRect(0, waterY, W, waterH);
    }
    sctx.globalCompositeOperation = "source-over";
  }

  /* ---------- Vòng lặp chính ---------- */
  let showT = 0, last = performance.now(), paused = false;
  let nextMain = 0.2, nextSmall = 3.4, mainCount = 0;

  function resetShow(){
    rockets.length = 0;
    bursts.length = 0;
    showT = 0;
    last = performance.now();
    nextMain = 0.2;
    nextSmall = 3.4;
    mainCount = 0;
  }

  function update(dt){
    showT += dt;

    if(showT >= nextMain){
      const pal = mainCount === 0 ? GOLD : PALETTES[1 + (mainCount % (PALETTES.length - 1))];
      const cycle = mainCount % 4;
      const mx = W * [0.5, 0.36, 0.64, 0.5][cycle];
      const my = H * [0.40, 0.36, 0.38, 0.34][cycle];
      launchRocket(mx, my, 2.9, pal, true);
      nextMain = showT + 2.9 + 8.6;
      mainCount++;
    }

    if(showT >= nextSmall){
      const sx = W * R(0.2, 0.8);
      const sy = H * R(0.18, 0.42);
      const pal = PALETTES[1 + Math.floor(R(0, PALETTES.length - 1))];
      launchRocket(sx, sy, R(1.2, 1.7), pal, false);
      nextSmall = showT + R(3.6, 5.2);
    }

    for(let i = rockets.length - 1; i >= 0; i--){
      const r = rockets[i];
      if(showT - r.t0 >= r.rise){
        makeBurst(r.x1, r.y1, r.pal, r.big);
        rockets.splice(i, 1);
      }
    }
    for(let i = bursts.length - 1; i >= 0; i--){
      const b = bursts[i];
      b.age += dt;
      if(b.age > (b.big ? 14.5 : 3.6)) bursts.splice(i, 1);
    }
  }

  function render(){
    // 1) Nền tĩnh
    sctx.globalCompositeOperation = "source-over";
    sctx.globalAlpha = 1;
    sctx.drawImage(baseC, 0, 0);

    // 2) Sao nhấp nháy
    drawTwinkleStars(showT);

    // 3) Xoá buffer dust rồi vẽ tên lửa + pháo hoa
    dust.fill(0);
    for(const r of rockets) drawRocket(r);
    for(const b of bursts) drawBurst(b);

    // 4) Cộng dust lên cảnh (additive) + lớp glow
    dctx.putImageData(dustImg, 0, 0);
    sctx.globalCompositeOperation = "lighter";
    sctx.drawImage(dustC, 0, 0);
    sctx.globalCompositeOperation = "source-over";

    // 5) Xe + mặt nước phản chiếu
    drawTraffic(showT);
    drawWater(showT);

    // 6) Lớp bloom
    gctx.clearRect(0, 0, W, H);
    gctx.drawImage(dustC, 0, 0);
  }

  function frame(now){
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if(paused) return;
    update(dt);
    render();
  }

  /* ---------- Kích thước & khởi tạo ---------- */
  function resize(){
    const vw = window.innerWidth, vh = window.innerHeight;
    W = clamp(Math.round(H * vw / vh), 300, 1100);
    S = Math.min(H / 544, W / 470);
    deckY = Math.round(H * 0.84);
    waterY = deckY + 14;
    waterH = H - waterY;

    scene.width = W; scene.height = H;
    glow.width = W; glow.height = H;
    dustC.width = W; dustC.height = H;
    baseC.width = W; baseC.height = H;
    dustImg = dctx.createImageData(W, H);
    dust = dustImg.data;

    buildBase();
    buildStars();
    resetShow();
    render();
  }

  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 150);
  });

  /* ---------- Điều khiển ---------- */
  const pauseBtn = document.getElementById("pauseBtn");
  pauseBtn.addEventListener("click", () => {
    paused = !paused;
    pauseBtn.textContent = paused ? "▶" : "❚❚";
    pauseBtn.title = paused ? "Phát tiếp" : "Tạm dừng";
    pauseBtn.setAttribute("aria-label", pauseBtn.title);
  });
  document.getElementById("replayBtn").addEventListener("click", () => {
    paused = false;
    pauseBtn.textContent = "❚❚";
    pauseBtn.title = "Tạm dừng";
    pauseBtn.setAttribute("aria-label", "Tạm dừng");
    resetShow();
    render();
  });

  /* Chạm / click vào bầu trời để bắn thêm pháo hoa */
  const hint = document.getElementById("hint");
  let hintTimer = 0;
  function hideHint(){
    hint.classList.remove("show");
    clearTimeout(hintTimer);
  }
  window.addEventListener("pointerdown", (e) => {
    if(e.target.closest && e.target.closest(".controls")) return;
    hideHint();
    if(paused) return;
    const x = clamp((e.clientX / window.innerWidth) * W, W * 0.08, W * 0.92);
    const y = clamp((e.clientY / window.innerHeight) * H, H * 0.10, deckY - 70);
    const pal = PALETTES[1 + Math.floor(Math.random() * (PALETTES.length - 1))];
    launchRocket(x, y, 1.25, pal, false);
  });

  resize();
  hintTimer = setTimeout(() => hint.classList.add("show"), 600);
  setTimeout(hideHint, 7000);
  requestAnimationFrame((t) => { last = t; frame(t); });
})();
