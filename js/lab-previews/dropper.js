/**
 * Glass dropper + water splash — drips onto the real V (钒) cell.
 * Ported from code_artifact (1).html; Si tile removed.
 */

const V_ATOMIC = "23";

/**
 * @param {HTMLElement} root slot mount (gap-left)
 * @returns {{ destroy: () => void }}
 */
export function mountDropper(root) {
  const stage = root.closest(".table-stage") || document.querySelector(".table-stage");
  if (!stage) {
    console.warn("[dropper] .table-stage not found");
    return { destroy() {} };
  }

  root.classList.add("lab-preview__dropper");
  root.innerHTML = `
    <button type="button" class="lab-preview__hit" aria-label="挤出胶头滴管水珠"></button>
  `;

  const hitBtn = root.querySelector(".lab-preview__hit");

  const canvas = document.createElement("canvas");
  canvas.className = "lab-preview__dropper-layer";
  canvas.setAttribute("aria-hidden", "true");
  stage.appendChild(canvas);
  const ctx = canvas.getContext("2d");

  let width = 0;
  let height = 0;
  let dpr = 1;
  let running = true;
  let rafId = 0;
  let lastTs = null;

  function resize() {
    const rect = stage.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(1, Math.floor(rect.width));
    height = Math.max(1, Math.floor(rect.height));
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // ---- Audio (on by default; unlock on first user gesture) ----
  let audioCtx = null;
  let masterOut = null;
  let noiseBuffer = null;
  const soundMuted = false;
  let htmlUnlockAudio = null;

  function unlockIOSMediaSession() {
    try {
      if (!htmlUnlockAudio) {
        htmlUnlockAudio = new Audio(
          "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA"
        );
        htmlUnlockAudio.setAttribute("playsinline", "true");
        htmlUnlockAudio.volume = 0.01;
      }
      const p = htmlUnlockAudio.play();
      if (p && typeof p.catch === "function") p.catch(() => {});
    } catch {
      /* ignore */
    }
  }

  function ensureAudioSync() {
    unlockIOSMediaSession();

    if (!audioCtx) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return false;
      audioCtx = new AudioCtor();

      const masterGain = audioCtx.createGain();
      masterGain.gain.value = 1.9;

      const comp = audioCtx.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.knee.value = 12;
      comp.ratio.value = 6;
      comp.attack.value = 0.002;
      comp.release.value = 0.08;

      masterGain.connect(comp);
      comp.connect(audioCtx.destination);
      masterOut = masterGain;

      const len = Math.floor(audioCtx.sampleRate * 0.5);
      noiseBuffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }

    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }

    try {
      const silent = audioCtx.createBuffer(1, 1, audioCtx.sampleRate);
      const src = audioCtx.createBufferSource();
      src.buffer = silent;
      src.connect(audioCtx.destination);
      src.start(0);
    } catch {
      /* ignore */
    }

    return true;
  }

  function playSqueezeSound() {
    if (soundMuted || !audioCtx || !masterOut) return;
    if (audioCtx.state === "suspended") audioCtx.resume();
    const now = audioCtx.currentTime;

    const src = audioCtx.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = audioCtx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(780, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + 0.08);
    filter.Q.value = 2.0;

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.025, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(masterOut);
    src.start(now);
    src.stop(now + 0.1);
  }

  function playWaterImpactSound() {
    if (soundMuted || !audioCtx || !masterOut) return;
    if (audioCtx.state === "suspended") audioCtx.resume();
    const now = audioCtx.currentTime;
    const pitchVar = 0.94 + Math.random() * 0.12;

    const mainOsc = audioCtx.createOscillator();
    const mainGain = audioCtx.createGain();
    mainOsc.type = "sine";
    mainOsc.frequency.setValueAtTime(760 * pitchVar, now);
    mainOsc.frequency.exponentialRampToValueAtTime(2150 * pitchVar, now + 0.072);
    mainGain.gain.setValueAtTime(0.001, now);
    mainGain.gain.linearRampToValueAtTime(0.62, now + 0.004);
    mainGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.115);
    mainOsc.connect(mainGain);
    mainGain.connect(masterOut);
    mainOsc.start(now);
    mainOsc.stop(now + 0.125);

    const harmOsc = audioCtx.createOscillator();
    const harmGain = audioCtx.createGain();
    harmOsc.type = "sine";
    harmOsc.frequency.setValueAtTime(1520 * pitchVar, now + 0.002);
    harmOsc.frequency.exponentialRampToValueAtTime(3400 * pitchVar, now + 0.065);
    harmGain.gain.setValueAtTime(0.001, now);
    harmGain.gain.linearRampToValueAtTime(0.16, now + 0.005);
    harmGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.085);
    harmOsc.connect(harmGain);
    harmGain.connect(masterOut);
    harmOsc.start(now);
    harmOsc.stop(now + 0.095);

    const sparkleSrc = audioCtx.createBufferSource();
    sparkleSrc.buffer = noiseBuffer;
    const sparkleFilter = audioCtx.createBiquadFilter();
    sparkleFilter.type = "bandpass";
    sparkleFilter.frequency.setValueAtTime(5200 * pitchVar, now);
    sparkleFilter.Q.value = 1.6;
    const sparkleGain = audioCtx.createGain();
    sparkleGain.gain.setValueAtTime(0.001, now);
    sparkleGain.gain.linearRampToValueAtTime(0.1, now + 0.003);
    sparkleGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.048);
    sparkleSrc.connect(sparkleFilter);
    sparkleFilter.connect(sparkleGain);
    sparkleGain.connect(masterOut);
    sparkleSrc.start(now);
    sparkleSrc.stop(now + 0.055);

    for (let k = 0; k < 2; k++) {
      const delay = 0.068 + k * 0.042 + Math.random() * 0.02;
      const tickOsc = audioCtx.createOscillator();
      const tickGain = audioCtx.createGain();
      tickOsc.type = "sine";
      const baseF = (1850 + Math.random() * 750) * pitchVar;
      tickOsc.frequency.setValueAtTime(baseF, now + delay);
      tickOsc.frequency.exponentialRampToValueAtTime(baseF * 1.55, now + delay + 0.032);
      tickGain.gain.setValueAtTime(0.001, now + delay);
      tickGain.gain.linearRampToValueAtTime(0.12 / (k + 1), now + delay + 0.003);
      tickGain.gain.exponentialRampToValueAtTime(0.0008, now + delay + 0.042);
      tickOsc.connect(tickGain);
      tickGain.connect(masterOut);
      tickOsc.start(now + delay);
      tickOsc.stop(now + delay + 0.048);
    }
  }

  function unlockAudioFromGesture() {
    ensureAudioSync();
  }
  window.addEventListener("pointerdown", unlockAudioFromGesture, { capture: true, once: false });
  window.addEventListener("touchstart", unlockAudioFromGesture, { capture: true, once: false, passive: true });
  // Eager init (may stay suspended until gesture on some browsers)
  ensureAudioSync();

  // ---- Simulation ----
  const state = {
    time: 0,
    nextAutoSqueeze: 0.2,
    squeezePulse: 0,
    pendantProgress: 0,
    dropsQueued: 0,
    drops: [],
    splashes: [],
    crownWaves: [],
    wetSpots: [],
    borderFlash: 0,
  };

  function getVCard() {
    return document.querySelector(`.element-card[data-atomic-number="${V_ATOMIC}"]`);
  }

  /**
   * Tip sits above V; scale ≈ 2× the previous slot-sized dropper.
   * Impact plane = top edge of the real V cell.
   */
  function getLayout() {
    const stageRect = stage.getBoundingClientRect();
    const vCard = getVCard();

    let targetX = width * 0.28;
    let targetY = height * 0.38;
    let targetW = 48;
    let targetH = 48;

    if (vCard) {
      const vr = vCard.getBoundingClientRect();
      targetX = vr.left - stageRect.left;
      targetY = vr.top - stageRect.top;
      targetW = vr.width;
      targetH = vr.height;
    }

    const cell = Math.max(36, Math.min(targetW, targetH));
    // ~2× the previous compact slot scale (~0.26 → ~0.52), capped so tip stays above V
    const s = Math.min(0.56, cell / 78);

    const tipX = targetX + targetW * 0.5;
    // Clear gap ≈ 1.35 cell heights + 10px between tip and V top
    const tipY = targetY - Math.max(110 * s, targetH * 1.35) - 10;

    return {
      s,
      tipX,
      tipY,
      elemX: targetX,
      elemY: targetY,
      elemW: targetW,
      elemH: targetH,
      vCard,
    };
  }

  function flashVCard(vCard) {
    if (!vCard) return;
    vCard.classList.add("is-drop-hit");
    window.setTimeout(() => vCard.classList.remove("is-drop-hit"), 280);
  }

  function triggerSqueeze(count) {
    if (state.dropsQueued > 0 || state.pendantProgress > 0.05) return;
    state.dropsQueued = count || (Math.random() < 0.45 ? 2 : 1);
    state.squeezePulse = 1.0;
    state.pendantProgress = 0.01;
    playSqueezeSound();
  }

  function spawnFallingDrop(x, y, s) {
    state.drops.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 3 * s,
      vy: 24 * s,
      r: (4.8 + Math.random() * 0.8) * s,
    });
  }

  function spawnImpactSplash(hitX, hitY, s, vCard) {
    state.borderFlash = 1.0;
    playWaterImpactSound();
    flashVCard(vCard);

    state.crownWaves.push({
      x: hitX,
      y: hitY,
      r: 3 * s,
      maxR: 34 * s,
      life: 0,
      maxLife: 0.34,
    });

    state.wetSpots.push({
      x: hitX,
      y: hitY,
      rx: 18 * s,
      alpha: 0.72,
    });
    if (state.wetSpots.length > 5) state.wetSpots.shift();

    const count = 24;
    for (let i = 0; i < count; i++) {
      const isSideSpray = i < 12;
      const angle = isSideSpray
        ? Math.random() < 0.5
          ? -Math.PI * (0.04 + Math.random() * 0.22)
          : -Math.PI * (0.74 + Math.random() * 0.22)
        : -Math.PI * (0.24 + Math.random() * 0.52);

      const speed = isSideSpray
        ? (140 + Math.random() * 190) * s
        : (110 + Math.random() * 175) * s;

      state.splashes.push({
        x: hitX + (Math.random() - 0.5) * 5 * s,
        y: hitY - 1 * s,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: (1.3 + Math.random() * 2.3) * s,
        alpha: 0.92,
        bounced: false,
      });
    }
  }

  function drawWetSpotsOnV(L) {
    const { elemX, elemY, elemW, s } = L;
    state.wetSpots.forEach((w) => {
      const wg = ctx.createRadialGradient(w.x, elemY + 1 * s, 1, w.x, elemY + 1 * s, w.rx);
      wg.addColorStop(0, `rgba(226, 232, 240, ${w.alpha * 0.55})`);
      wg.addColorStop(1, "rgba(226, 232, 240, 0)");
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.ellipse(w.x, elemY + 1.5 * s, Math.min(w.rx, elemW * 0.45), 3 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    if (state.borderFlash > 0.02) {
      ctx.save();
      ctx.strokeStyle = `rgba(241, 245, 249, ${0.35 + state.borderFlash * 0.55})`;
      ctx.lineWidth = Math.max(1.2, 2.2 * s);
      ctx.beginPath();
      ctx.roundRect(elemX, elemY, elemW, L.elemH, 8);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawGlassDropper(L) {
    const { tipX, tipY, s } = L;

    const angle = -0.14;
    const squeezeAmt = Math.sin(state.squeezePulse * Math.PI);
    const recoilY = squeezeAmt * 2.5 * s;

    ctx.save();
    ctx.translate(tipX, tipY + recoilY);
    ctx.rotate(angle);

    const tipHalfW = 1.8 * s;
    const barrelHalfW = 7.2 * s;
    const taperH = 42 * s;
    const barrelTopY = -148 * s;
    const collarY = -152 * s;
    const bulbTopY = -202 * s;
    const bulbPinch = squeezeAmt * 3.4 * s;

    function tracePipetteOuter() {
      ctx.beginPath();
      ctx.moveTo(-tipHalfW, 0);
      ctx.lineTo(-tipHalfW, -6 * s);
      ctx.quadraticCurveTo(-tipHalfW * 1.4, -22 * s, -barrelHalfW, -taperH);
      ctx.lineTo(-barrelHalfW, barrelTopY);
      ctx.lineTo(barrelHalfW, barrelTopY);
      ctx.lineTo(barrelHalfW, -taperH);
      ctx.quadraticCurveTo(tipHalfW * 1.4, -22 * s, tipHalfW, -6 * s);
      ctx.lineTo(tipHalfW, 0);
      ctx.closePath();
    }

    tracePipetteOuter();
    const glassGrad = ctx.createLinearGradient(-barrelHalfW, 0, barrelHalfW, 0);
    glassGrad.addColorStop(0, "rgba(255, 255, 255, 0.20)");
    glassGrad.addColorStop(0.28, "rgba(255, 255, 255, 0.05)");
    glassGrad.addColorStop(0.78, "rgba(226, 232, 240, 0.06)");
    glassGrad.addColorStop(1, "rgba(255, 255, 255, 0.18)");
    ctx.fillStyle = glassGrad;
    ctx.fill();

    ctx.save();
    tracePipetteOuter();
    ctx.clip();

    const waterLevelY = -98 * s;
    const waterGrad = ctx.createLinearGradient(-barrelHalfW, waterLevelY, barrelHalfW, 0);
    waterGrad.addColorStop(0, "rgba(226, 238, 252, 0.34)");
    waterGrad.addColorStop(0.45, "rgba(255, 255, 255, 0.16)");
    waterGrad.addColorStop(1, "rgba(203, 224, 245, 0.30)");
    ctx.fillStyle = waterGrad;
    ctx.fillRect(-barrelHalfW - 2, waterLevelY, barrelHalfW * 2 + 4, 110 * s);

    ctx.beginPath();
    ctx.moveTo(-barrelHalfW, waterLevelY - 1.5 * s);
    ctx.quadraticCurveTo(0, waterLevelY + 2.5 * s, barrelHalfW, waterLevelY - 1.5 * s);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
    ctx.lineWidth = 1.4 * s;
    ctx.stroke();
    ctx.restore();

    tracePipetteOuter();
    ctx.strokeStyle = "rgba(241, 245, 249, 0.55)";
    ctx.lineWidth = 1.2 * s;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-barrelHalfW + 2.2 * s, barrelTopY + 6 * s);
    ctx.lineTo(-barrelHalfW + 2.2 * s, -taperH - 2 * s);
    ctx.quadraticCurveTo(-tipHalfW * 1.1, -22 * s, -tipHalfW * 0.6, -8 * s);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
    ctx.lineWidth = 1.4 * s;
    ctx.lineCap = "round";
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(-barrelHalfW - 2.5 * s, collarY, (barrelHalfW + 2.5 * s) * 2, 6 * s, 2.5 * s);
    ctx.fillStyle = "rgba(226, 232, 240, 0.32)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
    ctx.lineWidth = 1 * s;
    ctx.stroke();

    const bulbW = 13.5 * s;
    ctx.beginPath();
    ctx.moveTo(-barrelHalfW - 1.5 * s, collarY);
    ctx.bezierCurveTo(
      -bulbW + bulbPinch,
      collarY - 16 * s,
      -bulbW + bulbPinch * 0.8,
      bulbTopY + 12 * s,
      0,
      bulbTopY
    );
    ctx.bezierCurveTo(
      bulbW - bulbPinch * 0.8,
      bulbTopY + 12 * s,
      bulbW - bulbPinch,
      collarY - 16 * s,
      barrelHalfW + 1.5 * s,
      collarY
    );
    ctx.closePath();

    const bulbGrad = ctx.createLinearGradient(-bulbW, 0, bulbW, 0);
    bulbGrad.addColorStop(0, "#334155");
    bulbGrad.addColorStop(0.32, "#64748b");
    bulbGrad.addColorStop(0.68, "#334155");
    bulbGrad.addColorStop(1, "#1e293b");
    ctx.fillStyle = bulbGrad;
    ctx.fill();

    ctx.strokeStyle = "rgba(148, 163, 184, 0.45)";
    ctx.lineWidth = 1.1 * s;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-bulbW * 0.48 + bulbPinch * 0.45, collarY - 10 * s);
    ctx.quadraticCurveTo(-bulbW * 0.52 + bulbPinch * 0.5, bulbTopY + 20 * s, -2 * s, bulbTopY + 6 * s);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
    ctx.lineWidth = 2.2 * s;
    ctx.lineCap = "round";
    ctx.stroke();

    ctx.restore();

    return {
      tipWorldX: tipX,
      tipWorldY: tipY + recoilY,
    };
  }

  function drawClearWaterDrop(x, y, r, stretchY, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;

    const topY = -r * (1.35 + stretchY);
    const botY = r * 0.95;
    ctx.beginPath();
    ctx.moveTo(0, topY);
    ctx.bezierCurveTo(r * 0.55, -r * 0.4, r * 1.04, r * 0.16, 0, botY);
    ctx.bezierCurveTo(-r * 1.04, r * 0.16, -r * 0.55, -r * 0.4, 0, topY);
    ctx.closePath();

    const grad = ctx.createRadialGradient(-r * 0.22, r * 0.12, r * 0.12, 0, 0, r * 1.25);
    grad.addColorStop(0, "rgba(255, 255, 255, 0.20)");
    grad.addColorStop(0.55, "rgba(219, 234, 254, 0.28)");
    grad.addColorStop(0.88, "rgba(226, 240, 255, 0.65)");
    grad.addColorStop(1, "rgba(255, 255, 255, 0.85)");
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = "rgba(241, 245, 249, 0.78)";
    ctx.lineWidth = Math.max(0.8, r * 0.16);
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(-r * 0.28, r * 0.14, r * 0.22, r * 0.36, -0.35, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, r * 0.2, r * 0.55, 0.35, Math.PI - 0.35);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
    ctx.lineWidth = Math.max(0.7, r * 0.14);
    ctx.lineCap = "round";
    ctx.stroke();

    ctx.restore();
  }

  function drawPendantDrop(tipX, tipY, progress, s) {
    if (progress <= 0) return;
    const r = (1.6 + progress * 3.4) * s;
    const hangDist = progress * 8.5 * s;
    const neckW = Math.max(0.6, (1 - progress * 0.75) * 1.8 * s);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(tipX - neckW, tipY - 1 * s);
    ctx.quadraticCurveTo(tipX, tipY + hangDist * 0.5, tipX - r * 0.65, tipY + hangDist);
    ctx.lineTo(tipX + r * 0.65, tipY + hangDist);
    ctx.quadraticCurveTo(tipX, tipY + hangDist * 0.5, tipX + neckW, tipY - 1 * s);
    ctx.closePath();
    ctx.fillStyle = "rgba(226, 240, 255, 0.58)";
    ctx.fill();

    drawClearWaterDrop(tipX, tipY + hangDist, r, progress * 0.38, 0.98);
    ctx.restore();
  }

  function animate(ts) {
    if (!running) return;
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.04, (ts - lastTs) / 1000);
    lastTs = ts;
    state.time += dt;

    const L = getLayout();
    const { s, elemX, elemY, elemW, vCard } = L;

    state.nextAutoSqueeze -= dt;
    if (state.nextAutoSqueeze <= 0) {
      triggerSqueeze();
      state.nextAutoSqueeze = 2.6;
    }

    state.borderFlash = Math.max(0, state.borderFlash - dt * 4.2);
    state.squeezePulse = Math.max(0, state.squeezePulse - dt * 1.9);
    state.wetSpots.forEach((w) => {
      w.alpha = Math.max(0, w.alpha - dt * 0.22);
    });

    ctx.clearRect(0, 0, width, height);

    drawWetSpotsOnV(L);
    const { tipWorldX, tipWorldY } = drawGlassDropper(L);

    if (state.dropsQueued > 0) {
      state.pendantProgress += dt * 2.7;
      if (state.pendantProgress >= 1) {
        spawnFallingDrop(tipWorldX, tipWorldY + 8.5 * s, s);
        state.dropsQueued -= 1;
        state.pendantProgress = state.dropsQueued > 0 ? 0.08 : 0;
        if (state.dropsQueued > 0) {
          state.squeezePulse = 0.65;
        }
      } else {
        drawPendantDrop(tipWorldX, tipWorldY, state.pendantProgress, s);
      }
    }

    const gravity = 980 * s;
    for (let i = state.drops.length - 1; i >= 0; i--) {
      const d = state.drops[i];
      d.vy += gravity * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;

      const stretch = Math.min(0.75, d.vy / (600 * s));
      drawClearWaterDrop(d.x, d.y, d.r, stretch, 0.98);

      // Hit the real V cell top edge
      if (d.y + d.r * 0.8 >= elemY && d.x >= elemX && d.x <= elemX + elemW) {
        spawnImpactSplash(d.x, elemY, s, vCard);
        state.drops.splice(i, 1);
      } else if (d.y > height + 40) {
        state.drops.splice(i, 1);
      }
    }

    for (let i = state.crownWaves.length - 1; i >= 0; i--) {
      const cw = state.crownWaves[i];
      cw.life += dt;
      const p = cw.life / cw.maxLife;
      if (p >= 1) {
        state.crownWaves.splice(i, 1);
        continue;
      }
      const curR = cw.r + (cw.maxR - cw.r) * (1 - Math.pow(1 - p, 2));
      const alpha = (1 - p) * 0.82;

      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cw.x, cw.y, curR, curR * 0.22, 0, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(241, 245, 249, ${alpha})`;
      ctx.lineWidth = Math.max(0.8, 2.0 * (1 - p) * s);
      ctx.stroke();
      ctx.restore();
    }

    for (let i = state.splashes.length - 1; i >= 0; i--) {
      const sp = state.splashes[i];
      sp.vy += gravity * 0.95 * dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;

      if (!sp.bounced && sp.vy > 0 && sp.y >= elemY && sp.x >= elemX && sp.x <= elemX + elemW) {
        sp.y = elemY - 0.5;
        sp.vy = -sp.vy * 0.28;
        sp.vx *= 0.72;
        sp.bounced = true;
      }

      sp.alpha -= dt * 1.15;
      if (sp.alpha <= 0.02 || sp.y > height + 30) {
        state.splashes.splice(i, 1);
        continue;
      }

      const speed = Math.hypot(sp.vx, sp.vy);
      const angle = Math.atan2(sp.vy, sp.vx);
      const elong = Math.min(2.6, 1 + speed / (240 * s));

      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.rotate(angle);
      ctx.globalAlpha = sp.alpha;
      ctx.beginPath();
      ctx.ellipse(0, 0, sp.r * elong, sp.r * 0.85, 0, 0, Math.PI * 2);
      ctx.fillStyle = sp.r > 2.2 * s ? "rgba(226, 240, 255, 0.85)" : "rgba(255, 255, 255, 0.9)";
      ctx.fill();
      ctx.restore();
    }

    rafId = requestAnimationFrame(animate);
  }

  let lastHitTap = 0;
  function handleHitTap(e) {
    e.preventDefault();
    const now = performance.now();
    if (now - lastHitTap < 220) return;
    lastHitTap = now;
    ensureAudioSync();
    triggerSqueeze();
    state.nextAutoSqueeze = 2.6;
  }

  hitBtn.addEventListener("pointerdown", handleHitTap);
  hitBtn.addEventListener("touchstart", handleHitTap, { passive: false });

  const ro = new ResizeObserver(() => resize());
  ro.observe(stage);

  resize();
  triggerSqueeze(1);
  rafId = requestAnimationFrame(animate);

  return {
    destroy() {
      running = false;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      hitBtn.removeEventListener("pointerdown", handleHitTap);
      hitBtn.removeEventListener("touchstart", handleHitTap);
      window.removeEventListener("pointerdown", unlockAudioFromGesture, { capture: true });
      window.removeEventListener("touchstart", unlockAudioFromGesture, { capture: true });
      canvas.remove();
      getVCard()?.classList.remove("is-drop-hit");
      if (audioCtx) {
        audioCtx.close().catch(() => {});
        audioCtx = null;
      }
      root.replaceChildren();
    },
  };
}
