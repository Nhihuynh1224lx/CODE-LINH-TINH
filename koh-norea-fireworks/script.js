/* ============================================================
   CHÚC MỪNG NĂM MỚI 2027 — Pháo hoa pixel art trên cầu
   Trời đêm → hoàng hôn cam · cầu khung thép chữ H + dây văng đỏ
   · dầm cầu LED xanh trắng · mặt nước phản chiếu gợn sóng
   · đếm ngược 01:00 làm tối cầu → 00:00 bừng sáng + pháo SALVO
   · hạt sáng tụ thành chữ CHÚC MỪNG NĂM MỚI / 2027 → giữ 330s → tan rớt
   · nhạc nền YouTube + tiếng phóng/nổ pháo Web Audio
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
  const COUNTDOWN_SECONDS = 60;       // đếm ngược trước khi bắn pháo hoa (giây)
  const COUNTDOWN_DIM = 0.78;         // độ tối phủ lên cầu lúc đếm ngược (0..1)
  const LOOP_WITH_COUNTDOWN = false;  // false: hết CYCLE_END lặp lại phần pháo hoa + chữ
  const DIM_FADE = 0.8;               // thời gian bừng sáng khi về 00:00 (giây)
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
  const COUNTDOWN_CLOCK = [255, 240, 214]; // màu trắng ấm của đồng hồ mm:ss
  const COUNTDOWN_DIGIT_TOP = [255, 246, 214]; // đỉnh số lớn 10..1: trắng kem
  const COUNTDOWN_DIGIT_MID = [255, 206, 104]; // giữa số: vàng kim
  const COUNTDOWN_DIGIT_BOT = [228, 152, 60];  // chân số: hổ phách
  const COUNTDOWN_RING = [255, 228, 164];      // vòng đếm vàng champagne
  const COUNTDOWN_CAPTION = [255, 226, 180];   // dòng chữ nhỏ "BẮT ĐẦU SAU"
  const TEXT_END = GATHER_END + TEXT_HOLD;  // bắt đầu tan chữ
  const CYCLE_END = TEXT_END + TEXT_FALL;   // hết vòng → tự chạy lại màn pháo mở màn

  /* ====== NHẠC YOUTUBE & ÂM THANH PHÁO HOA — CHỈNH NHANH ====== */
  const YOUTUBE_VIDEO_ID = "-NoDAWr6g9g"; // video nhạc nền ("Ngày Tết Quê Em - Nhạc Không Lời")
  const MUSIC_TRIGGER = "at_zero";        // "at_zero" (ngay 00:00) | "after_text" (sau khi tụ chữ)
  const MUSIC_VOLUME = 75;                // âm lượng YouTube 0..100
  const MUSIC_LOOP = true;                // tự phát lại nếu video hết khi chữ còn hiện
  const FIREWORK_VOLUME = 0.55;           // âm lượng tiếng pháo Web Audio
  const SIDE_FIREWORK_SCALE = 0.7;        // giảm âm lượng pháo phụ hai bên / click tay
  const ENABLE_COUNTDOWN_TICK = false;    // bật tiếng tíc-tắc đếm ngược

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

    // 1) Trời đêm sang trọng: xanh navy thẫm trên cao → xanh sapphire hoàng gia ở chân trời
    const sky = bctx.createLinearGradient(0, 0, 0, deckY);
    sky.addColorStop(0, "#04060f");
    sky.addColorStop(0.42, "#070c1e");
    sky.addColorStop(0.70, "#0c1533");
    sky.addColorStop(0.88, "#152350");
    sky.addColorStop(1, "#1f3070");
    bctx.fillStyle = sky;
    bctx.fillRect(0, 0, W, deckY + 1);

    // Quầng sapphire sâu phía sau thân cầu
    const warm = bctx.createRadialGradient(W * 0.5, deckY - 4, 0, W * 0.5, deckY - 4, Math.max(W * 0.72, 230));
    warm.addColorStop(0, "rgba(72,98,220,0.42)");
    warm.addColorStop(0.5, "rgba(40,58,150,0.24)");
    warm.addColorStop(1, "rgba(20,30,80,0)");
    bctx.fillStyle = warm;
    bctx.fillRect(0, 0, W, deckY);

    // Ánh vàng champagne mảnh ngay chân trời sau cầu (điểm nhấn sang trọng)
    const goldGlow = bctx.createRadialGradient(W * 0.5, deckY, 0, W * 0.5, deckY, Math.max(W * 0.55, 180));
    goldGlow.addColorStop(0, "rgba(245,198,120,0.22)");
    goldGlow.addColorStop(0.55, "rgba(245,198,120,0.08)");
    goldGlow.addColorStop(1, "rgba(245,198,120,0)");
    bctx.fillStyle = goldGlow;
    bctx.fillRect(0, 0, W, deckY);

    // 2) Sao nền (tĩnh, sắc trắng-xanh lạnh cho hợp nền sapphire)
    for(let i = 0; i < 460; i++){
      const x = Math.floor(R(0, W));
      const y = Math.floor(Math.pow(R(0, 1), 1.3) * (deckY * 0.72));
      const b = Math.floor(R(14, 66));
      bctx.fillStyle = `rgb(${b},${b},${Math.min(255, b + 22)})`;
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
      sctx.fillStyle = `rgb(${v},${v},${Math.min(255, v + 22)})`;
      sctx.fillRect(s.x, s.y, 1, 1);
    }
  }

  /* ============================================================
     MẪU CHỮ PIXEL TỪ CANVAS ẨN (giữ đầy đủ dấu tiếng Việt)
     ============================================================ */
  const tcan = document.createElement("canvas");
  const tctx = tcan.getContext("2d", { willReadFrequently: true });
  let textTargets = [];   // mỗi phần tử: { tx, ty, kind, block, sx, sy, delay, dur, arc, ph, sp, ... }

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

  /* ============================================================
     ĐẾM NGƯỢC: cache pixel đồng hồ / số lớn từ canvas ẩn (tcan/tctx)
     ============================================================ */
  const cdCache = new Map();   // key: chuỗi hiển thị ("01:00", "10"...) → { pts, cy, isClock }
  let cdBurst = null;          // hiệu ứng bung tan hạt của số cuối khi về 00:00

  function cdStr(sec){
    return sec > 10
      ? String(Math.floor(sec / 60)).padStart(2, "0") + ":" + String(sec % 60).padStart(2, "0")
      : String(sec);
  }

  /* Vẽ chữ có giãn cách ký tự (cho dòng caption nhỏ) */
  function fillSpacedText(c, text, cx, y, spacing){
    const widths = [];
    let total = 0;
    for(const ch of text){
      const w = c.measureText(ch).width;
      widths.push(w);
      total += w + spacing;
    }
    total -= spacing;
    let x = cx - total / 2;
    let i = 0;
    for(const ch of text){
      c.fillText(ch, x + widths[i] / 2, y);
      x += widths[i] + spacing;
      i++;
    }
  }

  /* Lấy mẫu pixel cho một chuỗi đếm ngược; chỉ gọi khi đổi chuỗi hoặc resize() */
  function buildCountdownTargets(str){
    const portrait = W < 470;
    const maxW = W - 34;
    const topLimit = 24;
    const bottomLimit = pylonTop - 26;
    const availH = Math.max(120, bottomLimit - topLimit);
    const cx = Math.round(W / 2);
    const fontStack = '"Segoe UI", "Arial", "Tahoma", "Noto Sans", sans-serif';
    const isClock = str.indexOf(":") >= 0;

    tcan.width = W;
    tcan.height = H;
    tctx.clearRect(0, 0, W, H);
    tctx.fillStyle = "#ffffff";
    tctx.textAlign = "center";
    tctx.textBaseline = "middle";

    /* Lấy mẫu ô lưới từ nội dung đang vẽ trên tcan */
    const sampleFromCanvas = (st, kind, block) => {
      const img = tctx.getImageData(0, 0, W, H).data;
      const out = [];
      for(let yy0 = 0; yy0 < H; yy0 += st){
        const yEnd = Math.min(H, yy0 + st);
        for(let xx0 = 0; xx0 < W; xx0 += st){
          const xEnd = Math.min(W, xx0 + st);
          let hit = false;
          for(let yy = yy0; yy < yEnd && !hit; yy++){
            for(let xx = xx0; xx < xEnd; xx++){
              if(img[(yy * W + xx) * 4 + 3] > 110){ hit = true; break; }
            }
          }
          if(hit) out.push({ x: xx0 + (st >> 1), y: yy0 + (st >> 1), kind, block });
        }
      }
      return out;
    };

    if(isClock){
      // ---- Đồng hồ mm:ss (60 → 11 giây): trắng ấm như cũ ----
      let size = Math.min(W * 0.27, availH * 0.46);
      tctx.font = `900 ${Math.round(size)}px ${fontStack}`;
      const w = tctx.measureText(str).width;
      if(w > maxW) size *= maxW / w;
      size = Math.max(12, Math.floor(size));
      const cy = Math.round(topLimit + availH * 0.40);
      tctx.font = `900 ${size}px ${fontStack}`;
      tctx.fillText(str, cx, cy);
      let step = portrait ? 3 : 4;
      let block = 2;
      let pts = sampleFromCanvas(step, 0, block);
      let guard = 0;
      while(pts.length > 2600 && guard++ < 4){
        step += 1;
        block = Math.min(block + 1, step);
        pts = sampleFromCanvas(step, 0, block);
      }
      for(let i = 0; i < pts.length; i++){
        pts[i].ph = (i * 2.399963) % 6.283;
        pts[i].sp = 1.6 + ((i * 0.618) % 1) * 2.2;
      }
      return { pts, cy, isClock: true };
    }

    // ---- 10 giây cuối: caption nhỏ + số lớn nét mảnh + vòng đếm ----
    // 1) Caption "BẮT ĐẦU SAU" (kind 2)
    const capSize = Math.max(13, Math.min(Math.round(W * 0.052), Math.round(availH * 0.085)));
    const capY = Math.round(topLimit + availH * 0.075);
    tctx.font = `800 ${capSize}px ${fontStack}`;
    fillSpacedText(tctx, "BẮT ĐẦU SAU", cx, capY, Math.max(2, Math.round(capSize * 0.22)));
    const capPts = sampleFromCanvas(2, 2, 1);

    // 2) Số lớn (kind 1): mẫu bước 3, khối 2px cho nét thanh và tinh xảo
    tctx.clearRect(0, 0, W, H);
    let dSize = Math.min(W * 0.50, availH * 0.62);
    tctx.font = `900 ${Math.round(dSize)}px ${fontStack}`;
    const dw = tctx.measureText(str).width;
    if(dw > maxW * 0.86) dSize *= (maxW * 0.86) / dw;
    dSize = Math.max(24, Math.floor(dSize));
    const dCy = Math.round(topLimit + availH * 0.58);
    tctx.font = `900 ${dSize}px ${fontStack}`;
    tctx.fillText(str, cx, dCy);
    let dStep = 3;
    let dBlock = 2;
    let dPts = sampleFromCanvas(dStep, 1, dBlock);
    let guard = 0;
    while(dPts.length > 2200 && guard++ < 4){
      dStep += 1;
      dBlock = Math.min(dBlock + 1, dStep);
      dPts = sampleFromCanvas(dStep, 1, dBlock);
    }
    // Bbox số để tô gradient dọc + tính vòng đếm quanh số
    let x0 = W, x1 = 0, y0 = H, y1 = 0;
    for(const p of dPts){
      if(p.x < x0) x0 = p.x;
      if(p.x > x1) x1 = p.x;
      if(p.y < y0) y0 = p.y;
      if(p.y > y1) y1 = p.y;
    }
    if(!dPts.length){ x0 = cx - 20; x1 = cx + 20; y0 = dCy - 20; y1 = dCy + 20; }
    const ringCx = (x0 + x1) / 2;
    const ringCy = (y0 + y1) / 2;
    const ringR = Math.max((x1 - x0) / 2, (y1 - y0) / 2) * 1.16 + 8 * S;
    const all = capPts.concat(dPts);
    for(let i = 0; i < all.length; i++){
      all[i].ph = (i * 2.399963) % 6.283;
      all[i].sp = 1.6 + ((i * 0.618) % 1) * 2.2;
    }
    return {
      pts: all, cy: dCy, isClock: false,
      digitY0: y0, digitY1: y1,
      ringCx, ringCy, ringR,
    };
  }

  /* Vẽ vài pixel khối theo một màu cho trước (caption / số) */
  function putBlockPx(p, col, br){
    const r = Math.min(255, col[0] * br) | 0;
    const g = Math.min(255, col[1] * br) | 0;
    const b = Math.min(255, col[2] * br) | 0;
    const bs = p.block;
    const x0 = Math.round(p.x - bs / 2);
    const y0 = Math.round(p.y - bs / 2);
    for(let dy = 0; dy < bs; dy++){
      for(let dx = 0; dx < bs; dx++) putDust(x0 + dx, y0 + dy, r, g, b);
    }
  }

  /* Vẽ đồng hồ đếm ngược vào buffer dust (hưởng bloom #glow + phản chiếu nước) */
  function drawCountdown(){
    const sec = Math.max(1, Math.ceil(countdownLeft));
    const str = cdStr(sec);
    let entry = cdCache.get(str);
    if(!entry){
      entry = buildCountdownTargets(str);
      cdCache.set(str, entry);
    }
    const pts = entry.pts;
    const isClock = entry.isClock;
    const pop = Math.exp(-Math.max(0, envT - cdPopT) * 7);   // bung sáng nhẹ khi đổi số

    if(isClock){
      // ---- 60 → 11 giây: trắng ấm nhấp nháy nhẹ như cũ ----
      for(let i = 0; i < pts.length; i++){
        const p = pts[i];
        const br = 0.86 + 0.14 * Math.sin(envT * 2.2 + p.ph);
        const r = Math.min(255, COUNTDOWN_CLOCK[0] * br) | 0;
        const g = Math.min(255, COUNTDOWN_CLOCK[1] * br) | 0;
        const b = Math.min(255, COUNTDOWN_CLOCK[2] * br) | 0;
        const bs = p.block;
        const x0 = Math.round(p.x - bs / 2);
        const y0 = Math.round(p.y - bs / 2);
        for(let dy = 0; dy < bs; dy++){
          for(let dx = 0; dx < bs; dx++) putDust(x0 + dx, y0 + dy, r, g, b);
        }
        const s = Math.sin(envT * p.sp + p.ph);
        if(s > 0){
          const s2 = s * s, s4 = s2 * s2, s8 = s4 * s4, s16 = s8 * s8;
          const blink = s16 * s4 * s2; // s^22
          if(blink > 0.42) cross(p.x, p.y, blink * 0.9);
        }
      }
      return;
    }

    // ---- 10 giây cuối: số gradient vàng kim + caption champagne + vòng đếm mảnh ----
    const frac = clamp(countdownLeft - (sec - 1), 0, 1);   // phần còn lại của giây hiện tại (1 → 0)
    const ySpan = Math.max(1, entry.digitY1 - entry.digitY0);

    for(let i = 0; i < pts.length; i++){
      const p = pts[i];
      if(p.kind === 2){
        // Caption nhỏ "BẮT ĐẦU SAU" màu champagne dịu
        const br = 0.78 + 0.12 * Math.sin(envT * 1.8 + p.ph);
        putBlockPx(p, COUNTDOWN_CAPTION, br);
        continue;
      }
      // Số lớn: gradient dọc (trắng kem trên → vàng kim giữa → hổ phách dưới)
      const f = clamp((p.y - entry.digitY0) / ySpan, 0, 1);
      let r, g, b;
      if(f < 0.5){
        const k = f / 0.5;
        r = COUNTDOWN_DIGIT_TOP[0] + (COUNTDOWN_DIGIT_MID[0] - COUNTDOWN_DIGIT_TOP[0]) * k;
        g = COUNTDOWN_DIGIT_TOP[1] + (COUNTDOWN_DIGIT_MID[1] - COUNTDOWN_DIGIT_TOP[1]) * k;
        b = COUNTDOWN_DIGIT_TOP[2] + (COUNTDOWN_DIGIT_MID[2] - COUNTDOWN_DIGIT_TOP[2]) * k;
      }else{
        const k = (f - 0.5) / 0.5;
        r = COUNTDOWN_DIGIT_MID[0] + (COUNTDOWN_DIGIT_BOT[0] - COUNTDOWN_DIGIT_MID[0]) * k;
        g = COUNTDOWN_DIGIT_MID[1] + (COUNTDOWN_DIGIT_BOT[1] - COUNTDOWN_DIGIT_MID[1]) * k;
        b = COUNTDOWN_DIGIT_MID[2] + (COUNTDOWN_DIGIT_BOT[2] - COUNTDOWN_DIGIT_MID[2]) * k;
      }
      const br = (0.92 + 0.10 * Math.sin(envT * 2.6 + p.ph)) * (1 + 0.14 * pop);
      let rr = r * br, gg = g * br, bb = b * br;
      if(rr > 255) rr = 255;
      if(gg > 255) gg = 255;
      if(bb > 255) bb = 255;
      const bs = p.block;
      const x0 = Math.round(p.x - bs / 2);
      const y0 = Math.round(p.y - bs / 2);
      for(let dy = 0; dy < bs; dy++){
        for(let dx = 0; dx < bs; dx++) putDust(x0 + dx, y0 + dy, rr | 0, gg | 0, bb | 0);
      }
      // Lấp lánh thưa, rõ hơn lúc đổi giây cho đỡ rối mắt
      const s = Math.sin(envT * p.sp + p.ph);
      if(s > 0){
        const s2 = s * s, s4 = s2 * s2, s8 = s4 * s4, s16 = s8 * s8;
        const blink = s16 * s4 * s2; // s^22
        if(blink > 0.55) cross(p.x, p.y, blink * (0.85 + 0.35 * pop));
      }
    }

    // Vòng đếm mảnh quanh số: 72 chấm, phần còn lại của giây sáng vàng champagne
    const ringN = 72;
    const rc = COUNTDOWN_RING;
    for(let i = 0; i < ringN; i++){
      const a = -Math.PI / 2 + (i / ringN) * Math.PI * 2;
      const rx = Math.round(entry.ringCx + Math.cos(a) * entry.ringR);
      const ry = Math.round(entry.ringCy + Math.sin(a) * entry.ringR);
      if((i / ringN) <= frac){
        const br = 0.85 + 0.15 * Math.sin(envT * 3 + i * 0.6);
        const r = Math.min(255, rc[0] * br) | 0;
        const g = Math.min(255, rc[1] * br) | 0;
        const b = Math.min(255, rc[2] * br) | 0;
        putDust(rx, ry, r, g, b);
        putDust(rx + 1, ry, r, g, b);
        putDust(rx, ry + 1, r, g, b);
        putDust(rx + 1, ry + 1, r, g, b);
      }else{
        putDust(rx, ry, 64, 78, 122);   // chấm mờ cho phần đã chạy qua
      }
    }
    // Đầu vệt sáng chạy theo vòng (mút cuối phần còn lại)
    const leadA = -Math.PI / 2 + frac * Math.PI * 2;
    const lx = entry.ringCx + Math.cos(leadA) * entry.ringR;
    const ly = entry.ringCy + Math.sin(leadA) * entry.ringR;
    cross(lx, ly, 1.2 + 0.9 * pop);
    putDust(Math.round(lx), Math.round(ly), 255, 250, 235);

    // Sóng vòng bung nhẹ mỗi lần nhảy giây
    if(pop > 0.05){
      const e = 1 - pop;                    // 0 → 1
      const rr2 = entry.ringR * (1 + 0.20 * e);
      const br2 = pop * 0.85;
      const r2 = Math.min(255, rc[0] * br2) | 0;
      const g2 = Math.min(255, rc[1] * br2) | 0;
      const b2 = Math.min(255, rc[2] * br2) | 0;
      const n2 = 56;
      for(let i = 0; i < n2; i++){
        const a = (i / n2) * Math.PI * 2;
        putDust(Math.round(entry.ringCx + Math.cos(a) * rr2), Math.round(entry.ringCy + Math.sin(a) * rr2), r2, g2, b2);
      }
    }
  }

  /* Tạo hiệu ứng bung tan hạt của số cuối khi về 00:00 */
  function spawnCountdownBurst(entry){
    const cx = W / 2, cy = entry.cy;
    const pts = entry.pts;
    const vx = new Float32Array(pts.length), vy = new Float32Array(pts.length);
    for(let i = 0; i < pts.length; i++){
      const dx = pts[i].x - cx, dy = pts[i].y - cy;
      const ang = Math.atan2(dy, dx) + R(-0.5, 0.5);
      const sp = R(0.8, 2.2);
      vx[i] = Math.cos(ang) * (Math.abs(dx) + 26 * S) * sp;
      vy[i] = Math.sin(ang) * (Math.abs(dy) + 20 * S) * sp - R(8, 26) * S;
    }
    cdBurst = { pts, vx, vy, t0: envT, cx, cy, dur: 0.7 };
  }

  /* Vẽ hiệu ứng bung tan số cuối (chạy đầu pha show) */
  function drawCountdownBurst(){
    const age = envT - cdBurst.t0;
    if(age > cdBurst.dur){ cdBurst = null; return; }
    const k = age / cdBurst.dur;
    const e = 1 - Math.pow(1 - k, 3);
    const fade = 1 - k;
    const pts = cdBurst.pts;
    for(let i = 0; i < pts.length; i++){
      const p = pts[i];
      const x = p.x + cdBurst.vx[i] * e;
      const y = p.y + cdBurst.vy[i] * e + 30 * S * k * k;
      const br = fade * (0.9 + 0.2 * Math.sin(envT * 20 + p.ph));
      const c = ((i * 37) % 100) < 30 ? [255, 150, 90] : [255, 226, 150];
      let r = c[0] * br, g = c[1] * br, b = c[2] * br;
      if(r > 255) r = 255;
      if(g > 255) g = 255;
      if(b > 255) b = 255;
      r |= 0; g |= 0; b |= 0;
      if(k < 0.4){
        const bs = p.block;
        const x0 = Math.round(x - bs / 2), y0 = Math.round(y - bs / 2);
        for(let dy = 0; dy < bs; dy++){
          for(let dx = 0; dx < bs; dx++) putDust(x0 + dx, y0 + dy, r, g, b);
        }
      }else{
        putDust(Math.round(x), Math.round(y), r, g, b);
      }
    }
    cross(cdBurst.cx, cdBurst.cy, 3.2 * (1 - k));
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
    // Tiếng phóng tên lửa (nhỏ hơn với pháo phụ / click tay)
    playLaunchSound(rise, (cfg && cfg.big === false) ? SIDE_FIREWORK_SCALE : 1);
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
    // Tiếng pháo nổ (pháo lớn trầm hơn pháo nhỏ / click tay)
    playBurstSound(cfg);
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
    sctx.fillStyle = "rgb(5,8,20)";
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
     sau 10s: giữ chữ + pháo phụ hai bên cánh; giữ 330s rồi tan rớt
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

  /* ---------- Trạng thái & thời gian ---------- */
  let phase = "countdown";          // "countdown" | "show"
  let envT = 0;                     // thời gian môi trường: sao, xe, nước luôn chạy
  let countdownLeft = COUNTDOWN_SECONDS;
  let dimAlpha = COUNTDOWN_DIM;     // độ tối phủ lên cầu
  let dimFade = 0;                  // tiến độ bừng sáng 0..1 sau 00:00
  let cdPopT = 0;                   // mốc envT lần đổi số gần nhất (bung sáng nhẹ)
  let cdLastSec = COUNTDOWN_SECONDS;

  let showT = 0, last = performance.now(), paused = false;
  let salvoIdx = 0, nextSide = SIDE_START;

  /* ============================================================
     NHẠC NỀN YOUTUBE (IFrame Player API)
     ============================================================ */
  const HINT_UNLOCK = "Chạm màn hình để bật nhạc & tiếng pháo hoa 🔊";
  const HINT_FIRE = "Chạm vào bầu trời để bắn pháo hoa ✨";

  let ytPlayer = null, ytReady = false, ytPlaying = false;
  let ytPriming = false, ytPrimed = false, ytError = false;
  let musicStarted = false, pendingMusicStart = false;
  let soundEnabled = true;
  let musicVolCur = 0;

  window.onYouTubeIframeAPIReady = function(){
    if(!window.YT || !window.YT.Player) return;
    try{
      ytPlayer = new YT.Player("yt-player", {
        width: "1", height: "1",
        videoId: YOUTUBE_VIDEO_ID,
        playerVars: {
          autoplay: 0, controls: 0, disablekb: 1, fs: 0,
          playsinline: 1, rel: 0, modestbranding: 1, iv_load_policy: 3,
        },
        events: {
          onReady: onYtReady,
          onStateChange: onYtState,
          onError: onYtError,
        },
      });
    }catch(e){ ytError = true; }
  };

  function onYtReady(){
    ytReady = true;
    try{
      ytPlayer.setVolume(0);
      if(soundEnabled) ytPlayer.unMute(); else ytPlayer.mute();
    }catch(e){}
    if(pendingMusicStart && phase === "show"){
      pendingMusicStart = false;
      startMusic();
    }
  }

  function onYtState(ev){
    if(!window.YT) return;
    const st = ev.data;
    if(st === YT.PlayerState.PLAYING){
      if(ytPriming){
        // Mồi autoplay xong lúc đếm ngược → tạm dừng ngay, không phát tiếng sớm
        ytPriming = false;
        ytPrimed = true;
        try{
          ytPlayer.pauseVideo();
          ytPlayer.seekTo(0, true);
          ytPlayer.setVolume(0);
          if(soundEnabled) ytPlayer.unMute(); else ytPlayer.mute();
        }catch(e){}
        return;
      }
      ytPlaying = true;
    }else if(st === YT.PlayerState.PAUSED){
      ytPlaying = false;
    }else if(st === YT.PlayerState.ENDED){
      ytPlaying = false;
      if(MUSIC_LOOP && phase === "show" && musicStarted){
        try{
          ytPlayer.seekTo(0, true);
          ytPlayer.playVideo();
        }catch(e){}
      }
    }
  }

  function onYtError(){
    ytError = true;   // mất mạng / bị chặn nhúng / chặn quảng cáo → bỏ qua, hiệu ứng vẫn chạy
  }

  /* Mồi autoplay trong lúc đếm ngược: mute → play → khi PLAYING thì pause + seekTo(0) */
  function primeYouTube(){
    if(!ytReady || !ytPlayer || ytError || phase !== "countdown" || ytPriming || ytPrimed) return;
    try{
      ytPriming = true;
      ytPlayer.mute();
      ytPlayer.playVideo();
    }catch(e){ ytPriming = false; }
  }

  function startMusic(){
    if(musicStarted) return;
    musicStarted = true;
    if(!ytReady || !ytPlayer || ytError){
      pendingMusicStart = true;
      return;
    }
    try{
      ytPriming = false;
      ytPrimed = false;
      musicVolCur = 0;
      ytPlayer.seekTo(0, true);
      ytPlayer.setVolume(0);
      if(soundEnabled) ytPlayer.unMute(); else ytPlayer.mute();
      ytPlayer.playVideo();
    }catch(e){}
  }

  function stopMusic(resetToStart){
    musicStarted = false;
    pendingMusicStart = false;
    ytPriming = false;
    ytPrimed = false;
    musicVolCur = 0;
    if(ytReady && ytPlayer){
      try{
        ytPlayer.pauseVideo();
        if(resetToStart) ytPlayer.seekTo(0, true);
        ytPlayer.setVolume(0);
      }catch(e){}
    }
  }

  /* ============================================================
     WEB AUDIO: TIẾNG PHÓNG & NỔ PHÁO HOA (không cần file mp3)
     ============================================================ */
  let audioCtx = null, masterGain = null, sfxBus = null, noiseBuf = null;
  let audioUnlocked = false;

  function ensureAudio(){
    if(audioCtx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if(!AC) return;
    try{
      audioCtx = new AC();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = soundEnabled ? FIREWORK_VOLUME : 0;
      masterGain.connect(audioCtx.destination);
      sfxBus = audioCtx.createGain();
      sfxBus.gain.value = 1;
      sfxBus.connect(masterGain);
      // Buffer nhiễu trắng 1 giây dùng chung
      const len = Math.floor(audioCtx.sampleRate * 1.0);
      noiseBuf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const ch = noiseBuf.getChannelData(0);
      for(let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    }catch(e){ audioCtx = null; }
  }

  function canPlaySfx(){
    return !!(audioCtx && audioCtx.state === "running" && soundEnabled && noiseBuf);
  }

  /* Ngắt gọn âm pháo đang phát (dùng cho nút phát lại) */
  function cutFireworkSound(){
    if(!audioCtx || !sfxBus) return;
    const t = audioCtx.currentTime;
    sfxBus.gain.cancelScheduledValues(t);
    sfxBus.gain.setValueAtTime(0, t);
  }
  function restoreSfxBus(){
    if(!audioCtx || !sfxBus) return;
    const t = audioCtx.currentTime;
    sfxBus.gain.cancelScheduledValues(t);
    sfxBus.gain.setValueAtTime(1, t);
  }

  /* Tiếng phóng tên lửa: nhiễu trắng qua bandpass quét tần số tăng dần */
  function playLaunchSound(rise, scale){
    if(!canPlaySfx()) return;
    try{
      restoreSfxBus();
      const t = audioCtx.currentTime;
      const sc = (scale == null ? 1 : scale) * (0.85 + 0.15 * Math.min(1, 1.4 / Math.max(0.5, rise)));
      const src = audioCtx.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;
      const bp = audioCtx.createBiquadFilter();
      bp.type = "bandpass";
      bp.Q.value = 4;
      bp.frequency.setValueAtTime(320, t);
      bp.frequency.exponentialRampToValueAtTime(1900, t + Math.max(0.2, rise * 0.92));
      const g = audioCtx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.16 * sc, t + 0.05);
      g.gain.setValueAtTime(0.16 * sc, t + Math.max(0.06, rise * 0.75));
      g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.2, rise));
      src.connect(bp); bp.connect(g); g.connect(sfxBus);
      src.start(t); src.stop(t + Math.max(0.25, rise) + 0.05);
    }catch(e){}
  }

  /* Tiếng pháo nổ: sub-bass hạ tần + noise lowpass + đuôi lách tách rơi hạt */
  function playBurstSound(cfg){
    if(!canPlaySfx()) return;
    cfg = cfg || {};
    const big = cfg.big !== false;
    const power = cfg.power != null ? cfg.power : (big ? 1 : 0.6);
    const sc = (big ? 1 : SIDE_FIREWORK_SCALE) * (0.6 + 0.4 * Math.min(1.2, power));
    try{
      restoreSfxBus();
      const t = audioCtx.currentTime;
      // 1) Tiếng nổ trầm: noise qua lowpass
      const src = audioCtx.createBufferSource();
      src.buffer = noiseBuf;
      const lp = audioCtx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(big ? 1400 : 1800, t);
      lp.frequency.exponentialRampToValueAtTime(big ? 140 : 260, t + (big ? 0.55 : 0.3));
      const g = audioCtx.createGain();
      const peak = (big ? 0.75 : 0.42) * sc;
      const dec = big ? 0.85 : 0.45;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dec);
      src.connect(lp); lp.connect(g); g.connect(sfxBus);
      src.start(t); src.stop(t + dec + 0.05);

      // 2) Sub-bass hạ tần nhanh
      const sub = audioCtx.createOscillator();
      const sg = audioCtx.createGain();
      sub.type = "sine";
      sub.frequency.setValueAtTime(big ? 96 : 130, t);
      sub.frequency.exponentialRampToValueAtTime(big ? 38 : 55, t + (big ? 0.4 : 0.25));
      sg.gain.setValueAtTime(0.0001, t);
      sg.gain.exponentialRampToValueAtTime((big ? 0.55 : 0.3) * sc, t + 0.015);
      sg.gain.exponentialRampToValueAtTime(0.0001, t + (big ? 0.55 : 0.3));
      sub.connect(sg); sg.connect(sfxBus);
      sub.start(t); sub.stop(t + 0.65);

      // 3) Đuôi lách tách rơi hạt nhẹ
      const nTicks = big ? 9 : 4;
      const tailLen = big ? 1.3 : 0.6;
      for(let i = 0; i < nTicks; i++){
        const tt = t + 0.18 + Math.random() * tailLen;
        const tk = audioCtx.createBufferSource();
        tk.buffer = noiseBuf;
        const hp = audioCtx.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.value = 2800 + Math.random() * 2500;
        const tg = audioCtx.createGain();
        const tv = (0.05 + Math.random() * 0.07) * sc;
        tg.gain.setValueAtTime(0.0001, tt);
        tg.gain.exponentialRampToValueAtTime(tv, tt + 0.006);
        tg.gain.exponentialRampToValueAtTime(0.0001, tt + 0.05 + Math.random() * 0.05);
        tk.connect(hp); hp.connect(tg); tg.connect(sfxBus);
        tk.start(tt); tk.stop(tt + 0.14);
      }
    }catch(e){}
  }

  /* Tiếng tíc-tắc đếm ngược (mặc định tắt) */
  function playTick(high){
    if(!ENABLE_COUNTDOWN_TICK || !canPlaySfx()) return;
    try{
      const t = audioCtx.currentTime;
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = "sine";
      o.frequency.value = high ? 1040 : 720;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.12, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
      o.connect(g); g.connect(sfxBus);
      o.start(t); o.stop(t + 0.09);
    }catch(e){}
  }

  /* Mở khóa âm thanh ở lần tương tác đầu tiên: Web Audio + mồi YouTube */
  function unlockAudio(){
    ensureAudio();
    if(audioCtx && audioCtx.state === "suspended"){
      audioCtx.resume().catch(() => {});
    }
    if(!audioUnlocked){
      audioUnlocked = true;
      hideHint();
    }
    if(phase === "countdown"){
      primeYouTube();
    }else if(musicStarted && ytReady && ytPlayer && !ytPlaying && !paused){
      // Nếu lúc 00:00 bị chặn autoplay thì phát lại khi có chạm
      try{ ytPlayer.playVideo(); }catch(e){}
    }
  }

  /* ============================================================
     CHUYỂN PHA & VÒNG LẶP
     ============================================================ */
  /* Hết vòng (chữ đã tan rớt xong): lặp lại phần pháo hoa + chữ (không đếm ngược lại) */
  function restartCycle(){
    rockets.length = 0;
    bursts.length = 0;
    showT = 0;
    salvoIdx = 0;
    nextSide = SIDE_START;
    musicStarted = false;
    if(MUSIC_TRIGGER === "at_zero") startMusic();
  }

  /* Quay về pha đếm ngược từ COUNTDOWN_SECONDS */
  function enterCountdown(){
    rockets.length = 0;
    bursts.length = 0;
    cdBurst = null;
    phase = "countdown";
    countdownLeft = COUNTDOWN_SECONDS;
    cdLastSec = COUNTDOWN_SECONDS;
    cdPopT = envT;
    showT = 0;
    salvoIdx = 0;
    nextSide = SIDE_START;
    dimAlpha = COUNTDOWN_DIM;
    dimFade = 0;
    stopMusic(true);
    updateSkipVisibility();
    if(!audioUnlocked) showHint(HINT_UNLOCK, 0);
    else hideHint();
  }

  /* Về 00:00: bung hạt số cuối → bừng sáng cầu → bắn SALVO + phát nhạc */
  function startShow(){
    const entry = cdCache.get(cdStr(Math.max(1, cdLastSec)));
    if(entry) spawnCountdownBurst(entry);
    phase = "show";
    showT = 0;
    salvoIdx = 0;
    nextSide = SIDE_START;
    dimFade = 0;
    dimAlpha = COUNTDOWN_DIM;
    if(MUSIC_TRIGGER === "at_zero") startMusic();
    updateSkipVisibility();
    hintAfterZero();
  }

  function skipCountdown(){
    if(phase !== "countdown") return;
    cdLastSec = Math.max(1, Math.ceil(countdownLeft));
    countdownLeft = 0;
    startShow();
  }

  /* ============================================================
     VÒNG LẶP CHÍNH
     ============================================================ */
  function update(dt){
    envT += dt;

    /* ---------- PHA ĐẾM NGƯỢC: chỉ chạy đồng hồ, chưa bắn pháo ---------- */
    if(phase === "countdown"){
      const prevSec = Math.max(1, Math.ceil(countdownLeft));
      countdownLeft -= dt;
      if(countdownLeft <= 0){
        countdownLeft = 0;
        cdLastSec = prevSec;
        startShow();
      }else{
        const nowSec = Math.max(1, Math.ceil(countdownLeft));
        if(nowSec !== prevSec){
          cdLastSec = nowSec;
          cdPopT = envT;
          if(ENABLE_COUNTDOWN_TICK) playTick(nowSec <= 10);
        }
      }
      dimAlpha = COUNTDOWN_DIM;
      return;   // khóa bắn pháo hoa sớm khi đang đếm ngược
    }

    /* ---------- PHA PHÁO HOA + CHỮ ---------- */
    showT += dt;

    // Bừng sáng dần toàn bộ đèn cầu sau 00:00
    if(dimAlpha > 0){
      dimFade = Math.min(1, dimFade + dt / DIM_FADE);
      dimAlpha = COUNTDOWN_DIM * Math.pow(1 - dimFade, 1.6);
      if(dimFade >= 1) dimAlpha = 0;
    }

    // Nếu chọn phát nhạc sau khi chữ tụ xong
    if(MUSIC_TRIGGER === "after_text" && !musicStarted && showT >= GATHER_END) startMusic();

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

    // Chữ đã giữ đủ lâu và tan rớt xong → lặp lại (hoặc về đếm ngược nếu bật tùy chọn)
    if(showT >= CYCLE_END){
      if(LOOP_WITH_COUNTDOWN) enterCountdown();
      else restartCycle();
    }
  }

  function render(){
    // 1) Nền tĩnh
    sctx.globalCompositeOperation = "source-over";
    sctx.globalAlpha = 1;
    sctx.drawImage(baseC, 0, 0);

    // 2) Sao nhấp nháy (envT luôn chạy kể cả lúc đếm ngược)
    drawTwinkleStars(envT);

    // 3) Xe chạy trên cầu (envT luôn chạy)
    drawTraffic(envT);

    // 4) Làm tối nền cầu khi đếm ngược / đang bừng sáng — nằm DƯỚI lớp dust
    if(dimAlpha > 0.002){
      sctx.fillStyle = "rgba(2,4,12," + dimAlpha.toFixed(3) + ")";
      sctx.fillRect(0, 0, W, H);
    }

    // 5) Buffer dust: pháo hoa + chữ (show) hoặc đồng hồ đếm ngược (countdown)
    dust.fill(0);
    if(phase === "show"){
      for(const r of rockets) drawRocket(r);
      for(const b of bursts) drawBurst(b);
      drawText(showT);
      if(cdBurst) drawCountdownBurst();
    }else{
      drawCountdown();
    }

    // 6) Cộng dust lên cảnh (additive) + lớp glow
    dctx.putImageData(dustImg, 0, 0);
    sctx.globalCompositeOperation = "lighter";
    sctx.drawImage(dustC, 0, 0);
    sctx.globalCompositeOperation = "source-over";

    // 7) Mặt nước phản chiếu (gồm nền đã làm tối + dust sáng)
    drawWater(envT);

    // 8) Lớp bloom
    gctx.clearRect(0, 0, W, H);
    gctx.drawImage(dustC, 0, 0);
  }

  function frame(now){
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    // Fade âm lượng nhạc YouTube lên MUSIC_VOLUME (~1 giây)
    if(ytReady && ytPlayer && musicStarted && !paused && phase === "show"){
      const target = soundEnabled ? MUSIC_VOLUME : 0;
      if(musicVolCur < target){
        musicVolCur = Math.min(target, musicVolCur + (MUSIC_VOLUME / 1.0) * dt);
        try{ ytPlayer.setVolume(Math.round(musicVolCur)); }catch(e){}
      }
    }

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
    // Dựng lại cache số đếm ngược theo kích thước mới; GIỮ NGUYÊN phase / countdownLeft / nhạc
    cdCache.clear();
    cdLastSec = Math.max(1, Math.ceil(countdownLeft));
    render();
  }

  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 150);
  });

  /* ============================================================
     ĐIỀU KHIỂN: skip / sound / replay / pause / hint
     ============================================================ */
  const pauseBtn = document.getElementById("pauseBtn");
  const replayBtn = document.getElementById("replayBtn");
  const skipBtn = document.getElementById("skipBtn");
  const soundBtn = document.getElementById("soundBtn");
  const hint = document.getElementById("hint");
  let hintTimer = 0;

  function showHint(text, autoHideMs){
    hint.textContent = text;
    hint.classList.add("show");
    clearTimeout(hintTimer);
    if(autoHideMs) hintTimer = setTimeout(() => hint.classList.remove("show"), autoHideMs);
  }
  function hideHint(){
    hint.classList.remove("show");
    clearTimeout(hintTimer);
  }
  function updateSkipVisibility(){
    if(phase === "countdown") skipBtn.classList.remove("hide");
    else skipBtn.classList.add("hide");
  }
  function hintAfterZero(){
    if(!audioUnlocked){
      showHint(HINT_UNLOCK, 0);          // vẫn nhắc nhẹ mở khóa âm thanh
    }else{
      showHint(HINT_FIRE, 4500);         // đổi sang gợi ý bắn pháo rồi tự ẩn
    }
  }

  function applySoundState(){
    soundBtn.textContent = soundEnabled ? "🔊" : "🔇";
    soundBtn.title = soundEnabled ? "Tắt âm thanh" : "Bật âm thanh";
    soundBtn.setAttribute("aria-label", soundBtn.title);
    // Web Audio
    if(masterGain && audioCtx){
      const t = audioCtx.currentTime;
      masterGain.gain.cancelScheduledValues(t);
      masterGain.gain.setTargetAtTime(soundEnabled ? FIREWORK_VOLUME : 0, t, 0.02);
    }
    // YouTube
    if(ytReady && ytPlayer){
      try{
        if(soundEnabled){
          ytPlayer.unMute();
          if(musicStarted && !paused){ musicVolCur = 0; ytPlayer.setVolume(0); }
        }else{
          ytPlayer.mute();
        }
      }catch(e){}
    }
  }

  /* Nút bỏ qua đếm ngược: chỉ có tác dụng khi đang đếm ngược */
  skipBtn.addEventListener("click", () => {
    unlockAudio();
    if(phase !== "countdown") return;
    skipCountdown();
  });

  /* Nút âm thanh: bật/tắt đồng thời Web Audio pháo hoa + nhạc YouTube */
  soundBtn.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    unlockAudio();
    applySoundState();
  });

  /* Nút phát lại: luôn quay về đếm ngược 01:00 */
  replayBtn.addEventListener("click", () => {
    unlockAudio();
    paused = false;
    pauseBtn.textContent = "❚❚";
    pauseBtn.title = "Tạm dừng";
    pauseBtn.setAttribute("aria-label", "Tạm dừng");
    cutFireworkSound();       // ngắt gọn âm pháo đang phát
    enterCountdown();         // về đếm ngược + dừng nhạc (stopMusic bên trong)
    last = performance.now();
    render();
  });

  /* Nút tạm dừng: dừng đồng bộ hoạt ảnh + Web Audio + nhạc YouTube */
  pauseBtn.addEventListener("click", () => {
    unlockAudio();
    paused = !paused;
    pauseBtn.textContent = paused ? "▶" : "❚❚";
    pauseBtn.title = paused ? "Phát tiếp" : "Tạm dừng";
    pauseBtn.setAttribute("aria-label", pauseBtn.title);
    if(paused){
      if(audioCtx && audioCtx.state === "running") audioCtx.suspend().catch(() => {});
      if(ytReady && ytPlayer){ try{ ytPlayer.pauseVideo(); }catch(e){} }
    }else{
      if(audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
      if(phase === "show" && musicStarted && ytReady && ytPlayer){
        try{ ytPlayer.playVideo(); }catch(e){}
      }
    }
  });

  /* Chạm / click: đếm ngược chỉ để mở khóa âm thanh; pha show mới bắn thêm pháo hoa */
  window.addEventListener("pointerdown", (e) => {
    if(e.target.closest && e.target.closest(".controls")) return;
    unlockAudio();
    if(phase === "countdown") return;   // khóa bắn pháo sớm
    hideHint();
    if(paused) return;
    const x = clamp((e.clientX / window.innerWidth) * W, W * 0.08, W * 0.92);
    const y = clamp((e.clientY / window.innerHeight) * H, H * 0.10, deckY - 70);
    const pal = PALETTES[1 + Math.floor(Math.random() * (PALETTES.length - 1))];
    launchRocket(x, y, 1.25, pal, { big: false, power: 0.72, n: 380, short: true, sats: false });
  });

  resize();
  updateSkipVisibility();
  applySoundState();
  if(!audioUnlocked) showHint(HINT_UNLOCK, 0);
  requestAnimationFrame((t) => { last = t; frame(t); });
})();
