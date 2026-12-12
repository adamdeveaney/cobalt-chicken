/* ============================================================================
   MODULE 4B: DYNAMIC SEASONS, TIME-OF-DAY SHADER, WEATHER & HERO VARIANT ENGINE
   - 4 Seasons (Spring, Summer, Autumn, Winter) via cached pixel-aware HSL shader
   - 6 Times of Day (Dawn, Morning, Noon, Golden Hour, Dusk, Night) + Window Glow
   - Dynamic Hero Outfit Dyes (7 palettes) & Natural Skin Tone Ramps (6 tones)
   ============================================================================ */

const SEASONS = [
  { id: "spring", name: "Spring", icon: "🌸", weeks: "Wks 1–13",  desc: "Fresh emerald leaves & drifting orchard blossoms" },
  { id: "summer", name: "Summer", icon: "☀️", weeks: "Wks 14–26", desc: "Lush golden-green canopy, sunbeams & dusk fireflies" },
  { id: "autumn", name: "Autumn", icon: "🍂", weeks: "Wks 27–39", desc: "Burnt amber, crimson & russet foliage with falling leaves" },
  { id: "winter", name: "Winter", icon: "❄️", weeks: "Wks 40–52", desc: "Frosted pines, snow-dusted turf & drifting snowflakes" }
];

const TIMES_OF_DAY = [
  { id: "dawn",    name: "Dawn",        icon: "🌅", hrLabel: "6:00 AM",  mult: "rgba(215, 145, 165, 0.28)", screen: "rgba(255, 175, 120, 0.16)", glow: 0.45, stars: 0.18, sunbeam: 0.30 },
  { id: "morning", name: "Morning",     icon: "🌤️", hrLabel: "9:30 AM",  mult: "rgba(245, 240, 220, 0.08)", screen: "rgba(255, 245, 210, 0.10)", glow: 0.05, stars: 0.00, sunbeam: 0.55 },
  { id: "noon",    name: "High Noon",   icon: "☀️", hrLabel: "1:00 PM",  mult: "rgba(255, 252, 238, 0.02)", screen: "rgba(255, 250, 225, 0.12)", glow: 0.00, stars: 0.00, sunbeam: 0.72 },
  { id: "golden",  name: "Golden Hour", icon: "🌇", hrLabel: "5:00 PM",  mult: "rgba(235, 142, 68, 0.26)",  screen: "rgba(255, 185, 92, 0.18)",  glow: 0.42, stars: 0.00, sunbeam: 0.60 },
  { id: "dusk",    name: "Blue Dusk",   icon: "🌆", hrLabel: "7:30 PM",  mult: "rgba(56, 62, 128, 0.44)",   screen: "rgba(180, 95, 120, 0.10)",  glow: 0.82, stars: 0.45, sunbeam: 0.00 },
  { id: "night",   name: "Starlit Night",icon:"🌙", hrLabel: "10:30 PM", mult: "rgba(14, 24, 62, 0.62)",    screen: "rgba(50, 82, 145, 0.08)",   glow: 1.00, stars: 0.92, sunbeam: 0.00 }
];

// Warm window & hanging lantern light positions on intro_backdrop / Courtyard (960x450 logical canvas)
const EXTERIOR_LIGHT_ANCHORS = [
  { x: 400, y: 155, r: 28 }, // Upper gable window
  { x: 515, y: 162, r: 28 }, // Dormer window
  { x: 518, y: 242, r: 36 }, // Main front window + lantern
  { x: 604, y: 238, r: 34 }, // Right wing window
  { x: 642, y: 222, r: 26 }, // Hanging porch lantern
  { x: 716, y: 214, r: 24 }  // Side-wall lantern
];

const SEASONAL_IMG_CACHE = {};
const ENV_PARTICLES = Array.from({ length: 44 }, (_, i) => ({
  x: Math.random() * 960,
  y: Math.random() * 450,
  vx: -14 + Math.random() * 28,
  vy: 14 + Math.random() * 26,
  size: 2 + (i % 3),
  phase: i * 0.91,
  tone: i % 4
}));
const ENV_STARS = Array.from({ length: 34 }, (_, i) => ({
  x: (i * 97 + 41) % 950,
  y: 8 + ((i * 53 + 17) % 132),
  phase: i * 1.17,
  size: (i % 3 === 0) ? 2 : 1.3
}));

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return [h, s, l];
}

function hslToRgb(h, s, l) {
  h = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs((h / 60) % 2 - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60)      { r = c; g = x; }
  else if (h < 120){ r = x; g = c; }
  else if (h < 180){ g = c; b = x; }
  else if (h < 240){ g = x; b = c; }
  else if (h < 300){ r = x; b = c; }
  else             { r = c; b = x; }
  return [
    Math.max(0, Math.min(255, Math.round((r + m) * 255))),
    Math.max(0, Math.min(255, Math.round((g + m) * 255))),
    Math.max(0, Math.min(255, Math.round((b + m) * 255)))
  ];
}

function getGameSeasonId(weekNum) {
  const w = Math.max(1, Number(weekNum) || 1);
  if (w <= 13) return "spring";
  if (w <= 26) return "summer";
  if (w <= 39) return "autumn";
  return "winter";
}

function getLocalSeasonId() {
  const mo = new Date().getMonth(); // 0..11
  if (mo >= 2 && mo <= 4) return "spring";
  if (mo >= 5 && mo <= 7) return "summer";
  if (mo >= 8 && mo <= 10) return "autumn";
  return "winter";
}

function getLocalTimeOfDayId(hr) {
  const h = (hr === undefined || hr === null) ? new Date().getHours() : hr;
  if (h >= 5 && h <= 7) return "dawn";
  if (h >= 8 && h <= 11) return "morning";
  if (h >= 12 && h <= 15) return "noon";
  if (h >= 16 && h <= 18) return "golden";
  if (h >= 19 && h <= 20) return "dusk";
  return "night";
}

function getGameTimeOfDayId() {
  if (!S) return "morning";
  if (S.phase === "setup") return "dawn";
  if (S.phase === "eod") return "night";
  const pct = Math.max(0, Math.min(1, (S.shiftSec || 0) / Math.max(1, SHIFT_DURATION)));
  if (pct < 0.14) return "dawn";
  if (pct < 0.40) return "morning";
  if (pct < 0.65) return "noon";
  if (pct < 0.84) return "golden";
  return "dusk";
}

// Build & cache pixel-level seasonal foliage/snow transformation for any Courtyard or Title backdrop
function getSeasonalCanvas(img, cacheKey, seasonId) {
  if (!img || seasonId === "summer") return img; // Summer is the lush native base art!
  const key = `${cacheKey}|${seasonId}`;
  if (SEASONAL_IMG_CACHE[key]) return SEASONAL_IMG_CACHE[key];

  const c = document.createElement("canvas");
  c.width = 960; c.height = 450;
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0, 960, 450);

  try {
    const id = ctx.getImageData(0, 0, 960, 450);
    const d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 20) continue;
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const [h, s, l] = rgbToHsl(r, g, b);

      // Identify foliage / grass greens cleanly (excluding tavern stone, brown timber & cobalt blue sign!)
      const isFoliage = (h >= 52 && h <= 165 && s >= 0.14 && g >= b + 4);

      if (seasonId === "spring") {
        if (isFoliage) {
          // Lively fresh spring meadow green + light blossom tint on bright leaf tips
          const nh = Math.min(138, h + 10);
          const ns = Math.min(0.75, s * 1.18);
          const nl = Math.min(0.86, l * 1.06 + 0.02);
          const [nr, ng, nb] = hslToRgb(nh, ns, nl);
          d[i] = nr; d[i + 1] = ng; d[i + 2] = nb;
        }
      } else if (seasonId === "autumn") {
        if (isFoliage) {
          // Map darker greens -> rich burnt rust/crimson, mid-greens -> warm amber/orange, bright highlights -> harvest gold!
          const t = Math.max(0, Math.min(1, (l - 0.14) / 0.45));
          const nh = 12 + t * 32; // 12° rust-crimson -> 44° harvest gold
          const ns = Math.min(0.82, s * 1.15 + 0.08);
          const nl = Math.min(0.78, l * 0.98 + 0.01);
          const [nr, ng, nb] = hslToRgb(nh, ns, nl);
          d[i] = nr; d[i + 1] = ng; d[i + 2] = nb;
        }
      } else if (seasonId === "winter") {
        const yPx = Math.floor((i / 4) / 960);
        if (isFoliage) {
          if (l > 0.34 && yPx > 190) {
            // Snow-blanketed meadow grass & bush tops!
            const snowL = Math.min(0.93, l * 1.38 + 0.24);
            const [nr, ng, nb] = hslToRgb(210, 0.18, snowL);
            d[i] = nr; d[i + 1] = ng; d[i + 2] = nb;
          } else {
            // Frosted evergreen blue-slate pines & icy shadow foliage
            const [nr, ng, nb] = hslToRgb(198, Math.min(0.26, s * 0.45), Math.min(0.82, l * 1.08 + 0.04));
            d[i] = nr; d[i + 1] = ng; d[i + 2] = nb;
          }
        } else if (l > 0.48 && h >= 25 && h <= 65 && yPx < 250 && yPx > 75) {
          // Subtle frost dusting on sunlit roof shingles & stone ledges
          d[i]     = Math.min(255, Math.round(r * 0.80 + 48));
          d[i + 1] = Math.min(255, Math.round(g * 0.84 + 46));
          d[i + 2] = Math.min(255, Math.round(b * 0.92 + 44));
        } else {
          // Cool crisp winter air tint on stone/road
          d[i]     = Math.max(0, Math.round(r * 0.92));
          d[i + 1] = Math.max(0, Math.round(g * 0.96));
          d[i + 2] = Math.min(255, Math.round(b * 1.07 + 6));
        }
      }
    }
    ctx.putImageData(id, 0, 0);
    SEASONAL_IMG_CACHE[key] = c;
    return c;
  } catch (e) {
    // Graceful file:// fallback using canvas filter if CORS blocks getImageData
    SEASONAL_IMG_CACHE[key] = img;
    return img;
  }
}

// Render complete Seasonal + Time-of-Day atmosphere, warm window glows & weather particles
function drawExteriorEnvironment(ctx, baseImg, cacheKey, seasonId, todId, nowSec, dt = 0.016, isTitle = false) {
  const tod = TIMES_OF_DAY.find(t => t.id === todId) || TIMES_OF_DAY[1];
  const seasonalImg = getSeasonalCanvas(baseImg, cacheKey, seasonId);

  if (seasonalImg) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    // Fallback filter when running under strict file:// origin without getImageData
    if (seasonalImg === baseImg && seasonId !== "summer") {
      if (seasonId === "autumn") ctx.filter = "hue-rotate(-46deg) saturate(1.25)";
      else if (seasonId === "winter") ctx.filter = "saturate(0.42) brightness(1.08) hue-rotate(15deg)";
      else if (seasonId === "spring") ctx.filter = "saturate(1.18) brightness(1.04)";
    }
    ctx.drawImage(seasonalImg, 0, 0, 960, 450);
    ctx.restore();
  }

  // 1. Diagonal sunlight rays in Morning / Noon / Golden Hour (Spring, Summer, Autumn)
  if (tod.sunbeam > 0 && seasonId !== "winter") {
    ctx.save();
    const beamCol = tod.id === "golden" ? "255, 190, 95" : (tod.id === "dawn" ? "255, 175, 150" : "255, 245, 195");
    const sway = Math.sin(nowSec * 0.45) * 14;
    const grd = ctx.createLinearGradient(680 + sway, 0, 460 + sway, 320);
    grd.addColorStop(0, `rgba(${beamCol}, ${(0.18 * tod.sunbeam).toFixed(3)})`);
    grd.addColorStop(1, `rgba(${beamCol}, 0)`);
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.moveTo(570 + sway, 0); ctx.lineTo(790 + sway, 0);
    ctx.lineTo(560 + sway, 350); ctx.lineTo(350 + sway, 350);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 2. Time-of-Day atmospheric grading (Multiply shadow + Screen highlight)
  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = tod.mult;
  ctx.fillRect(0, 0, 960, 450);
  ctx.globalCompositeOperation = "screen";
  ctx.fillStyle = tod.screen;
  ctx.fillRect(0, 0, 960, 450);
  ctx.restore();

  // 3. Twinkling night / dusk stars peeking through top sky canopy
  if (tod.stars > 0) {
    ctx.save();
    ENV_STARS.forEach(st => {
      const tw = 0.45 + 0.55 * Math.sin(nowSec * 2.4 + st.phase);
      ctx.fillStyle = `rgba(235, 244, 255, ${(tod.stars * tw * 0.85).toFixed(3)})`;
      ctx.fillRect(st.x, st.y, st.size, st.size);
    });
    ctx.restore();
  }

  // 4. Warm flickering tavern windows & hanging lanterns (intensify automatically at Dusk & Night!)
  if (tod.glow > 0.05) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const flick = 0.88 + Math.sin(nowSec * 8.3) * 0.07 + Math.sin(nowSec * 14.1) * 0.05;
    EXTERIOR_LIGHT_ANCHORS.forEach((lt, idx) => {
      const r = lt.r * (0.9 + tod.glow * 0.65);
      const a = tod.glow * flick * (idx < 2 ? 0.48 : 0.62);
      const grad = ctx.createRadialGradient(lt.x, lt.y, 2, lt.x, lt.y, r);
      grad.addColorStop(0, `rgba(255, 212, 118, ${a.toFixed(3)})`);
      grad.addColorStop(0.5, `rgba(245, 138, 42, ${(a * 0.45).toFixed(3)})`);
      grad.addColorStop(1, "rgba(245, 120, 30, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(lt.x, lt.y, r, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
  }

  // 5. Chimney smoke drift (extra cozy in Autumn & Winter!)
  if (!SPRITE_RENDER_CFG.reducedEffects) {
    const puffCount = seasonId === "winter" ? 7 : 4;
    ctx.save();
    for (let i = 0; i < puffCount; i++) {
      const prog = ((nowSec * 0.24) + i / puffCount) % 1;
      const sx = 322 + prog * 48 + Math.sin(nowSec * 1.4 + i) * 6;
      const sy = 62 - prog * 58;
      const sr = 5 + prog * 14;
      const sa = (1 - prog) * (seasonId === "winter" ? 0.34 : 0.18);
      ctx.fillStyle = `rgba(225, 222, 218, ${sa.toFixed(3)})`;
      ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // 6. Seasonal Weather Particles (Spring petals, Summer fireflies, Autumn leaves, Winter snowflakes)
  if (!SPRITE_RENDER_CFG.reducedEffects) {
    ctx.save();
    const leafColors = ["#d95b2b", "#e8942e", "#b53622", "#f2c144"];
    const petalColors = ["#fff3f7", "#ffd8e8", "#ffeef4", "#f8e2ef"];
    ENV_PARTICLES.forEach(pt => {
      if (seasonId === "winter") {
        pt.y += (24 + pt.size * 6) * dt;
        pt.x += (Math.sin(nowSec * 1.8 + pt.phase) * 18 - 10) * dt;
      } else if (seasonId === "autumn") {
        pt.y += (22 + pt.size * 5) * dt;
        pt.x += (Math.sin(nowSec * 2.5 + pt.phase) * 30 - 16) * dt;
      } else if (seasonId === "spring") {
        pt.y += (14 + pt.size * 3) * dt;
        pt.x += (18 + Math.sin(nowSec * 1.6 + pt.phase) * 16) * dt;
      } else {
        // Summer fireflies / golden pollen motes
        pt.y += Math.sin(nowSec * 1.4 + pt.phase) * 10 * dt;
        pt.x += Math.cos(nowSec * 1.1 + pt.phase) * 12 * dt;
      }
      if (pt.y > 456) { pt.y = -6; pt.x = Math.random() * 960; }
      if (pt.y < -8)  { pt.y = 448; }
      if (pt.x > 966) pt.x = -6;
      if (pt.x < -8)  pt.x = 958;

      if (seasonId === "winter") {
        ctx.fillStyle = `rgba(240, 248, 255, ${0.65 + (pt.tone * 0.08)})`;
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
      } else if (seasonId === "autumn") {
        ctx.fillStyle = leafColors[pt.tone];
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size + 1, pt.size);
      } else if (seasonId === "spring") {
        ctx.fillStyle = petalColors[pt.tone];
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, Math.max(1.5, pt.size - 0.5));
      } else if (tod.id === "dusk" || tod.id === "night" || tod.id === "golden") {
        const pulse = 0.35 + 0.65 * Math.sin(nowSec * 3.8 + pt.phase);
        ctx.fillStyle = `rgba(255, 232, 110, ${(pulse * 0.78).toFixed(3)})`;
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), 2.2, 2.2);
      } else {
        ctx.fillStyle = "rgba(255, 245, 190, 0.24)";
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), 2, 2);
      }
    });
    ctx.restore();
  }
}

/* ============================================================================
   DYNAMIC HERO OUTFIT DYE, SKIN TONES, HAIR SHADES & OPTION B HERITAGE SHEETS
   - Hybrid Option B: 8 classes have dedicated 32-Bit Hi-Bit Alternate Heritage
     & Hairstyle 5x5 sheets (locs, braids, fade, topknot, afro puff, crown updo)
   - All 20 Classic sheets ALSO get randomized skin tones, upper-head hair shades,
     and 7 medieval outfit dyes — cached per variant for locked 60 FPS!
   ============================================================================ */

const HERO_ALT_SHEETS = {
  Knight_Male:      { key: "Knight_Male_Alt",      label: "Tapered Fade & Beard" },
  Knight_Female:    { key: "Knight_Female_Alt",    label: "Braided Locs" },
  Fighter_Male:     { key: "Fighter_Male_Alt",     label: "Warrior Topknot" },
  Fighter_Female:   { key: "Fighter_Female_Alt",   label: "High Afro Puff" },
  Archer_Male:      { key: "Archer_Male_Alt",      label: "Twisted Locs" },
  Archer_Female:    { key: "Archer_Female_Alt",    label: "Sleek High Ponytail" },
  Cavalier_Male:    { key: "Cavalier_Male_Alt",    label: "Wavy Dark & Beard" },
  Professor_Female: { key: "Professor_Female_Alt", label: "Braided Crown Updo" }
};

const HERO_SKIN_TONES = [
  { id: "fair",   name: "Fair",        mulR: 1.00, mulG: 1.00, mulB: 1.00, lShift:  0.00 },
  { id: "olive",  name: "Warm Olive",  mulR: 0.96, mulG: 0.91, mulB: 0.79, lShift: -0.05 },
  { id: "tan",    name: "Golden Tan",  mulR: 0.91, mulG: 0.81, mulB: 0.66, lShift: -0.10 },
  { id: "bronze", name: "Warm Bronze", mulR: 0.78, mulG: 0.62, mulB: 0.46, lShift: -0.18 },
  { id: "umber",  name: "Rich Umber",  mulR: 0.61, mulG: 0.45, mulB: 0.34, lShift: -0.27 },
  { id: "deep",   name: "Deep Ebony",  mulR: 0.48, mulG: 0.35, mulB: 0.27, lShift: -0.34 }
];

const HERO_HAIR_SHADES = [
  { id: "default",  name: "Natural",       hue: null, satMul: 1.00, ligMul: 1.00, ligAdd:  0.00 },
  { id: "obsidian", name: "Raven Black",   hue: 225,  satMul: 0.32, ligMul: 0.56, ligAdd: -0.02 },
  { id: "chestnut", name: "Warm Chestnut", hue: 22,   satMul: 0.95, ligMul: 0.90, ligAdd:  0.00 },
  { id: "auburn",   name: "Copper Auburn", hue: 14,   satMul: 1.32, ligMul: 1.06, ligAdd:  0.03 },
  { id: "blonde",   name: "Honey Blonde",  hue: 40,   satMul: 1.15, ligMul: 1.38, ligAdd:  0.12 },
  { id: "silver",   name: "Ash Silver",    hue: 215,  satMul: 0.16, ligMul: 1.42, ligAdd:  0.18 }
];

const HERO_OUTFIT_DYES = [
  { id: "default", name: "Classic",       hue: null, satMul: 1.0,  ligShift: 0.00 },
  { id: "crimson", name: "Garnet Cloak",  hue: 352,  satMul: 1.05, ligShift: -0.02 },
  { id: "cobalt",  name: "Cobalt Guild",  hue: 218,  satMul: 1.08, ligShift:  0.00 },
  { id: "forest",  name: "Pine Ranger",   hue: 138,  satMul: 0.96, ligShift: -0.02 },
  { id: "ochre",   name: "Harvest Gold",  hue: 38,   satMul: 1.02, ligShift:  0.02 },
  { id: "plum",    name: "Twilight Plum", hue: 282,  satMul: 0.92, ligShift: -0.01 },
  { id: "teal",    name: "River Teal",    hue: 184,  satMul: 0.98, ligShift: -0.01 }
];

// Primary cloth hue bands per class so outfit dyeing ONLY recolors their tunic/cloak/surcoat (never skin/hair/armor!)
const CLASS_CLOTH_BANDS = {
  Archer:     { hMin: 82,  hMax: 165, sMin: 0.18 }, // Forest green cloak/tunic
  Knight:     { hMin: 195, hMax: 255, sMin: 0.22 }, // Royal blue surcoat
  Bard:       { hMin: 255, hMax: 345, sMin: 0.18 }, // Plum/magenta hat & doublet
  Cavalier:   { hMin: 26,  hMax: 56,  sMin: 0.34 }, // Golden-ochre coat
  Alchemist:  { hMin: 140, hMax: 205, sMin: 0.16 }, // Teal-sage coat
  Professor:  { hMin: 325, hMax: 360, hMin2: 0, hMax2: 14, sMin: 0.20 }, // Burgundy academic coat
  Nightwatch: { hMin: 198, hMax: 248, sMin: 0.14 }, // Midnight navy cloak
  Assassin:   { hMin: 180, hMax: 270, sMin: 0.12 }, // Dark indigo/slate hood & scarf
  Fighter:    { hMin: 342, hMax: 360, hMin2: 0, hMax2: 7, sMin: 0.46 }, // Bright crimson headband & straps ONLY (never skin/hair/brown leather!)
  Smith:      { hMin: 60,  hMax: 145, sMin: 0.12 }  // Olive-moss work tunic (preserves brown apron)
};

// Classes whose bare head shows hair clearly for upper-cell dynamic hair-shade shifting
const BARE_HEAD_CLASSES = new Set(["Alchemist", "Archer", "Bard", "Cavalier", "Fighter", "Knight", "Smith"]);

const SPRITE_VARIANT_CACHE = {};
const HERO_PORTRAIT_CACHE = {};

function getVariantSprite(assetKey, baseImg, variant) {
  if (!baseImg || !variant) return baseImg;
  const isAltSheet = /_Alt$/.test(assetKey || "");
  const skinId = isAltSheet ? (variant.forceAltSkin ? (variant.skinId || "native") : "native") : (variant.skinId || "fair");
  const hairId = isAltSheet ? "native" : (variant.hairId || "default");
  const outfitId = variant.outfitId || "default";

  const needsSkin = !isAltSheet && skinId !== "fair" && skinId !== "native";
  const needsHair = !isAltSheet && hairId !== "default" && hairId !== "native";
  const needsDye  = outfitId !== "default";
  if (assetKey === "Vespera_Botanist" || (!needsSkin && !needsHair && !needsDye)) return baseImg;

  const key = `${assetKey}|${skinId}|${hairId}|${outfitId}`;
  if (SPRITE_VARIANT_CACHE[key]) return SPRITE_VARIANT_CACHE[key];

  const skin = HERO_SKIN_TONES.find(s => s.id === skinId) || HERO_SKIN_TONES[0];
  const hair = HERO_HAIR_SHADES.find(h => h.id === hairId) || HERO_HAIR_SHADES[0];
  const dye  = HERO_OUTFIT_DYES.find(d => d.id === outfitId) || HERO_OUTFIT_DYES[0];
  const clsName = (assetKey || "").split("_")[0];
  const band = CLASS_CLOTH_BANDS[clsName] || null;
  const allowHairShift = needsHair && BARE_HEAD_CLASSES.has(clsName) && !(assetKey === "Alchemist_Female");

  const w = baseImg.width || baseImg.naturalWidth;
  const h = baseImg.height || baseImg.naturalHeight;
  if (!w || !h) return baseImg;

  const cellH = Math.max(1, Math.round(h / 5));

  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(baseImg, 0, 0, w, h);

  try {
    const id = ctx.getImageData(0, 0, w, h);
    const d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 25) continue;
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const [hue, sat, lig] = rgbToHsl(r, g, b);

      // Skip crisp dark outlines & pure bright eye whites / specular gleams
      if (lig < 0.13 || (sat < 0.08 && lig > 0.80)) continue;

      // 1. Natural Skin-Tone Remap (targets warm peach/beige skin ramp strictly on Classic sheets)
      const isSkin = (
        needsSkin &&
        hue >= 10 && hue <= 34 &&
        sat >= 0.24 && sat <= 0.72 &&
        lig >= 0.44 && lig <= 0.86 &&
        r > g + 14 && g > b + 6 &&
        !(clsName === "Cavalier" && hue >= 28 && sat > 0.52)
      );
      if (isSkin) {
        d[i]     = Math.max(24, Math.min(255, Math.round(r * skin.mulR)));
        d[i + 1] = Math.max(18, Math.min(255, Math.round(g * skin.mulG)));
        d[i + 2] = Math.max(14, Math.min(255, Math.round(b * skin.mulB)));
        continue;
      }

      // 2. Upper-Head Hair Shade Remap (strictly restricted to top 42% of each sprite cell so boots/leather/bows stay untouched!)
      if (allowHairShift && hair.hue !== null) {
        const pxIdx = i >> 2;
        const py = Math.floor(pxIdx / w);
        const cellRelY = (py % cellH) / cellH;
        const isHeadHair = (
          cellRelY <= 0.42 &&
          hue >= 10 && hue <= 42 &&
          sat >= 0.18 && sat <= 0.72 &&
          lig >= 0.15 && lig <= 0.46 &&
          !(clsName === "Bard" && hue > 250) &&
          !(clsName === "Smith" && hue >= 30 && sat > 0.55) // Keep Smith_Female brass goggles gold!
        );
        if (isHeadHair) {
          const ns = Math.min(0.72, Math.max(0.05, sat * hair.satMul));
          const nl = Math.min(0.84, Math.max(0.11, lig * hair.ligMul + hair.ligAdd));
          const [nr, ng, nb] = hslToRgb(hair.hue, ns, nl);
          d[i] = nr; d[i + 1] = ng; d[i + 2] = nb;
          continue;
        }
      }

      // 3. Class Cloth Outfit Dye (works cleanly on BOTH Classic AND Alt Heritage sheets!)
      // Guard: on Alt sheets whose native skin/hair wasn't remapped above, never let red/warm cloth bands dye skin or hair pixels!
      const isAltWarmSkinOrHair = isAltSheet && hue >= 6 && hue <= 34 && sat < 0.56 && lig >= 0.16 && lig <= 0.65;
      if (needsDye && !isAltWarmSkinOrHair && dye.hue !== null && band && sat >= band.sMin && lig >= 0.15 && lig <= 0.78) {
        const inPrimary = (hue >= band.hMin && hue <= band.hMax) ||
                          (band.hMin2 !== undefined && hue >= band.hMin2 && hue <= band.hMax2);
        if (inPrimary) {
          const ns = Math.min(0.68, Math.max(0.16, sat * dye.satMul));
          const nl = Math.min(0.76, Math.max(0.14, lig + dye.ligShift));
          const [nr, ng, nb] = hslToRgb(dye.hue, ns, nl);
          d[i] = nr; d[i + 1] = ng; d[i + 2] = nb;
        }
      }
    }
    ctx.putImageData(id, 0, 0);
    SPRITE_VARIANT_CACHE[key] = c;
    return c;
  } catch (e) {
    SPRITE_VARIANT_CACHE[key] = baseImg;
    return baseImg;
  }
}

// Render a crisp 48x48 pixel portrait DataURL for Guild Roster & Recruit cards
function getHeroPortraitDataUrl(hero) {
  if (!hero) return "";
  const aKey = hero.assetKey || (hero.isVespera ? "Vespera_Botanist" : `${hero.clsId}_${hero.gender || "Male"}`);
  const rawImg = LOADED_ASSETS[aKey] || LOADED_ASSETS[aKey.replace(/_Alt$/, "")];
  if (!rawImg) return "";
  const key = `${aKey}|${hero.skinId || "fair"}|${hero.hairId || "default"}|${hero.outfitId || "default"}`;
  if (HERO_PORTRAIT_CACHE[key]) return HERO_PORTRAIT_CACHE[key];
  try {
    const src = getVariantSprite(aKey, rawImg, hero);
    const iw = src.width || src.naturalWidth;
    const ih = src.height || src.naturalHeight;
    const cw = iw / 5, ch = ih / 5;
    const c = document.createElement("canvas");
    c.width = 48; c.height = 48;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    // Crop tightly around upper torso + head of Row 4 Col 0 (Front-facing 6:00 idle)
    ctx.drawImage(src, cw * 0.14, ch * 4 + ch * 0.04, cw * 0.72, ch * 0.72, 0, 0, 48, 48);
    const url = c.toDataURL("image/png");
    HERO_PORTRAIT_CACHE[key] = url;
    return url;
  } catch (e) {
    return "";
  }
}

function rollHeroAppearance(isVespera, existingGuild, baseAssetKey = "") {
  if (isVespera) {
    return { assetKey: "Vespera_Botanist", heritageStyle: "classic", skinId: "fair", hairId: "default", outfitId: "default" };
  }
  // Prefer outfit dyes not already heavily used on the roster so duplicate classes stand out!
  const used = new Set((existingGuild || []).map(h => h.outfitId).filter(Boolean));
  const freshDyes = HERO_OUTFIT_DYES.filter(d => !used.has(d.id));
  const pool = freshDyes.length ? freshDyes : HERO_OUTFIT_DYES;
  const outfit = pool[Math.floor(Math.random() * pool.length)].id;

  // Option B Hybrid: 50% chance to roll dedicated Alternate-Heritage / Hairstyle sheet when available!
  const altEntry = baseAssetKey ? HERO_ALT_SHEETS[baseAssetKey] : null;
  if (altEntry && Math.random() < 0.50) {
    return {
      assetKey: altEntry.key,
      heritageStyle: "alt",
      skinId: "native",
      hairId: "native",
      outfitId: outfit
    };
  }

  // Otherwise roll Classic sheet + natural skin tone + upper-head hair shade
  const skin = HERO_SKIN_TONES[Math.floor(Math.random() * HERO_SKIN_TONES.length)].id;
  // Slightly weight natural darker hair shades for deeper skin tones while allowing full fantasy variety
  let hairPool = HERO_HAIR_SHADES;
  if (skin === "umber" || skin === "deep") {
    hairPool = [HERO_HAIR_SHADES[1], HERO_HAIR_SHADES[1], HERO_HAIR_SHADES[2], HERO_HAIR_SHADES[5]];
  }
  const hair = hairPool[Math.floor(Math.random() * hairPool.length)].id;
  return {
    assetKey: baseAssetKey,
    heritageStyle: "classic",
    skinId: skin,
    hairId: hair,
    outfitId: outfit
  };
}
