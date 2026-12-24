/* ============================================================
   CHÚC MỪNG NĂM MỚI 2027 — Pháo hoa pixel art trên cầu
   Trời đêm → hoàng hôn cam · cầu khung thép chữ H + dây văng đỏ
   · dầm cầu LED xanh trắng · mặt nước phản chiếu gợn sóng
   · pháo mở màn → hạt sáng tụ thành chữ CHÚC MỪNG NĂM MỚI / 2027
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
  let pylonH = 192, pylonW = 14, pylonL = 97, pylonR = 263, pylonTop = 346;
  let dust = null, dustImg = null;

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  /* ====== MỐC THỜI GIAN & MÀU CHỮ — CHỈNH NHANH TẠI ĐÂY ====== */
  const SALVO_STEP = 0.42;            // giãn cách giữa các tên lửa mở màn (giây)
  const GATHER_START = 4.8;           // bắt đầu kéo hạt sáng tụ thành chữ
  const GATHER_END = 9.6;             // hạt tụ xong hoàn toàn thành chữ
  const TEXT_HOLD = 330;              // giữ cụm chữ CHÚC MỪNG NĂM MỚI / 2027 (giây) rồi tan
  const TEXT_FALL = 4.6;              // thời gian cụm chữ tan rớt xuống (giây)
  const SIDE_START = 10.2;            // sau mốc này bắn pháo phụ hai bên cánh
  const SIDE_MIN = 2.6;               // nghỉ ngắn nhất giữa 2 pháo phụ (giây)
  const SIDE_MAX = 4.4;               // nghỉ dài nhất giữa 2 pháo phụ (giây)
  const TEXT_GOLD = [255, 205, 84];   // màu vàng kim của số "2027"
  const TEXT_GREET = [255, 238, 246]; // màu trắng hồng của dòng chúc
  const TEXT_END = GATHER_END + TEXT_HOLD;  // bắt đầu tan chữ
  const CYCLE_END = TEXT_END + TEXT_FALL;   // hết vòng → tự chạy lại màn pháo mở màn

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
  const PAL_BY_NAME = {};
  for(const p of PALETTES) PAL_BY_NAME[p.name] = p;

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

  /* Dấu cộng lấp lánh 1px / 3px */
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

  /* ============================================================
     DỰNG NỀN TĨNH: trời hoàng hôn cam, cây ven bờ, cầu mới
     ============================================================ */
  function drawBankTrees(){
    // Hàng cây tối màu ven bờ (thay dãy nhà phố cũ)
    const tones = ["#08140f", "#0b1c15", "#0e261c", "#0a1712"];
    let x = -6;
    while(x < W + 6){
      const h = Math.round(R(8, 26) * Math.max(0.7, S));
      const w = Math.round(R(8, 18) * Math.max(0.7, S));
      const baseY = waterY - 1;
      bctx.fillStyle = "#0a1512";
      bctx.fillRect(Math.round(x + w * 0.45), baseY - Math.round(h * 0.35), 1, Math.round(h * 0.35));
      bctx.fillStyle = tones[Math.floor(R(0, tones.length))];
      bctx.fillRect(Math.round(x + w * 0.18), baseY - Math.round(h * 0.72), Math.round(w * 0.64), Math.round(h * 0.42));
      bctx.fillRect(Math.round(x + w * 0.06), baseY - Math.round(h * 0.52), Math.round(w * 0.88), Math.round(h * 0.34));
      bctx.fillRect(Math.round(x + w * 0.28), baseY - Math.round(h), Math.round(w * 0.44), Math.round(h * 0.36));
      if(R(0, 1) < 0.7){
        bctx.fillStyle = "#16382a";
        bctx.fillRect(Math.round(x + w * R(0.2, 0.75)), baseY - Math.round(h * R(0.45, 0.85)), 2, 1);
      }
      x += w + Math.round(R(-2, 4));
    }
  }

  function drawBankDetails(){
    // Nền bờ tối
    bctx.fillStyle = "#070b11";
    bctx.fillRect(0, waterY - 5, W, 5);
    // Hàng rào thấp
    const fenceY = waterY - 6;
    bctx.fillStyle = "#16202e";
    bctx.fillRect(0, fenceY, W, 1);
    bctx.fillStyle = "#0d141f";
    for(let x = 0; x < W; x += 5){
      bctx.fillRect(x, fenceY - 3, 1, 4);
    }
    // Cột điện + đèn nhỏ ven bờ
    let x = Math.round(R(18, 44));
    while(x < W - 10){
      const ph = Math.round(R(16, 26) * Math.max(0.75, S));
      bctx.fillStyle = "#141c2b";
      bctx.fillRect(x, fenceY - ph, 1, ph);
      bctx.fillRect(x - 3, fenceY - ph + 2, 7, 1);
      bctx.fillStyle = "#ffd27a";
      bctx.fillRect(x - 3, fenceY - ph + 3, 1, 1);
      bctx.fillStyle = "#bfe6ff";
      bctx.fillRect(x + 3, fenceY - ph + 3, 1, 1);
      for(let k = 0; k < 2; k++){
        if(R(0, 1) < 0.6){
          bctx.fillStyle = R(0, 1) < 0.5 ? "#ffd8a8" : "#cfe9ff";
          bctx.fillRect(Math.round(x + R(-16, 20)), fenceY + 1, 1, 1);
        }
      }
      x += Math.round(R(54, 104));
    }
  }

  /* Trụ tháp mới: khung thép chữ H + giằng chéo X, phát sáng tím hồng */
  function drawPylon(px){
    const top = pylonTop;
    const half = pylonW / 2;
    const legW = Math.max(3, Math.round(pylonW * 0.2));
    const xL = Math.round(px - half);
    const xR = Math.round(px + half - legW);

    // Bệ bê tông phía dưới dầm cầu
    bctx.fillStyle = "#2a3140";
    bctx.fillRect(Math.round(px - half * 1.7), deckY + 6, Math.round(pylonW * 1.7), waterY - deckY - 6);
    bctx.fillStyle = "#3c465c";
    bctx.fillRect(Math.round(px - half * 1.7), deckY + 6, Math.round(pylonW * 1.7), 1);
    bctx.fillStyle = "#1b2130";
    bctx.fillRect(Math.round(px - half * 0.5), deckY + 8, 1, waterY - deckY - 8);

    // Dây văng đỏ tươi tỏa đều hình quạt đối xứng xuống dầm cầu
    const N = 10;
    for(const side of [-1, 1]){
      const maxSpan = Math.min(side < 0 ? px - 4 : W - 4 - px, W * 0.42);
      for(let k = 0; k < N; k++){
        const f = k / (N - 1);
        const ax = px + side * half * 0.4;
        const ay = top + pylonH * (0.05 + 0.42 * f);
        const ex = px + side * maxSpan * (0.10 + 0.90 * f);
        bctx.strokeStyle = (k % 2 === 0) ? "#ef4444" : "#dc2626";
        bctx.lineWidth = 1;
        bctx.beginPath();
        bctx.moveTo(ax + 0.5, ay + 0.5);
        bctx.lineTo(ex + 0.5, deckY + 0.5);
        bctx.stroke();
      }
    }

    // Hào quang tím hồng quanh thân tháp
    const halo = bctx.createLinearGradient(px - half * 2, 0, px + half * 2, 0);
    halo.addColorStop(0, "rgba(192,132,252,0)");
    halo.addColorStop(0.5, "rgba(216,180,254,0.22)");
    halo.addColorStop(1, "rgba(192,132,252,0)");
    bctx.fillStyle = halo;
    bctx.fillRect(px - half * 2, top - 6, half * 4, pylonH + 6);

    // Hai chân thép đứng
    bctx.fillStyle = "#d8b4fe";
    bctx.fillRect(xL, top, legW, pylonH);
    bctx.fillRect(xR, top, legW, pylonH);
    bctx.fillStyle = "#f5ebff";
    bctx.fillRect(xL + Math.floor(legW / 2), top, 1, pylonH);
    bctx.fillRect(xR + Math.floor(legW / 2), top, 1, pylonH);

    // Thanh ngang chia tầng + giằng chéo chữ X bên trong
    const tiers = 7;
    const innerL = xL + legW;
    const innerR = xR;
    for(let i = 0; i <= tiers; i++){
      const y = Math.round(top + (pylonH * i) / tiers);
      bctx.fillStyle = i === 0 ? "#f5ebff" : "#c084fc";
      bctx.fillRect(xL, y, Math.round(xR + legW - xL), i === 0 ? 2 : 1);
      if(i === 0){
        bctx.fillStyle = "#ffffff";
        bctx.fillRect(Math.round(px - 1), y, 3, 1);
      }
      if(i < tiers){
        const y2 = Math.round(top + (pylonH * (i + 1)) / tiers);
        bctx.strokeStyle = "#b07bf5";
        bctx.lineWidth = 1;
        bctx.beginPath();
        bctx.moveTo(innerL + 0.5, y + 0.5);
        bctx.lineTo(innerR + 0.5, y2 + 0.5);
        bctx.moveTo(innerR + 0.5, y + 0.5);
        bctx.lineTo(innerL + 0.5, y2 + 0.5);
        bctx.stroke();
        // Nút sáng ở tâm chữ X
        bctx.fillStyle = "#f5ebff";
        bctx.fillRect(Math.round(px), Math.round((y + y2) / 2), 1, 1);
      }
    }

    // Đỉnh tháp: đèn báo trắng
    bctx.fillStyle = "#f5ebff";
    bctx.fillRect(Math.round(px), top - 5, 1, 5);
    bctx.fillStyle = "#ffffff";
    bctx.fillRect(Math.round(px - 1), top - 6, 3, 2);
  }

  /* Dầm cầu LED xanh trắng + cột đèn sao trắng */
  function drawDeck(){
    bctx.fillStyle = "#0a101d";
    bctx.fillRect(0, deckY, W, 6);
    // Dải LED sáng rực
    bctx.fillStyle = "#e0f2fe";
    bctx.fillRect(0, deckY, W, 1);
    bctx.fillStyle = "#ffffff";
    for(let x = 0; x < W; x += 6){
      bctx.fillRect(x, deckY, 3, 1);
    }
    bctx.fillStyle = "#1e3a5f";
    bctx.fillRect(0, deckY + 5, W, 1);
    bctx.fillStyle = "#7dd3fc";
    for(let x = 2; x < W; x += 9){
      bctx.fillRect(x, deckY + 3, 1, 1);
    }

    // Cột đèn đường có quầng sao trắng dọc thân cầu
    const gap = Math.max(36, Math.round(W / 13));
    for(let x = Math.round(gap * 0.5); x < W - 6; x += gap){
      bctx.fillStyle = "#64748b";
      bctx.fillRect(x, deckY - 17, 1, 17);
      bctx.fillStyle = "#94a3b8";
      bctx.fillRect(x, deckY - 17, 3, 1);
      // Quầng sáng mềm quanh đèn
      bctx.fillStyle = "rgba(224,242,254,0.22)";
      bctx.beginPath();
      bctx.arc(x + 3, deckY - 19, 5, 0, Math.PI * 2);
      bctx.fill();
      // Sao trắng 4 cánh
      bctx.fillStyle = "#bae6fd";
      bctx.fillRect(x - 2, deckY - 19, 11, 1);
      bctx.fillRect(x + 3, deckY - 24, 1, 11);
      bctx.fillStyle = "#ffffff";
      bctx.fillRect(x + 2, deckY - 21, 3, 5);
      bctx.fillRect(x + 1, deckY - 20, 5, 3);
    }
  }

  function buildBase(){
    rng = mulberry32(20251224);
    bctx.clearRect(0, 0, W, H);

    // 1) Trời đêm: đen xám trên cao → ánh cam ấm rực ở chân trời sau cầu
    const sky = bctx.createLinearGradient(0, 0, 0, deckY);
    sky.addColorStop(0, "#05060a");
    sky.addColorStop(0.45, "#0a0b12");
    sky.addColorStop(0.72, "#1b1220");
    sky.addColorStop(0.88, "#5a2416");
    sky.addColorStop(1, "#c2410c");
    bctx.fillStyle = sky;
    bctx.fillRect(0, 0, W, deckY + 1);

    // Quầng cam ấm phía sau thân cầu
    const warm = bctx.createRadialGradient(W * 0.5, deckY - 4, 0, W * 0.5, deckY - 4, Math.max(W * 0.72, 230));
    warm.addColorStop(0, "rgba(234,88,12,0.55)");
    warm.addColorStop(0.5, "rgba(194,65,12,0.26)");
    warm.addColorStop(1, "rgba(194,65,12,0)");
    bctx.fillStyle = warm;
    bctx.fillRect(0, 0, W, deckY);

    // 2) Sao nền (tĩnh, thưa dần về chân trời)
    for(let i = 0; i < 420; i++){
      const x = Math.floor(R(0, W));
      const y = Math.floor(Math.pow(R(0, 1), 1.3) * (deckY * 0.72));
      const b = Math.floor(R(14, 64));
      bctx.fillStyle = `rgb(${b},${b},${Math.min(255, b + 14)})`;
      bctx.fillRect(x, y, 1, 1);
    }

    // 3) Hàng cây tối màu + hàng rào + cột điện ven bờ
    drawBankTrees();
    drawBankDetails();

    // 4) Hai trụ tháp khung thép chữ H + dây văng đỏ
    drawPylon(pylonL);
    drawPylon(pylonR);

    // 5) Dầm cầu LED xanh trắng + cột đèn sao trắng
    drawDeck();

    // 6) Quầng sáng mềm cho toàn nền (bloom)
    const small = document.createElement("canvas");
    small.width = Math.max(1, W >> 2);
    small.height = Math.max(1, H >> 2);
    const sm = small.getContext("2d");
    sm.imageSmoothingEnabled = true;
    sm.drawImage(baseC, 0, 0, small.width, small.height);
    bctx.save();
    bctx.globalCompositeOperation = "lighter";
    bctx.globalAlpha = 0.42;
    bctx.imageSmoothingEnabled = true;
    bctx.drawImage(small, 0, 0, W, H);
    bctx.restore();
  }

  /* ---------- Sao nhấp nháy ---------- */
  let twStars = [];
  function buildStars(){
    rng = mulberry32(777);
    twStars = [];
    for(let i = 0; i < 40; i++){
      twStars.push({
        x: Math.floor(R(0, W)),
        y: Math.floor(R(6, deckY * 0.6)),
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
      sctx.fillStyle = `rgb(${v},${v},${Math.min(255, v + 14)})`;
      sctx.fillRect(s.x, s.y, 1, 1);
    }
  }

  /* ============================================================
     MẪU CHỮ PIXEL TỪ CANVAS ẨN (giữ đầy đủ dấu tiếng Việt)
     ============================================================ */
  const tcan = document.createElement("canvas");
  const tctx = tcan.getContext("2d", { willReadFrequently: true });
  let textTargets = [];   // mỗi phần tử: { tx, ty, kind, block, sx, sy, delay, dur, arc, ph, sp }

  function buildTextTargets(){
    textTargets = [];
    tcan.width = W;
    tcan.height = H;

    const portrait = W < 470;
    const maxW = W - 34;
    const topLimit = 24;
    const bottomLimit = pylonTop - 26;
    const availH = Math.max(120, bottomLimit - topLimit);
    const cx = Math.round(W / 2);
    const fontStack = '"Segoe UI", "Arial", "Tahoma", "Noto Sans", sans-serif';

    function fitFont(text, size, weight){
      tctx.font = `${weight} ${Math.round(size)}px ${fontStack}`;
      const w = tctx.measureText(text).width;
      if(w > maxW) size *= maxW / w;
      return Math.max(10, Math.floor(size));
    }

    // Bố cục: dòng chúc phía trên, số 2027 lớn nhất ở giữa phía dưới
    let greetLines, greetSize, digitSize, digitY;
    if(portrait){
      // Màn hình dọc nhỏ: tách 2 dòng cho dễ đọc
      greetSize = fitFont("CHÚC MỪNG", Math.min(W * 0.135, availH * 0.20), 900);
      const y1 = topLimit + Math.round(greetSize * 0.62);
      const y2 = y1 + Math.round(greetSize * 1.12);
      greetLines = [["CHÚC MỪNG", y1], ["NĂM MỚI", y2]];
      digitSize = fitFont("2027", Math.min(W * 0.34, availH * 0.52), 900);
      digitY = Math.round(y2 + greetSize * 0.55 + digitSize * 0.55);
    }else{
      // Màn hình ngang: một dòng chúc + số lớn bên dưới
      greetSize = fitFont("CHÚC MỪNG NĂM MỚI", Math.min(W * 0.075, availH * 0.20), 900);
      const y1 = topLimit + Math.round(greetSize * 0.72);
      greetLines = [["CHÚC MỪNG NĂM MỚI", y1]];
      digitSize = fitFont("2027", Math.min(W * 0.22, availH * 0.54), 900);
      digitY = Math.round(y1 + greetSize * 0.85 + digitSize * 0.55);
    }

    function paintLines(lines, size){
      tctx.clearRect(0, 0, W, H);
      tctx.fillStyle = "#ffffff";
      tctx.textAlign = "center";
      tctx.textBaseline = "middle";
      tctx.font = `900 ${size}px ${fontStack}`;
      for(const [text, y] of lines) tctx.fillText(text, cx, y);
    }

    // Lấy mẫu ô lưới: ô nào có pixel chữ (alpha > 110) thì lấy tâm ô làm đích
    function sample(step, kind, block){
      const img = tctx.getImageData(0, 0, W, H).data;
      const pts = [];
      for(let y = 0; y < H; y += step){
        const yEnd = Math.min(H, y + step);
        for(let x = 0; x < W; x += step){
          const xEnd = Math.min(W, x + step);
          let hit = false;
          for(let yy = y; yy < yEnd && !hit; yy++){
            for(let xx = x; xx < xEnd; xx++){
              if(img[(yy * W + xx) * 4 + 3] > 110){ hit = true; break; }
            }
          }
          if(hit) pts.push({ tx: x + (step >> 1), ty: y + (step >> 1), kind, block });
        }
      }
      return pts;
    }

    paintLines(greetLines, greetSize);
    let stepG = portrait ? 2 : 3;
    let blockG = 2;
    let gPts = sample(stepG, 0, blockG);

    paintLines([["2027", digitY]], digitSize);
    let stepD = portrait ? 4 : 5;
    let blockD = portrait ? 3 : 4;
    let dPts = sample(stepD, 1, blockD);

    // Giới hạn tổng số hạt để luôn mượt 60fps
    let total = gPts.length + dPts.length;
    let guard = 0;
    while(total > 4600 && guard++ < 4){
      stepG += 1; stepD += 1;
      paintLines(greetLines, greetSize);
      gPts = sample(stepG, 0, Math.min(blockG + 1, stepG));
      paintLines([["2027", digitY]], digitSize);
      dPts = sample(stepD, 1, Math.min(blockD + 1, stepD));
      total = gPts.length + dPts.length;
    }

    // Gán điểm xuất phát (tâm các vụ nổ mở màn) + thông số chuyển động ease-in-out
    const centers = SALVO.map(s => ({ x: s.x * W, y: s.y * H }));
    const maxDist = Math.max(W, H);
    const span = Math.max(0.6, GATHER_END - GATHER_START);
    const all = gPts.concat(dPts);
    for(const p of all){
      let best = 0, bd = Infinity;
      for(let i = 0; i < centers.length; i++){
        const d = Math.abs(centers[i].x - p.tx) + Math.abs(centers[i].y - p.ty) * 0.6;
        if(d < bd){ bd = d; best = i; }
      }
      const c = centers[best];
      p.sx = c.x + R(-10, 10) * S;
      p.sy = c.y + R(-10, 10) * S;
      const dist = Math.hypot(p.tx - p.sx, p.ty - p.sy) / maxDist;
      p.delay = (R(0, 0.16) + dist * 0.18) * span;   // xuất phát lệch nhau
      p.dur = R(0.50, 0.64) * span;                   // thời gian bay về đích
      p.arc = R(-1, 1) * (18 + 46 * R(0, 1)) * S;     // độ cong mềm của đường bay
      p.ph = R(0, 6.28);
      p.sp = R(1.6, 4.2);
      // Thông số pha tan rớt sau khi giữ chữ đủ lâu
      p.fdelay = R(0, 0.14) * TEXT_FALL;   // các hạt rụng lệch nhau
      p.fdur = R(0.68, 0.82) * TEXT_FALL;  // thời gian rơi của mỗi hạt
      p.fg = R(45, 75) * S;                // gia tốc rơi (dịu để thấy rõ chữ rớt xuống)
      p.fdx = R(-16, 16) * S;              // trôi ngang nhẹ
      p.fpop = R(-12, 10) * S;             // bật nhẹ lúc rời chữ
      p.fph = R(0, 6.28);
    }
    textTargets = all;
  }

  /* ---------- Tên lửa ---------- */
  const rockets = [];
  const bursts = [];
  const noise = new Float32Array(110);
  {
    rng = mulberry32(42);
    for(let i = 0; i < 110; i++) noise[i] = (rng() * 2 - 1) + (rng() * 2 - 1);
  }

  function launchRocket(x1, y1, rise, pal, cfg){
    rockets.push({
      x0: clamp(x1, W * 0.06, W * 0.94),
      y0: deckY + 6,           // xuất phát từ phía sau cầu
      x1, y1, rise, pal,
      cfg: cfg || {},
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
    if(hy < deckY - 10) cross(hx, hy, 1.5);
  }

  /* ---------- Pháo hoa liễu + vệ tinh ---------- */
  const SATELLITES = [
    { dx: -135, dy: -31, delay: 1.4 },
    { dx: 112, dy: -84, delay: 1.75 },
    { dx: 19, dy: 56, delay: 2.25 },
    { dx: 162, dy: 28, delay: 2.9 },
    { dx: -85, dy: -106, delay: 3.16 },
  ];

  function makeBurst(x, y, pal, cfg){
    cfg = cfg || {};
    const big = cfg.big !== false;
    const power = cfg.power != null ? cfg.power : (big ? 1 : 0.56);
    const n = cfg.n != null ? cfg.n : (big ? (W < 420 ? 900 : 1100) : 300);
    const L = big ? 24 : 14;
    const shortLife = !!cfg.short;
    const lifeMin = shortLife ? 1.9 : (big ? 7.2 : 1.7);
    const lifeMax = shortLife ? 3.0 : (big ? 13.1 : 2.9);
    const withSats = cfg.sats !== false && big;

    const b = {
      x, y, age: 0, pal, big, power, short: shortLife, n, L, sats: [],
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
      b.life[i] = shortLife
        ? R(lifeMin, lifeMax)
        : (big ? (R(lifeMin, lifeMax) - b.vy[i] * 0.005 / S) : R(lifeMin, lifeMax));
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
    if(withSats){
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
          // Phân bố đĩa tròn đều cho chùm vệ tinh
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
      const rr = Math.round(7 * S * (1 - Math.exp(-a * 14)));
      const inten = Math.exp(-a * 9) * 0.8;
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

  /* ============================================================
     HẠT SÁNG TỤ THÀNH CHỮ: ease-in-out từ tâm vụ nổ về tọa độ đích
     ============================================================ */
  function drawBlock(x, y, p, br){
    const c = p.kind === 1 ? TEXT_GOLD : TEXT_GREET;
    let r = c[0] * br, g = c[1] * br, b = c[2] * br;
    if(r > 255) r = 255;
    if(g > 255) g = 255;
    if(b > 255) b = 255;
    r |= 0; g |= 0; b |= 0;
    const bs = p.block;
    const x0 = Math.round(x - bs / 2);
    const y0 = Math.round(y - bs / 2);
    for(let dy = 0; dy < bs; dy++){
      for(let dx = 0; dx < bs; dx++){
        putDust(x0 + dx, y0 + dy, r, g, b);
      }
    }
  }

  /* Một chấm sáng đơn (dùng cho vệt đuôi hạt đang bay) */
  function drawDot(x, y, kind, br){
    const c = kind === 1 ? TEXT_GOLD : TEXT_GREET;
    let r = c[0] * br, g = c[1] * br, b = c[2] * br;
    if(r > 255) r = 255;
    if(g > 255) g = 255;
    if(b > 255) b = 255;
    putDust(Math.round(x), Math.round(y), r | 0, g | 0, b | 0);
  }

  function drawText(t){
    if(t < GATHER_START) return;
    const falling = t >= TEXT_END;

    for(let i = 0; i < textTargets.length; i++){
      const p = textTargets[i];

      /* ---- Pha tan rớt: hạt rời vị trí chữ, rơi xuống và mờ dần ---- */
      if(falling){
        const ft = t - TEXT_END - p.fdelay;
        if(ft <= 0){
          // Chưa rời: vẫn đứng ở đích nhưng mờ dần chờ rụng
          const waitFade = clamp(1 - (t - TEXT_END) / Math.max(0.3, p.fdelay + p.fdur), 0, 1);
          if(waitFade > 0.04) drawBlock(p.tx, p.ty, p, waitFade);
          continue;
        }
        if(ft >= p.fdur) continue;
        const k = ft / p.fdur;
        // Rơi nhanh dần + trôi ngang nhẹ + rung lăn tăn như tàn lửa
        const x = p.tx + p.fdx * ft + Math.sin(ft * 4 + p.fph) * 3 * S;
        const y = p.ty + p.fpop * ft + 0.5 * p.fg * ft * ft;
        const fade = Math.max(0, 1 - k);
        const br = fade * (0.85 + 0.30 * Math.sin(t * 14 + p.fph));
        if(br <= 0.05) continue;
        // Đuôi mờ phía trên + hạt sáng; đầu pha vẫn còn dạng khối rồi tan dần
        if(ft > 0.06){
          const t0 = ft - 0.06;
          drawDot(p.tx + p.fdx * t0 + Math.sin(t0 * 4 + p.fph) * 3 * S,
                  p.ty + p.fpop * t0 + 0.5 * p.fg * t0 * t0, p.kind, br * 0.38);
        }
        drawDot(x, y, p.kind, br);
        if(k < 0.5) drawBlock(x, y, p, br * (1 - k / 0.5));
        continue;
      }

      const raw = (t - GATHER_START - p.delay) / p.dur;
      if(raw <= 0) continue;

      if(raw < 1){
        // Đang bay: ease-in-out + cung cong mềm về đích
        const e = raw < 0.5
          ? 4 * raw * raw * raw
          : 1 - Math.pow(-2 * raw + 2, 3) / 2;
        const dx = p.tx - p.sx, dy = p.ty - p.sy;
        const len = Math.hypot(dx, dy) || 1;
        const curve = Math.sin(Math.PI * e) * p.arc;
        const x = p.sx + dx * e + (-dy / len) * curve;
        const y = p.sy + dy * e + (dx / len) * curve;
        const fadeIn = Math.min(1, raw * 14);
        const br = fadeIn * (0.92 + 0.22 * Math.sin(t * 16 + p.ph));
        // Vệt đuôi mờ phía sau để hạt trông như dòng sáng bay về chữ
        const e1 = Math.max(0, e - 0.035), e2 = Math.max(0, e - 0.07);
        const c1 = Math.sin(Math.PI * e1) * p.arc;
        const c2 = Math.sin(Math.PI * e2) * p.arc;
        drawDot(p.sx + dx * e2 + (-dy / len) * c2, p.sy + dy * e2 + (dx / len) * c2, p.kind, br * 0.20);
        drawDot(p.sx + dx * e1 + (-dy / len) * c1, p.sy + dy * e1 + (dx / len) * c1, p.kind, br * 0.42);
        // Đang bay chỉ là hạt sáng nhỏ; gần tới đích mới đặc dần thành khối
        drawDot(x, y, p.kind, br * 1.1);
        if(raw > 0.86) drawBlock(x, y, p, br * ((raw - 0.86) / 0.14));
        continue;
      }

      // Đã tụ xong: khối LED lấp lánh nhẹ
      const shimmer = p.kind === 1
        ? 0.86 + 0.16 * Math.sin(t * 2.6 + p.ph)
        : 0.84 + 0.14 * Math.sin(t * 2.0 + p.ph);
      drawBlock(p.tx, p.ty, p, shimmer);

      // Chớp sao 4 cánh thưa trên chữ
      const s = Math.sin(t * p.sp + p.ph);
      if(s > 0){
        const s2 = s * s, s4 = s2 * s2, s8 = s4 * s4, s16 = s8 * s8;
        const blink = s16 * s4 * s2; // s^22
        if(blink > 0.42) cross(p.tx, p.ty, blink * (p.kind === 1 ? 1.05 : 0.92));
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
    sctx.fillStyle = "rgb(7,8,16)";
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
    // Vệt sáng màu loang dưới chân pháo hoa
    sctx.globalCompositeOperation = "lighter";
    for(const b of bursts){
      const inten = Math.exp(-b.age * 0.5) * (b.big ? 0.42 : 0.22) * (b.power || 1);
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

  /* ============================================================
     KỊCH BẢN PHÁO HOA
     0s → ~4.5s: loạt pháo mở màn
     ~4.8s → ~9.6s: hạt sáng tụ thành chữ CHÚC MỪNG NĂM MỚI / 2027
     sau 10s: giữ chữ + pháo phụ hai bên cánh
     ============================================================ */
  const SALVO = [
    { x: 0.50, y: 0.34, rise: 1.35, pal: "gold",    big: true,  power: 1.00 },
    { x: 0.24, y: 0.28, rise: 1.40, pal: "red",     big: true,  power: 0.90 },
    { x: 0.76, y: 0.30, rise: 1.45, pal: "gold",    big: true,  power: 0.95 },
    { x: 0.38, y: 0.19, rise: 1.50, pal: "pink",    big: true,  power: 0.85 },
    { x: 0.62, y: 0.21, rise: 1.50, pal: "white",   big: true,  power: 0.85 },
    { x: 0.18, y: 0.36, rise: 1.55, pal: "emerald", big: false, power: 0.62 },
    { x: 0.82, y: 0.36, rise: 1.60, pal: "blue",    big: false, power: 0.62 },
    { x: 0.50, y: 0.40, rise: 1.55, pal: "gold",    big: true,  power: 0.95 },
  ];

  let showT = 0, last = performance.now(), paused = false;
  let salvoIdx = 0, nextSide = SIDE_START;

  function resetShow(){
    rockets.length = 0;
    bursts.length = 0;
    showT = 0;
    last = performance.now();
    salvoIdx = 0;
    nextSide = SIDE_START;
  }

  /* Hết vòng (chữ đã tan rớt xong): chạy lại từ đầu, không đụng tới clock của frame */
  function restartCycle(){
    rockets.length = 0;
    bursts.length = 0;
    showT = 0;
    salvoIdx = 0;
    nextSide = SIDE_START;
  }

  function update(dt){
    showT += dt;

    // Loạt pháo mở màn (0s → ~4.5s)
    while(salvoIdx < SALVO.length && showT >= 0.1 + salvoIdx * SALVO_STEP){
      const s = SALVO[salvoIdx];
      const pal = PAL_BY_NAME[s.pal] || GOLD;
      launchRocket(W * s.x, H * s.y, s.rise, pal, {
        big: s.big, power: s.power, short: true, sats: s.big,
      });
      salvoIdx++;
    }

    // Sau 10s: pháo phụ cỡ vừa/nhỏ ở hai bên cánh trái & phải
    if(showT >= nextSide){
      const left = R(0, 1) < 0.5;
      const sx = left ? W * R(0.05, 0.15) : W * R(0.85, 0.95);
      const sy = H * R(0.50, 0.64);
      const pal = PALETTES[1 + Math.floor(R(0, PALETTES.length - 1))];
      launchRocket(sx, sy, R(1.1, 1.5), pal, {
        big: false, power: R(0.34, 0.48), n: 300, short: true, sats: false,
      });
      nextSide = showT + R(SIDE_MIN, SIDE_MAX);
    }

    for(let i = rockets.length - 1; i >= 0; i--){
      const r = rockets[i];
      if(showT - r.t0 >= r.rise){
        makeBurst(r.x1, r.y1, r.pal, r.cfg);
        rockets.splice(i, 1);
      }
    }
    for(let i = bursts.length - 1; i >= 0; i--){
      const b = bursts[i];
      b.age += dt;
      const maxAge = b.short ? 5.6 : (b.big ? 14.5 : 3.6);
      if(b.age > maxAge) bursts.splice(i, 1);
    }

    // Chữ đã giữ đủ lâu và tan rớt xong → tự chạy lại màn pháo mở màn
    if(showT >= CYCLE_END) restartCycle();
  }

  function render(){
    // 1) Nền tĩnh
    sctx.globalCompositeOperation = "source-over";
    sctx.globalAlpha = 1;
    sctx.drawImage(baseC, 0, 0);

    // 2) Sao nhấp nháy
    drawTwinkleStars(showT);

    // 3) Xoá buffer dust rồi vẽ tên lửa + pháo hoa + chữ tụ
    dust.fill(0);
    for(const r of rockets) drawRocket(r);
    for(const b of bursts) drawBurst(b);
    drawText(showT);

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
    pylonH = Math.round(H * 0.30);
    pylonW = Math.max(10, Math.min(26, Math.round(W * 0.036)));
    if(pylonW % 2) pylonW++;
    pylonL = Math.round(W * 0.27);
    pylonR = Math.round(W * 0.73);
    pylonTop = deckY - pylonH;

    scene.width = W; scene.height = H;
    glow.width = W; glow.height = H;
    dustC.width = W; dustC.height = H;
    baseC.width = W; baseC.height = H;
    dustImg = dctx.createImageData(W, H);
    dust = dustImg.data;

    buildBase();
    buildStars();
    buildTextTargets();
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

  /* Chạm / click vào bầu trời để bắn thêm pháo hoa (không ảnh hưởng chữ) */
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
    launchRocket(x, y, 1.25, pal, { big: false, power: 0.72, n: 380, short: true, sats: false });
  });

  resize();
  hintTimer = setTimeout(() => hint.classList.add("show"), 600);
  setTimeout(hideHint, 7000);
  requestAnimationFrame((t) => { last = t; frame(t); });
})();
