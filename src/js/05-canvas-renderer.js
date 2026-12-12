/* ============================================================================
   MODULE 5: DUAL-MODE HI-BIT CANVAS RENDERER (TAPROOM, COURTYARD, SANCTUM)
   ============================================================================ */

let hoveredEntity = null;
let inspectedEntity = null;
const ambientEmbers = Array.from({ length: 18 }, (_, i) => ({
  x: 118 + Math.random() * 48,
  y: 265 + Math.random() * 55,
  vy: 14 + Math.random() * 20,
  vx: -6 + Math.random() * 14,
  phase: i * 0.7,
  size: 1.5 + Math.random() * 1.8
}));
const dustMotes = Array.from({ length: 22 }, (_, i) => ({
  x: Math.random() * 960,
  y: 80 + Math.random() * 340,
  vx: 4 + Math.random() * 8,
  phase: i * 1.3
}));

// Draw a normalized slice from any loaded sprite/prop sheet with pixel-crisp scaling
function drawNormSlice(ctx, img, normRect, dx, dy, dw, dh) {
  if (!img || !normRect) return false;
  const iw = img.width || img.naturalWidth;
  const ih = img.height || img.naturalHeight;
  if (!iw || !ih) return false;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    img,
    normRect.x * iw, normRect.y * ih, normRect.w * iw, normRect.h * ih,
    Math.round(dx), Math.round(dy), Math.round(dw), Math.round(dh)
  );
  return true;
}

// Draw a crisp icon from Items_UI.png (top 72% of cell only, zero text labels!)
function drawItemIconCanvas(ctx, iconIdx, cx, cy, size) {
  const sheet = LOADED_ASSETS.Items_UI;
  if (!sheet || iconIdx === undefined || iconIdx === null) return false;
  const iw = sheet.width || sheet.naturalWidth;
  const ih = sheet.height || sheet.naturalHeight;
  if (!iw || !ih) return false;
  const col = iconIdx % 8;
  const row = Math.floor(iconIdx / 8);
  const cw = iw / 8;
  const ch = ih / 4;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    sheet,
    col * cw + cw * 0.04, row * ch + ch * 0.02, cw * 0.92, ch * 0.72,
    Math.round(cx - size / 2), Math.round(cy - size / 2), Math.round(size), Math.round(size)
  );
  return true;
}

function drawCharacterSprite(ctx, assetKey, x, y, clock, state = "idle", animSeed = 0, scaleMult = 1.0, highlight = false, variant = null) {
  const now = performance.now() * 0.001;
  if (typeof ensureAssetLoaded === "function" && assetKey && !LOADED_ASSETS[assetKey]) ensureAssetLoaded(assetKey);
  const resolvedKey = LOADED_ASSETS[assetKey] ? assetKey : (assetKey || "").replace(/_(Alt|V2|V3)$/, "");
  const rawImg = LOADED_ASSETS[resolvedKey];
  const img = (rawImg && variant && typeof getVariantSprite === "function") ? getVariantSprite(resolvedKey, rawImg, variant) : rawImg;
  const { row, flip } = clockToRowAndFlip(clock);
  const targetH = SPRITE_RENDER_CFG.renderHeight * scaleMult;

  if (img) {
    const layout = getSheetLayout(assetKey);
    const iw = img.width || img.naturalWidth;
    const ih = img.height || img.naturalHeight;
    let sx = 0, sy = 0, sw = 1, sh = 1;

    if (layout.customRowY) {
      // Special precision mapper for irregular Regime_Officer_Male.png
      const cfg = layout.customRowY[Math.max(0, Math.min(4, row))] || layout.customRowY[4];
      const cellW = iw / layout.cols;
      let col = cfg.idleCols[0];
      if (state === "walking" || state === "entering" || state === "leaving") {
        col = cfg.walkCols[Math.floor((now * 6.5 + animSeed) % cfg.walkCols.length)];
      } else if (state === "waiting" || state === "seated") {
        col = cfg.waitCol;
      } else if (state === "drinking") {
        col = cfg.drinkCol;
      } else {
        const cyc = (now + animSeed * 1.7) % 3.4;
        col = (cyc > 2.85 && cfg.idleCols.length > 1) ? cfg.idleCols[1] : cfg.idleCols[0];
      }
      sx = col * cellW + 4;
      sy = cfg.y * ih;
      sw = cellW - 8;
      sh = cfg.h * ih;
    } else {
      const cellW = iw / layout.cols;
      const cellH = ih / layout.rows;
      let col = 0;
      if (state === "walking" || state === "entering" || state === "leaving") {
        const wArr = layout.walk || [2, 3];
        col = wArr[Math.floor((now * 6.5 + animSeed) % wArr.length)];
      } else if (state === "waiting") {
        col = (layout.waiting || [0])[0];
      } else if (state === "drinking") {
        col = (layout.drinking || [0])[0];
      } else if (state === "seated") {
        col = (layout.seated || [0])[0];
      } else if (state === "pouring" || state === "action") {
        const aArr = layout.action || [0];
        col = aArr[Math.floor((now * 3.2 + animSeed) % aArr.length)];
      } else {
        const cyc = (now + animSeed * 1.7) % 3.4;
        col = (cyc > 2.85 && layout.idle && layout.idle.length > 1) ? layout.idle[1] : (layout.idle ? layout.idle[0] : 0);
      }

      col = Math.max(0, Math.min(layout.cols - 1, col));
      const mappedRow = layout.rowMap ? layout.rowMap[Math.max(0, Math.min(4, row))] : row;
      const rClamped = Math.max(0, Math.min(layout.rows - 1, mappedRow));
      // Small 1px inset prevents neighbor frame bleed
      sx = col * cellW + 1;
      sy = rClamped * cellH + 1;
      sw = Math.max(1, cellW - 2);
      sh = Math.max(1, cellH - 2);
    }

    const dw = targetH * (sw / sh);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(x), Math.round(y));

    // Selection / hover golden ground ring
    if (highlight) {
      ctx.strokeStyle = "#f3c852";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, -2, Math.max(14, dw * 0.34), 6.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Soft isometric ground shadow (subtle when perched on a bench/chair/barstool so sitting swaps seamlessly)
    const isSeatedPose = (state === "seated" || state === "waiting" || state === "drinking");
    ctx.fillStyle = isSeatedPose ? "rgba(0, 0, 0, 0.16)" : "rgba(0, 0, 0, 0.44)";
    ctx.beginPath();
    ctx.ellipse(0, -2, Math.max(8, dw * (isSeatedPose ? 0.18 : 0.24)), isSeatedPose ? 3.2 : 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(img, sx, sy, sw, sh, Math.round(-dw / 2), Math.round(-targetH), Math.round(dw), Math.round(targetH));
    ctx.restore();
    return;
  }

  // --- PROCEDURAL HI-BIT PIXEL FALLBACK ---
  const bob = (state === "walking" || state === "entering" || state === "leaving")
    ? Math.abs(Math.sin(now * 9 + animSeed)) * 3
    : (Math.sin(now * 2.2 + animSeed) > 0.7 ? 1 : 0);

  let cloak = "#3a5f42", tunic = "#5c3b24", trim = "#d9b359", hair = "#3b2314";
  if (assetKey.includes("Vespera")) { cloak = "#8c74b8"; tunic = "#2d262b"; trim = "#d9b359"; hair = "#3b2314"; }
  else if (assetKey.includes("Barkeep")) { cloak = "#4a2d1b"; tunic = "#d8cbb8"; trim = "#c89b3c"; hair = "#4a2e1b"; }
  else if (assetKey.includes("Regime")) { cloak = "#7a1c1c"; tunic = "#2b2d34"; trim = "#d4af37"; hair = "#1d1d1d"; }
  else if (assetKey.includes("Patron_5") || assetKey.includes("Bard")) { cloak = "#582a72"; tunic = "#8a3348"; trim = "#f3c852"; }
  else if (assetKey.includes("Patron_4") || assetKey.includes("Cavalier")) { cloak = "#8c6222"; tunic = "#27496d"; trim = "#f3c852"; }
  else if (assetKey.includes("Knight") || assetKey.includes("Smith")) { cloak = "#2c4c7e"; tunic = "#6d7682"; trim = "#c89b3c"; }
  else if (assetKey.includes("Alchemist") || assetKey.includes("Professor")) { cloak = "#235952"; tunic = "#3b2e26"; trim = "#72e698"; }

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y - bob));
  if (highlight) {
    ctx.strokeStyle = "#f3c852"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 2 + bob, 14, 5, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.beginPath(); ctx.ellipse(0, 2 + bob, 11, 4, 0, 0, Math.PI * 2); ctx.fill();
  if (flip) ctx.scale(-1, 1);
  ctx.fillStyle = "#1c110b"; ctx.fillRect(-6, -10, 5, 10); ctx.fillRect(1, -10, 5, 10);
  ctx.fillStyle = cloak; ctx.fillRect(-9, -30, 18, 21);
  ctx.fillStyle = tunic; ctx.fillRect(-6, -28, 12, 16);
  ctx.fillStyle = trim;  ctx.fillRect(-6, -16, 12, 2);
  ctx.fillStyle = "#e6b894"; ctx.fillRect(-6, -41, 12, 11);
  ctx.fillStyle = row === 0 ? cloak : hair; ctx.fillRect(-7, -43, 14, row === 0 ? 12 : 5);
  if (row !== 0) {
    ctx.fillStyle = "#140b07";
    ctx.fillRect(row === 2 ? 2 : -3, -37, 2, 2);
    if (row >= 3) ctx.fillRect(2, -37, 2, 2);
  }
  ctx.restore();
}

function drawTaproomScene(ctx, dt) {
  const lv = S.taproomLv;
  const tapKey = `Taproom_Level_${lv}`;
  if (typeof ensureAssetLoaded === "function") {
    ensureAssetLoaded(tapKey);
    if (lv >= 5) { ensureAssetLoaded("Level_5_Chairs"); ensureAssetLoaded("Level_5_Bar"); ensureAssetLoaded("Level_5_Tables"); }
    if (S.stageBuilt) {
      ensureAssetLoaded(lv >= 4 ? "Level_4-5_Stage" : "Level_1-3_Stage");
      if (S.bookedBand) ensureAssetLoaded(`Band_${S.bookedBand}`);
      else ensureAssetLoaded("Stage_Band");
    }
  }
  const bgImg = LOADED_ASSETS[tapKey] || LOADED_ASSETS.Taproom_Level_1;
  const now = performance.now() * 0.001;

  if (bgImg) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(bgImg, 0, 0, 960, 450);
  } else {
    ctx.fillStyle = lv >= 4 ? "#261710" : "#1d110b";
    ctx.fillRect(0, 0, 960, 155);
    ctx.fillStyle = lv >= 3 ? "#3b2316" : "#301c11";
    ctx.fillRect(0, 155, 960, 295);
  }

  // Warm flickering hearth firelight overlay (bottom-left fireplace in Taproom_Level_1..5)
  if (!SPRITE_RENDER_CFG.reducedEffects) {
    const flick = 0.85 + Math.sin(now * 9.5) * 0.09 + Math.sin(now * 17.3) * 0.05;
    const hGrad = ctx.createRadialGradient(135, 292, 10, 145, 298, 195);
    hGrad.addColorStop(0, `rgba(255, 168, 62, ${0.26 * flick})`);
    hGrad.addColorStop(0.55, `rgba(240, 112, 32, ${0.10 * flick})`);
    hGrad.addColorStop(1, "rgba(255, 100, 20, 0)");
    ctx.fillStyle = hGrad;
    ctx.fillRect(0, 120, 360, 330);
  }

  // 1. Upstairs Balcony Secret Society Members (SS_01..SS_05) behind Railing.png
  (S.society.active || []).slice(0, 5).forEach((hero, i) => {
    const slot = (MAP_COORDS.societySlots || [])[i];
    if (!slot || hero.missionId) return;
    const isSel = (inspectedEntity && inspectedEntity.id === hero.id) || (hoveredEntity && hoveredEntity.id === hero.id);
    drawCharacterSprite(ctx, hero.assetKey, slot.x, slot.y, slot.clock || 6, "idle", i + 20, 0.78, isSel, hero);
  });
  if (LOADED_ASSETS.Railing) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(LOADED_ASSETS.Railing, 0, 0, 960, 450);
  }

  // 2. Animated Master Barkeep gliding smoothly behind the Bar Counter -> Bar Layer -> Draft Tap Prop
  const bkHome = MAP_COORDS.barkeepHome || { x: 536, y: 252, clock: 6 };
  if (barkeepAnim.targetX === undefined) barkeepAnim.targetX = bkHome.x;
  barkeepAnim.y = bkHome.y;
  const bkDx = barkeepAnim.targetX - barkeepAnim.x;
  let bkPose = barkeepAnim.pose;
  let bkClock = barkeepAnim.clock;
  if (Math.abs(bkDx) > 2.5) {
    const step = Math.min(Math.abs(bkDx), 145 * Math.max(0.016, dt || 0.016));
    barkeepAnim.x += Math.sign(bkDx) * step;
    bkPose = "walking";
    bkClock = bkDx > 0 ? 3 : 9;
  } else {
    barkeepAnim.x = barkeepAnim.targetX;
  }
  drawCharacterSprite(ctx, "Master_Barkeep", barkeepAnim.x, barkeepAnim.y, bkClock, bkPose, 0, 0.96);

  const barImg = lv === 5 ? LOADED_ASSETS.Level_5_Bar : LOADED_ASSETS["Level_1-4_Bar"];
  if (barImg) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(barImg, 0, 0, 960, 450);
  }

  // Render actual bar-angled Draft Tap Prop from Props_Taps_Memorials.png on the bar counter!
  const tapPos = MAP_COORDS.barTap || { x: 576, y: 238 };
  const propsImg = LOADED_ASSETS.Props_Taps_Memorials;
  if (propsImg) {
    const rl = getDiff().realLifeRules;
    const tapRect = (S.tapTier === 3 && !rl)
      ? UI_SLICE_DEFAULTS.props.tapAlch
      : (S.tapTier >= 2 ? UI_SLICE_DEFAULTS.props.tapBrass : UI_SLICE_DEFAULTS.props.tapWood);
    const tapH = S.tapTier === 3 && !rl ? 48 : (S.tapTier >= 2 ? 42 : 30);
    const tapW = tapH * (tapRect.w * 2400) / (tapRect.h * 1792);
    // Subtle grounding shadow so the tap sits naturally flush on the wood bar top
    ctx.save();
    ctx.fillStyle = "rgba(18, 8, 3, 0.36)";
    ctx.beginPath();
    ctx.ellipse(tapPos.x, tapPos.y + 4, tapW * 0.46, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    drawNormSlice(ctx, propsImg, tapRect, tapPos.x - tapW / 2, tapPos.y - tapH + 6, tapW, tapH);
  }

  // 3. Ensure active tier furniture depth layers are loaded (Lv.1-2 Rustic Oak | Lv.3-4 Mahogany & Leather | Lv.5 Royal Velvet)
  const furnTier = lv >= 5 ? "Level_5" : (lv >= 3 ? "Level_3-4" : "Level_1-2");
  if (lv >= 3 && typeof ensureAssetLoaded === "function") {
    ensureAssetLoaded(`${furnTier}_Chairs`);
    ensureAssetLoaded(`${furnTier}_ChairSeats`);
    ensureAssetLoaded(`${furnTier}_ChairBacks`);
    ensureAssetLoaded(`${furnTier}_Tables`);
  }

  // 4. Right-Wall Live Music Stage (1b-5b) + Animated 3-Piece Weekend Band
  if (S.stageBuilt) {
    const stgImg = lv >= 4 ? LOADED_ASSETS["Level_4-5_Stage"] : LOADED_ASSETS["Level_1-3_Stage"];
    if (stgImg) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(stgImg, 0, 0, 960, 450);
    }
    if (isWeekendBandActive()) {
      const bandKey = S.bookedBand ? `Band_${S.bookedBand}` : "Stage_Band";
      const bandSheet = LOADED_ASSETS[bandKey] || LOADED_ASSETS.Stage_Band;
      const sheetW = bandSheet ? (bandSheet.width || bandSheet.naturalWidth) : 1;
      const sheetH = bandSheet ? (bandSheet.height || bandSheet.naturalHeight) : 1;
      const cols = sheetW > sheetH * 3.2 ? 12 : (sheetW > sheetH * 1.65 ? 6 : 4);
      const songCfg = (typeof BAND_SONGS !== "undefined" && S.bookedBand && BAND_SONGS[S.bookedBand]) ? BAND_SONGS[S.bookedBand] : { stepSec: 0.24 };
      // 64-substep (~6.1s to 8.6s) smooth ±1 adjacent-frame choreography across 12 frames (zero pose jumps!)
      const PHRASES_12 = [
        // Row 0 (Lead Vocalist / Frontperson): Verse sway -> Chorus rise -> Expressive climax -> Smooth return
        [0,1,2,3,2,1,0,1, 2,3,4,3,2,1,2,3, 4,5,6,7,6,5,6,7, 8,7,6,7,8,9,8,7, 8,9,10,11,10,9,10,11, 10,9,8,9,10,11,0,1, 2,3,2,1,0,11,10,11, 0,1,2,1,0,1,0,0],
        // Row 1 (Melody / Strings / Pipes): Steady rhythm -> Building phrase -> Solo flourish -> Pocket resolve
        [0,1,2,1,0,1,2,3, 2,1,2,3,4,3,2,1, 2,3,4,5,4,3,4,5, 6,7,6,5,6,7,8,7, 8,9,10,11,10,9,8,9, 10,11,10,9,8,7,6,5, 4,3,2,1,2,3,2,1, 0,1,2,1,0,11,0,0],
        // Row 2 (Drums / Rhythm): Tight groove -> Chorus drive -> Cymbal/tambourine peak -> Smooth settle
        [0,1,2,1,0,1,2,3, 2,1,0,1,2,3,4,3, 4,5,6,7,6,5,4,5, 6,7,8,7,6,5,6,7, 8,9,10,11,10,9,8,9, 10,11,0,11,10,9,8,7, 6,5,4,3,2,1,0,1, 2,1,0,1,0,1,0,0]
      ];
      // 2 animation subframes per musical step (~8-10 fps smooth playback synced to song tempo!)
      const subStep = Math.floor(now / ((songCfg.stepSec || 0.24) * 0.5)) % 64;
      const phraseStep = Math.floor(subStep / 2);
      const bandPos = MAP_COORDS.bandPerformers || DEFAULT_MAP_COORDS.bandPerformers;
      if (bandSheet) {
        const sw = sheetW / cols;
        const sh = sheetH / 3;
        const ordered = bandPos.map((pos, rIdx) => ({ pos, rIdx })).sort((a, b) => a.pos.y - b.pos.y);
        ordered.forEach(({ pos, rIdx }) => {
          const f12 = PHRASES_12[rIdx % 3][subStep];
          const col = cols === 12 ? f12 : (cols === 6 ? Math.floor(f12 / 2) : (phraseStep % 4));
          // Full foreground character scale matching standing heroes & patrons beside the stage!
          const dh = 78;
          const dw = dh * (sw / sh);
          ctx.fillStyle = "rgba(0,0,0,0.34)";
          ctx.beginPath();
          ctx.ellipse(Math.round(pos.x), Math.round(pos.y + 1), 15, 5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(bandSheet, col * sw + 1, rIdx * sh + 1, sw - 2, sh - 2, Math.round(pos.x - dw / 2), Math.round(pos.y - dh + 4), Math.round(dw), Math.round(dh));
        });
      }
      // Floating music notes synced to band tempo
      if (!SPRITE_RENDER_CFG.reducedEffects) {
        ctx.fillStyle = "#ffe58f";
        ctx.font = "bold 14px sans-serif";
        ctx.textAlign = "center";
        const noteY = 282 - ((now * 16) % 24);
        ctx.globalAlpha = 1 - ((now * 16) % 24) / 24;
        ctx.fillText(phraseStep % 2 === 0 ? "♪" : "♫", 808 + Math.sin(now * 3.5) * 10, noteY);
        ctx.fillText(phraseStep % 2 === 1 ? "♪" : "♬", 876 + Math.cos(now * 2.8) * 9, noteY + 10);
        ctx.globalAlpha = 1;
      }
    }
  }

  // 5. Y-Sorted Render Queue: Exact 4 Split Tabletops + 22 Depth-Split Chairs/Stools/Backrests + Guild Floor Heroes + Patrons
  const renderQueue = [];
  const chairLayerImgs = {
    chairs: LOADED_ASSETS[`${furnTier}_Chairs`]     || LOADED_ASSETS["Level_1-2_Chairs"],
    seats:  LOADED_ASSETS[`${furnTier}_ChairSeats`] || LOADED_ASSETS["Level_1-2_ChairSeats"],
    backs:  LOADED_ASSETS[`${furnTier}_ChairBacks`] || LOADED_ASSETS["Level_1-2_ChairBacks"]
  };
  if (typeof CHAIR_SLICES !== "undefined") {
    CHAIR_SLICES.forEach(cs => {
      const img = chairLayerImgs[cs.layer];
      if (!img) return;
      const cw = img.width || img.naturalWidth;
      const ch = img.height || img.naturalHeight;
      if (!cw || !ch) return;
      renderQueue.push({
        footY: cs.footY,
        draw: () => {
          ctx.save();
          if (cs.clipPoly && cs.clipPoly.length >= 3) {
            ctx.beginPath();
            ctx.moveTo(cs.clipPoly[0][0], cs.clipPoly[0][1]);
            for (let i = 1; i < cs.clipPoly.length; i++) ctx.lineTo(cs.clipPoly[i][0], cs.clipPoly[i][1]);
            ctx.closePath();
            ctx.clip();
          }
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(
            img,
            (cs.x / 960) * cw, (cs.y / 450) * ch, (cs.w / 960) * cw, (cs.h / 450) * ch,
            cs.x, cs.y, cs.w, cs.h
          );
          ctx.restore();
        }
      });
    });
  }
  const tablesImg = LOADED_ASSETS[`${furnTier}_Tables`] || LOADED_ASSETS["Level_1-2_Tables"];
  if (tablesImg) {
    const tw = tablesImg.width || tablesImg.naturalWidth;
    const th = tablesImg.height || tablesImg.naturalHeight;
    TABLE_SLICES.forEach(tb => {
      renderQueue.push({
        footY: tb.footY,
        draw: () => {
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(
            tablesImg,
            (tb.x / 960) * tw, (tb.y / 450) * th, (tb.w / 960) * tw, (tb.h / 450) * th,
            tb.x, tb.y, tb.w, tb.h
          );
        }
      });
    });
  }

  // Guild Floor Operatives (Vespera in G_01 Guild Booth + remaining floor/stage heroes)
  const bandPlaying = isWeekendBandActive() || S.guild.some(h => !h.missionId && h.station === "stage");
  let floorSlotIdx = 0;
  S.guild.forEach((h, idx) => {
    if (h.missionId || h.injuredDays > 0) return;
    if (h.station === "forge" || h.station === "stables" || h.station === "garden") return; // Rendered outdoors in Courtyard!
    let slot;
    if (h.station === "stage" && S.stageBuilt) {
      slot = { x: MAP_COORDS.stageCenter.x, y: MAP_COORDS.stageCenter.y, clock: 8, lookMode: "fixed", seated: false };
    } else if (h.isVespera) {
      slot = (MAP_COORDS.guildSlots || [])[0];
    } else {
      floorSlotIdx++;
      slot = (MAP_COORDS.guildSlots || [])[floorSlotIdx % 20];
    }
    if (!slot) return;

    let clk = slot.clock || 6;
    if (slot.lookMode === "stage_when_active" && bandPlaying) {
      clk = getClockAngle(slot.x, slot.y, MAP_COORDS.stageCenter.x, MAP_COORDS.stageCenter.y);
    } else if (slot.lookMode === "center") {
      clk = getClockAngle(slot.x, slot.y, MAP_COORDS.roomCenter.x, MAP_COORDS.roomCenter.y);
    }
    const pose = h.station === "stage" ? "action" : (slot.seated ? "seated" : "idle");
    const isSel = (inspectedEntity && inspectedEntity.id === h.id) || (hoveredEntity && hoveredEntity.id === h.id);
    const scale = h.isVespera ? 0.90 : 0.94;
    renderQueue.push({
      footY: slot.y,
      draw: () => {
        drawCharacterSprite(ctx, h.assetKey, slot.x, slot.y, clk, pose, idx + 1, scale, isSel, h);
        if (isSel) {
          ctx.font = "bold 10px sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = "#ffe58f";
          ctx.fillText(`${h.isVespera ? "Vespera" : h.name} (Lv.${h.lv})`, slot.x, slot.y - SPRITE_RENDER_CFG.renderHeight * scale - 4);
        }
      }
    });
  });

  // Walking & Seated Patrons (seamless swap into seated/drinking sprites on stools & chairs!)
  S.patrons.forEach((p, idx) => {
    const isSeated = p.state === "waiting" || p.state === "drinking";
    const seatObj = isSeated ? (MAP_COORDS.seats || []).find(s => s.id === p.seatId) : null;
    const seatHip = seatObj && seatObj.type === "chair"
      ? (SPRITE_RENDER_CFG.chairHipOffset ?? 6)
      : (SPRITE_RENDER_CFG.stoolHipOffset ?? SPRITE_RENDER_CFG.hipOffset);
    const drawY = isSeated ? p.y + seatHip : p.y;
    const isTarget = holdState.active && holdState.targetPatronId === p.id;
    const isSel = isTarget || (inspectedEntity && inspectedEntity.id === p.id) || (hoveredEntity && hoveredEntity.id === p.id);

    renderQueue.push({
      footY: p.y,
      draw: () => {
        drawCharacterSprite(ctx, p.assetKey, p.x, drawY, p.clock, p.state, idx + 40, 0.96, isSel);
        if (p.state === "waiting") {
          const ratio = Math.max(0, p.patience / p.maxPatience);
          const barW = 36;
          const bx = Math.round(p.x - barW / 2);
          const by = Math.round(drawY - SPRITE_RENDER_CFG.renderHeight - 10);

          // Parchment Order Bubble above head
          const bubW = p.isSoldier ? 40 : 28;
          const bubH = 24;
          const bubX = Math.round(p.x - bubW / 2);
          const bubY = by - bubH - 3;
          ctx.fillStyle = p.isSoldier ? "rgba(62, 14, 18, 0.94)" : "rgba(248, 238, 214, 0.95)";
          ctx.strokeStyle = p.isSoldier ? "#ff6b6b" : "#5c361d";
          ctx.lineWidth = 1.5;
          ctx.fillRect(bubX, bubY, bubW, bubH);
          ctx.strokeRect(bubX, bubY, bubW, bubH);

          const it = MENU_ITEMS.find(m => m.id === p.orderId);
          const icoIdx = p.isSwill ? UI_ICON_IDX.swill : (it ? it.iconIdx : UI_ICON_IDX.swill);
          if (p.isSoldier) {
            drawItemIconCanvas(ctx, UI_ICON_IDX.suspicion, p.x - 9, bubY + 12, 16);
            drawItemIconCanvas(ctx, icoIdx, p.x + 9, bubY + 12, 17);
          } else if (!drawItemIconCanvas(ctx, icoIdx, p.x, bubY + 12, 19)) {
            ctx.font = "bold 12px sans-serif";
            ctx.textAlign = "center";
            ctx.fillStyle = "#1b0f0a";
            ctx.fillText(it ? it.emoji : "🪣", p.x, bubY + 16);
          }

          // Crisp Patience Bar + Color-Coded Patience Ring & Pulsing Red Banner Crest for Regime Patrols!
          const pCol = ratio >= 0.50 ? "#45c86b" : (ratio >= 0.25 ? "#f3c852" : "#ff4444");
          if (p.isSoldier) {
            const pulse = 0.65 + 0.35 * Math.sin(now * 8);
            ctx.save();
            ctx.fillStyle = `rgba(220, 32, 48, ${pulse.toFixed(2)})`;
            ctx.beginPath();
            ctx.moveTo(p.x, bubY - 12);
            ctx.lineTo(p.x + 7, bubY - 8);
            ctx.lineTo(p.x + 5, bubY - 1);
            ctx.lineTo(p.x, bubY + 2);
            ctx.lineTo(p.x - 5, bubY - 1);
            ctx.lineTo(p.x - 7, bubY - 8);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "#ffe08a";
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.restore();
          }
          // Mini circular patience ring beside the bar for instant peripheral scanning
          ctx.save();
          ctx.strokeStyle = "rgba(10,5,3,0.85)";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(bx - 7, by + 2, 5.5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = pCol;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(bx - 7, by + 2, 5.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
          ctx.stroke();
          ctx.restore();

          // Patience bar
          ctx.fillStyle = "rgba(10, 5, 3, 0.92)";
          ctx.fillRect(bx - 1, by - 1, barW + 2, 6);
          ctx.fillStyle = pCol;
          ctx.fillRect(bx, by, Math.round(barW * ratio), 4);
        } else if (p.bubbleText) {
          ctx.font = "bold 11px sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = "rgba(0,0,0,0.8)";
          ctx.fillText(p.bubbleText, p.x + 1, drawY - SPRITE_RENDER_CFG.renderHeight - 5);
          ctx.fillStyle = "#ffe58f";
          ctx.fillText(p.bubbleText, p.x, drawY - SPRITE_RENDER_CFG.renderHeight - 6);
        }
      }
    });
  });

  renderQueue.sort((a, b) => a.footY - b.footY);
  renderQueue.forEach(item => item.draw());

  // Ambient hearth embers & golden dust motes (intensify during Pour Combo Fever!)
  if (!SPRITE_RENDER_CFG.reducedEffects) {
    const fever = (S && S.pourStreak >= 5) ? 1.65 : 1.0;
    ambientEmbers.forEach(em => {
      em.y -= em.vy * fever * dt;
      em.x += (em.vx + Math.sin(now * 4 + em.phase) * 8) * dt;
      if (em.y < 210) { em.y = 315 + Math.random() * 14; em.x = 115 + Math.random() * 44; }
      const alpha = Math.max(0, Math.min(0.92, (em.y - 210) / 95));
      ctx.fillStyle = `rgba(255, ${145 + Math.floor(alpha * 90)}, 40, ${alpha})`;
      ctx.fillRect(Math.round(em.x), Math.round(em.y), em.size * (fever > 1 ? 1.25 : 1), em.size * (fever > 1 ? 1.25 : 1));
    });
    dustMotes.forEach(dm => {
      dm.x += dm.vx * dt;
      if (dm.x > 965) dm.x = -5;
      const my = dm.y + Math.sin(now * 1.1 + dm.phase) * 7;
      ctx.fillStyle = `rgba(255, 228, 165, ${0.14 + Math.sin(now * 2 + dm.phase) * 0.08})`;
      ctx.fillRect(Math.round(dm.x), Math.round(my), 2, 2);
    });
  }

  // Live Glowing Pour Combo Streak Pill (top-right of Taproom during active service)
  if (S && S.phase === "service" && (S.pourStreak || 0) >= 3) {
    const st = S.pourStreak;
    const isFever = st >= 8;
    const bonusPct = isFever ? 35 : (st >= 5 ? 20 : 10);
    const label = isFever ? `🔥 FEVER ×${st} (+${bonusPct}% TIPS!)` : `🔥 STREAK ×${st} (+${bonusPct}% TIPS)`;
    ctx.save();
    const w = isFever ? 210 : 188;
    const x = 12, y = 414;
    const pulse = 0.82 + 0.18 * Math.sin(now * 8);
    ctx.fillStyle = isFever ? "rgba(92, 22, 10, 0.92)" : "rgba(42, 22, 8, 0.90)";
    ctx.strokeStyle = isFever ? `rgba(255, 224, 96, ${pulse})` : "#e5a93c";
    ctx.lineWidth = isFever ? 2.2 : 1.5;
    ctx.fillRect(x, y, w, 24);
    ctx.strokeRect(x, y, w, 24);
    ctx.font = "bold 11.5px 'Bitter', Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillStyle = isFever ? "#fff2a8" : "#ffd670";
    ctx.fillText(label, x + w / 2, y + 16);
    ctx.restore();
  }
}

function drawCourtyardScene(ctx, dt = 0.016) {
  const bs = S.blacksmithLv;
  const isUpgradedExterior = S.taproomLv >= 5;
  const key = isUpgradedExterior
    ? `Courtyard_BS${bs}-${S.stablesBuilt ? "S2-5" : "S0-5"}`
    : `Courtyard_BS${bs}-${S.stablesBuilt ? (S.taproomLv >= 4 ? "S2-5" : "S1") : "S0"}`;
  if (typeof ensureAssetLoaded === "function") {
    ensureAssetLoaded(key);
    if (S.stablesBuilt) ensureAssetLoaded("Horses");
  }
  const bg = LOADED_ASSETS[key] || LOADED_ASSETS[`Courtyard_BS${bs}-S0`] || LOADED_ASSETS["Courtyard_BS0-S0"];
  const now = performance.now() * 0.001;
  const cy = MAP_COORDS.courtyard || DEFAULT_MAP_COORDS.courtyard;
  const seasonId = typeof getGameSeasonId === "function" ? getGameSeasonId(S.week) : "summer";
  const todId = typeof getGameTimeOfDayId === "function" ? getGameTimeOfDayId() : "morning";

  if (bg && typeof drawExteriorEnvironment === "function") {
    drawExteriorEnvironment(ctx, bg, key, seasonId, todId, now, dt, false);
  } else if (bg) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(bg, 0, 0, 960, 450);
  } else {
    const sky = ctx.createLinearGradient(0, 0, 0, 180);
    sky.addColorStop(0, "#1c2c3b"); sky.addColorStop(1, "#3b5249");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, 960, 180);
    ctx.fillStyle = "#2b4228"; ctx.fillRect(0, 180, 960, 270);
  }

  const queue = [];

  // Vespera's Courtyard Memorial Statue (rendered from Props_Taps_Memorials.png when fallen at Lv.4-5!)
  if (S.vesperaDead && S.taproomLv >= 4) {
    const st = cy.vesperaStatue || { x: 588, y: 320 };
    queue.push({
      footY: st.y,
      draw: () => {
        const propsImg = LOADED_ASSETS.Props_Taps_Memorials;
        if (propsImg) {
          const r = UI_SLICE_DEFAULTS.props.vesperaStatue;
          const dh = 92;
          const dw = dh * (r.w * 2400) / (r.h * 1792);
          drawNormSlice(ctx, propsImg, r, st.x - dw / 2, st.y - dh + 8, dw, dh);
        } else {
          ctx.fillStyle = "#8d969e"; ctx.fillRect(st.x - 18, st.y - 68, 36, 68);
        }
        ctx.font = "bold 10px sans-serif"; ctx.textAlign = "center";
        ctx.fillStyle = "#ffe58f";
        ctx.fillText("🕯️ Vespera Memorial", st.x, st.y + 14);
      }
    });
  }

  // Owned Warhorses in mapped stalls/paddocks (HORSE_1..6)
  const hSheet = LOADED_ASSETS.Horses;
  const hSlots = cy.horseSlots || DEFAULT_MAP_COORDS.courtyard.horseSlots;
  S.horses.forEach((h, i) => {
    const sl = hSlots[i % hSlots.length];
    queue.push({
      footY: sl.y,
      draw: () => {
        if (hSheet) {
          const sw = (hSheet.width || hSheet.naturalWidth) / 4;
          const sh = (hSheet.height || hSheet.naturalHeight) / 4;
          const row = h.stars >= 4.0 ? 2 : 0; // Golden-barded white warhorse for 4.0★+!
          const col = Math.floor((now * 2.2 + i) % 2);
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.translate(Math.round(sl.x), Math.round(sl.y));
          if (sl.clock >= 7 && sl.clock <= 11) ctx.scale(-1, 1);
          ctx.fillStyle = "rgba(0,0,0,0.4)";
          ctx.beginPath(); ctx.ellipse(0, -2, 22, 6, 0, 0, Math.PI * 2); ctx.fill();
          ctx.drawImage(hSheet, col * sw + 2, row * sh + 2, sw - 4, sh - 4, -34, -64, 68, 68);
          ctx.restore();
        }
        ctx.font = "bold 10px sans-serif"; ctx.textAlign = "center";
        ctx.fillStyle = h.stars >= 4.0 ? "#ffe58f" : "#f4eadc";
        ctx.fillText(`${h.name} ${h.stars.toFixed(1)}★`, sl.x, sl.y + 13);
      }
    });
  });

  // Outdoor Campus Operatives: Herb Garden (HERB_1..3), Blacksmith Forge (FORGE_1), Stables (STABLE_1..2)
  let gardenIdx = 0, stableIdx = 0;
  S.guild.forEach((h, idx) => {
    if (h.missionId || h.injuredDays > 0) return;
    let slot = null, pose = "idle";
    if (h.station === "garden") {
      slot = (cy.gardenSlots || DEFAULT_MAP_COORDS.courtyard.gardenSlots)[gardenIdx++ % 3];
      pose = "action";
    } else if (h.station === "forge" && S.blacksmithLv >= 1) {
      slot = cy.forgeSlot || DEFAULT_MAP_COORDS.courtyard.forgeSlot;
      pose = "action";
    } else if (h.station === "stables" && S.stablesBuilt) {
      slot = (cy.stableSlots || DEFAULT_MAP_COORDS.courtyard.stableSlots)[stableIdx++ % 2];
      pose = "idle";
    }
    if (!slot) return;
    const isSel = (inspectedEntity && inspectedEntity.id === h.id) || (hoveredEntity && hoveredEntity.id === h.id);
    queue.push({
      footY: slot.y,
      draw: () => {
        drawCharacterSprite(ctx, h.assetKey, slot.x, slot.y, slot.clock || 4, pose, idx, 0.90, isSel, h);
        ctx.font = "bold 9.5px sans-serif"; ctx.textAlign = "center";
        ctx.fillStyle = "#bfeaff";
        ctx.fillText(`${h.isVespera ? "Vespera" : h.name} (${h.station})`, slot.x, slot.y + 12);
      }
    });
  });

  queue.sort((a, b) => a.footY - b.footY);
  queue.forEach(item => item.draw());

  // Subtle status badge overlay in top-left of Courtyard (includes Season & Time of Day!)
  const sObj = (typeof SEASONS !== "undefined" ? SEASONS.find(x => x.id === seasonId) : null) || { icon: "☀️", name: "Summer" };
  const tObj = (typeof TIMES_OF_DAY !== "undefined" ? TIMES_OF_DAY.find(x => x.id === todId) : null) || { icon: "🌤️", name: "Morning" };
  ctx.fillStyle = "rgba(12, 7, 4, 0.82)";
  ctx.fillRect(10, 10, 430, 24);
  ctx.strokeStyle = "#c89b3c";
  ctx.strokeRect(10, 10, 430, 24);
  ctx.fillStyle = "#f3c852";
  ctx.font = "bold 11px sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(`${sObj.icon} ${sObj.name} · ${tObj.icon} ${tObj.name}  •  ⚒️ Forge Lv.${S.blacksmithLv}  •  🐎 Stables: ${S.stablesBuilt ? `${S.horses.length}/6` : "Unbuilt"}`, 18, 26);
}

function drawSanctumScene(ctx) {
  if (typeof ensureAssetLoaded === "function") {
    ensureAssetLoaded("Secret_Society_Room");
    ensureAssetLoaded("Sanctum_Table");
  }
  const bg = LOADED_ASSETS.Secret_Society_Room;
  const now = performance.now() * 0.001;

  if (bg) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(bg, 0, 0, 960, 450);
  } else {
    ctx.fillStyle = "#12080d"; ctx.fillRect(0, 0, 960, 450);
  }

  // Memorial Candles on the Bench of the Fallen (clickable memorial plaques!)
  const candles = MAP_COORDS.fallenCandles || DEFAULT_MAP_COORDS.fallenCandles;
  const propsImg = LOADED_ASSETS.Props_Taps_Memorials;
  const fallenList = S.society.fallen || [];
  fallenList.forEach((f, i) => {
    const pos = candles[i % candles.length];
    const isHov = (hoveredEntity && hoveredEntity.kind === "fallen" && hoveredEntity.id === f.id) ||
                  (inspectedEntity && inspectedEntity.kind === "fallen" && inspectedEntity.id === f.id);
    if (isHov) {
      ctx.save();
      ctx.strokeStyle = "#ffe58f";
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(pos.x, pos.y - 12, 16, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    if (propsImg) {
      const cRect = UI_SLICE_DEFAULTS.props.candles[i % 3];
      const ch = 28;
      const cw = ch * (cRect.w * 2400) / (cRect.h * 1792);
      drawNormSlice(ctx, propsImg, cRect, pos.x - cw / 2, pos.y - ch + 4, cw, ch);
      // Soft flickering candle glow halo
      const glow = ctx.createRadialGradient(pos.x, pos.y - ch + 6, 1, pos.x, pos.y - ch + 6, 14 + Math.sin(now * 9 + i) * 3);
      glow.addColorStop(0, "rgba(255, 210, 95, 0.55)");
      glow.addColorStop(1, "rgba(255, 130, 30, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(pos.x, pos.y - ch + 6, 16, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = "#f2e6d0"; ctx.fillRect(pos.x - 2, pos.y - 10, 5, 10);
      ctx.fillStyle = "#ffae34"; ctx.beginPath(); ctx.arc(pos.x, pos.y - 13, 3, 0, Math.PI * 2); ctx.fill();
    }
  });

  // 5 Inner Circle Council Operatives around the Rose War Table (properly zoomed & depth-sorted with Sanctum_Table.png!)
  const seats = MAP_COORDS.sanctumCouncil || DEFAULT_MAP_COORDS.sanctumCouncil;
  const q = [];
  if (LOADED_ASSETS.Sanctum_Table) {
    q.push({
      footY: 342,
      draw: () => {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(LOADED_ASSETS.Sanctum_Table, 0, 0, 960, 450);
      }
    });
  }
  seats.forEach((st, idx) => {
    const hero = S.society.active[idx];
    const seatScale = st.scale || (st.y > 340 ? 1.62 : 1.48);
    q.push({
      footY: st.y,
      draw: () => {
        if (!hero) {
          ctx.strokeStyle = "rgba(243, 200, 82, 0.25)";
          ctx.beginPath(); ctx.ellipse(st.x, st.y - 16, 18, 8, 0, 0, Math.PI * 2); ctx.stroke();
          return;
        }
        if (hero.missionId) return;
        const isSel = (inspectedEntity && inspectedEntity.id === hero.id) || (hoveredEntity && hoveredEntity.id === hero.id);
        drawCharacterSprite(ctx, hero.assetKey, st.x, st.y, st.clock, "seated", idx + 10, seatScale, isSel, hero);
        ctx.font = "bold 10.5px sans-serif";
        ctx.textAlign = "center";
        const lblY = st.y > 340 ? st.y + 12 : st.y - SPRITE_RENDER_CFG.renderHeight * seatScale + 4;
        ctx.fillStyle = "rgba(0,0,0,0.88)";
        ctx.fillText(`Lv.${hero.lv} ${hero.isVespera ? "Vespera" : hero.name}`, st.x + 1, lblY + 1);
        ctx.fillStyle = "#ffd4ec";
        ctx.fillText(`Lv.${hero.lv} ${hero.isVespera ? "Vespera" : hero.name}`, st.x, lblY);
      }
    });
  });
  q.sort((a, b) => a.footY - b.footY);
  q.forEach(item => item.draw());

  if (S.week >= 51) {
    ctx.fillStyle = "rgba(22, 6, 15, 0.88)";
    ctx.fillRect(270, 396, 420, 38);
    ctx.strokeStyle = "#d14f6e"; ctx.lineWidth = 2;
    ctx.strokeRect(270, 396, 420, 38);
    ctx.fillStyle = "#ffe58f";
    ctx.font = "bold 13.5px Bitter, Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(`⚔️ COUP OVERTHROW PROBABILITY: ${S.endgame.overthrowProb}%`, 480, 420);
  }
}

const TAVERN_WALL_SIGN_IMG = new Image();
TAVERN_WALL_SIGN_IMG.src = "src/ui/tavern_wall_sign.png";

function renderTitleCanvas(dt = 0.016) {
  const c = document.getElementById("title-canvas");
  if (!c || isTitleHidden()) return;
  const ctx = c.getContext("2d");
  const now = performance.now() * 0.001;
  const hr = new Date().getHours();
  const seasonId = typeof getLocalSeasonId === "function" ? getLocalSeasonId() : "summer";
  const todId = typeof getLocalTimeOfDayId === "function" ? getLocalTimeOfDayId(hr) : "golden";
  const sObj = (typeof SEASONS !== "undefined" ? SEASONS.find(x => x.id === seasonId) : null) || { icon: "☀️", name: "Summer" };
  const tObj = (typeof TIMES_OF_DAY !== "undefined" ? TIMES_OF_DAY.find(x => x.id === todId) : null) || { icon: "🌇", name: "Dusk" };

  const badge = document.getElementById("title-time-badge");
  if (badge) badge.textContent = `${sObj.icon} ${sObj.name} · ${tObj.icon} ${tObj.name} (${hr}:00)`;

  if (LOADED_ASSETS.intro_backdrop) {
    if (typeof drawExteriorEnvironment === "function") {
      drawExteriorEnvironment(ctx, LOADED_ASSETS.intro_backdrop, "intro_backdrop", seasonId, todId, now, dt, true);
    } else {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(LOADED_ASSETS.intro_backdrop, 0, 0, 960, 450);
    }

    // Animated swinging Cobalt Chicken wall sign anchored directly to the building's angled iron bracket!
    if (TAVERN_WALL_SIGN_IMG.complete && TAVERN_WALL_SIGN_IMG.naturalWidth > 0) {
      const sx = 960 / 1376;
      const sy = 450 / 768;
      const pivotX = 661 * sx;
      const pivotY = 411 * sy;
      const ox = (641 - 661) * sx;
      const oy = (406 - 411) * sy;
      const dw = 40 * sx;
      const dh = 61 * sy;
      const swing = Math.sin(now * 1.55) * 0.11 + Math.sin(now * 2.9) * 0.025;

      // Subtle dynamic shadow cast onto the stone wall behind the swinging sign
      ctx.save();
      ctx.translate(pivotX + 2.2, pivotY + 1.8);
      ctx.rotate(swing * 0.85);
      ctx.globalAlpha = 0.34;
      ctx.fillStyle = "#080504";
      ctx.beginPath();
      ctx.moveTo(ox + 2, oy + 6);
      ctx.lineTo(ox + dw - 1, oy + 2);
      ctx.lineTo(ox + dw - 1, oy + dh - 9);
      ctx.quadraticCurveTo(ox + dw / 2, oy + dh + 1, ox + 2, oy + dh - 7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // The actual angled Cobalt Chicken tavern sign swinging from its iron rings
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(pivotX, pivotY);
      ctx.rotate(swing);
      ctx.drawImage(TAVERN_WALL_SIGN_IMG, ox, oy, dw, dh);
      ctx.restore();
    }
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, 450);
    g.addColorStop(0, "#101829"); g.addColorStop(1, "#241914");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 960, 450);
  }

  // Render ornate Title Plaque & Petal & Thorn Crest from ui_intro_crest.png
  const crestImg = LOADED_ASSETS.ui_intro_crest;
  if (crestImg) {
    const cr = UI_SLICE_DEFAULTS.ui_intro_crest;
    drawNormSlice(ctx, crestImg, cr.titlePlaque, 492, 16, 376, 118);
    ctx.save();
    ctx.globalAlpha = 0.88 + Math.sin(now * 2.2) * 0.08;
    drawNormSlice(ctx, crestImg, cr.medallion, 868, 342, 74, 92);
    ctx.restore();
  }
}

function renderGameCanvas(dt) {
  const canvas = document.getElementById("game-canvas");
  if (!canvas || !S) return;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, 960, 450);

  if (S.room === "courtyard") drawCourtyardScene(ctx, dt);
  else if (S.room === "sanctum") drawSanctumScene(ctx);
  else drawTaproomScene(ctx, dt);

  // Serve splash / gold sparkle particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i];
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 95 * dt;
    if (pt.life <= 0) { particles.splice(i, 1); continue; }
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
    ctx.restore();
  }

  // Floating Gold / Intel / Reaction Popups
  for (let i = floatTexts.length - 1; i >= 0; i--) {
    const ft = floatTexts[i];
    ft.life -= dt;
    ft.y -= 24 * dt;
    if (ft.life <= 0) { floatTexts.splice(i, 1); continue; }
    ctx.save();
    ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
    ctx.font = "bold 12px 'Atkinson Hyperlegible', sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#000000";
    ctx.fillText(ft.text, Math.round(ft.x) + 1, Math.round(ft.y) + 2);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
    ctx.restore();
  }

  // Floating Gold Coin Arcs soaring from served patrons toward the Gold counter!
  if (typeof coinArcs !== "undefined") {
    for (let i = coinArcs.length - 1; i >= 0; i--) {
      const ca = coinArcs[i];
      ca.t += dt / ca.dur;
      if (ca.t >= 1) { coinArcs.splice(i, 1); continue; }
      const u = ca.t;
      const omt = 1 - u;
      const px = omt * omt * ca.x0 + 2 * omt * u * ca.cx + u * u * ca.x1;
      const py = omt * omt * ca.y0 + 2 * omt * u * ca.cy + u * u * ca.y1;
      ctx.save();
      ctx.globalAlpha = u > 0.8 ? (1 - u) * 5 : 1;
      ctx.fillStyle = "#2b1605";
      ctx.beginPath(); ctx.arc(Math.round(px), Math.round(py), 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffd85a";
      ctx.beginPath(); ctx.arc(Math.round(px), Math.round(py), 3.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fff7c2";
      ctx.fillRect(Math.round(px) - 1, Math.round(py) - 2, 1.5, 1.5);
      ctx.restore();
    }
  }

  // Smooth 60 FPS Pour Needle update (only touches 2 style properties, zero DOM rebuild!)
  const fill = document.getElementById("pour-fill");
  const needle = document.getElementById("pour-needle");
  if (fill && needle) {
    const p = holdState.active ? holdState.pct : 0;
    fill.style.width = `${p}%`;
    needle.style.left = `${p}%`;
  }
}

// Find clickable/hoverable hero or patron at canvas coordinates (cx, cy)
function findEntityAtCanvas(cx, cy) {
  if (!S) return null;
  if (S.room === "taproom") {
    for (let i = S.patrons.length - 1; i >= 0; i--) {
      const p = S.patrons[i];
      if (Math.hypot(p.x - cx, (p.y - 26) - cy) < 32) {
        return { kind: "patron", id: p.id, data: p };
      }
    }
    let floorSlotIdx = 0;
    for (let i = 0; i < S.guild.length; i++) {
      const h = S.guild[i];
      if (h.missionId || h.injuredDays > 0 || h.station === "forge" || h.station === "stables" || h.station === "garden") continue;
      let slot = h.station === "stage" && S.stageBuilt
        ? MAP_COORDS.stageCenter
        : (h.isVespera ? MAP_COORDS.guildSlots[0] : MAP_COORDS.guildSlots[++floorSlotIdx % 20]);
      if (slot && Math.hypot(slot.x - cx, (slot.y - 26) - cy) < 28) {
        return { kind: "hero", id: h.id, data: h };
      }
    }
    for (let i = 0; i < Math.min(5, S.society.active.length); i++) {
      const h = S.society.active[i];
      const sl = MAP_COORDS.societySlots[i];
      if (!h.missionId && sl && Math.hypot(sl.x - cx, (sl.y - 22) - cy) < 26) {
        return { kind: "society", id: h.id, data: h };
      }
    }
  } else if (S.room === "courtyard") {
    const cyM = MAP_COORDS.courtyard || DEFAULT_MAP_COORDS.courtyard;
    let gI = 0, sI = 0;
    for (const h of S.guild) {
      if (h.missionId || h.injuredDays > 0) continue;
      let sl = null;
      if (h.station === "garden") sl = cyM.gardenSlots[gI++ % 3];
      else if (h.station === "forge" && S.blacksmithLv >= 1) sl = cyM.forgeSlot;
      else if (h.station === "stables" && S.stablesBuilt) sl = cyM.stableSlots[sI++ % 2];
      if (sl && Math.hypot(sl.x - cx, (sl.y - 26) - cy) < 28) return { kind: "hero", id: h.id, data: h };
    }
  } else if (S.room === "sanctum") {
    const seats = MAP_COORDS.sanctumCouncil || DEFAULT_MAP_COORDS.sanctumCouncil;
    for (let i = 0; i < seats.length; i++) {
      const h = S.society.active[i];
      if (h && !h.missionId && Math.hypot(seats[i].x - cx, (seats[i].y - 26) - cy) < 30) {
        return { kind: "society", id: h.id, data: h };
      }
    }
    const candles = MAP_COORDS.fallenCandles || DEFAULT_MAP_COORDS.fallenCandles;
    const fallenList = S.society.fallen || [];
    for (let i = 0; i < fallenList.length; i++) {
      const pos = candles[i % candles.length];
      if (pos && Math.hypot(pos.x - cx, (pos.y - 12) - cy) < 22) {
        return { kind: "fallen", id: fallenList[i].id, data: fallenList[i] };
      }
    }
  }
  return null;
}
