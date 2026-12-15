/**
 * Page-left fixed lightning strip — from svg.html.
 * Does not participate in table layout / scroll.
 */

/**
 * @param {HTMLElement} root
 * @returns {{ destroy: () => void }}
 */
export function mountPageLightning(root) {
  const uid = `bolt-${Math.random().toString(36).slice(2, 8)}`;
  root.classList.add("page-lightning");
  root.innerHTML = `
    <div class="page-lightning__flash" data-sky-flash aria-hidden="true"></div>
    <svg class="page-lightning__svg" viewBox="0 0 120 720" preserveAspectRatio="xMidYMid slice"
         xmlns="http://www.w3.org/2000/svg" role="img" aria-label="左侧自然闪电动画">
      <defs>
        <linearGradient id="${uid}-main" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#e0f2fe" />
          <stop offset="28%" stop-color="#ffffff" />
          <stop offset="68%" stop-color="#bae6fd" />
          <stop offset="100%" stop-color="#7dd3fc" />
        </linearGradient>
        <linearGradient id="${uid}-aura" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#38bdf8" />
          <stop offset="50%" stop-color="#60a5fa" />
          <stop offset="100%" stop-color="#818cf8" />
        </linearGradient>
        <linearGradient id="${uid}-branch" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#e0f2fe" />
          <stop offset="55%" stop-color="#7dd3fc" />
          <stop offset="100%" stop-color="#60a5fa" stop-opacity="0.65" />
        </linearGradient>
        <filter id="${uid}-glow" x="-60%" y="-20%" width="220%" height="140%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="2.2" result="blur-tight" />
          <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="blur-wide" />
          <feMerge>
            <feMergeNode in="blur-wide" />
            <feMergeNode in="blur-tight" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <g data-bolt-group></g>
    </svg>
  `;

  const svg = root.querySelector(".page-lightning__svg");
  const boltGroup = root.querySelector("[data-bolt-group]");
  const skyFlash = root.querySelector("[data-sky-flash]");
  const NS = "http://www.w3.org/2000/svg";

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  // ---- Audio (on by default; unlock on gesture) ----
  let audioCtx = null;
  let masterOut = null;
  let whiteNoiseBuf = null;
  let brownNoiseBuf = null;
  const soundMuted = false;
  let htmlUnlockAudio = null;
  let running = true;
  let rafId = 0;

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
      masterGain.gain.value = 1.8;
      const comp = audioCtx.createDynamicsCompressor();
      comp.threshold.value = -12;
      comp.knee.value = 14;
      comp.ratio.value = 6;
      comp.attack.value = 0.003;
      comp.release.value = 0.15;
      masterGain.connect(comp);
      comp.connect(audioCtx.destination);
      masterOut = masterGain;

      const sr = audioCtx.sampleRate;
      const len = Math.floor(sr * 2.8);
      whiteNoiseBuf = audioCtx.createBuffer(1, len, sr);
      brownNoiseBuf = audioCtx.createBuffer(1, len, sr);
      const wData = whiteNoiseBuf.getChannelData(0);
      const bData = brownNoiseBuf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        wData[i] = w;
        lastOut = (lastOut + 0.032 * w) / 1.032;
        bData[i] = Math.max(-1, Math.min(1, lastOut * 5.2));
      }
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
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

  function playThunderSound() {
    if (soundMuted || !audioCtx || !masterOut) return;
    if (audioCtx.state === "suspended") audioCtx.resume();
    const now = audioCtx.currentTime;
    const pitchVar = 0.9 + Math.random() * 0.2;

    const crackSrc = audioCtx.createBufferSource();
    crackSrc.buffer = whiteNoiseBuf;
    const crackFilter = audioCtx.createBiquadFilter();
    crackFilter.type = "bandpass";
    crackFilter.frequency.setValueAtTime(1150 * pitchVar, now);
    crackFilter.frequency.exponentialRampToValueAtTime(240 * pitchVar, now + 0.28);
    crackFilter.Q.value = 0.85;
    const crackGain = audioCtx.createGain();
    crackGain.gain.setValueAtTime(0.001, now);
    crackGain.gain.linearRampToValueAtTime(0.68, now + 0.012);
    crackGain.gain.exponentialRampToValueAtTime(0.16, now + 0.14);
    crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    crackSrc.connect(crackFilter);
    crackFilter.connect(crackGain);
    crackGain.connect(masterOut);
    crackSrc.start(now);
    crackSrc.stop(now + 0.46);

    const boomOsc = audioCtx.createOscillator();
    const boomGain = audioCtx.createGain();
    boomOsc.type = "sawtooth";
    boomOsc.frequency.setValueAtTime(135 * pitchVar, now);
    boomOsc.frequency.exponentialRampToValueAtTime(42 * pitchVar, now + 0.35);
    const boomLP = audioCtx.createBiquadFilter();
    boomLP.type = "lowpass";
    boomLP.frequency.setValueAtTime(280, now);
    boomGain.gain.setValueAtTime(0.001, now);
    boomGain.gain.linearRampToValueAtTime(0.32, now + 0.018);
    boomGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    boomOsc.connect(boomLP);
    boomLP.connect(boomGain);
    boomGain.connect(masterOut);
    boomOsc.start(now);
    boomOsc.stop(now + 0.45);

    const rumbleSrc = audioCtx.createBufferSource();
    rumbleSrc.buffer = brownNoiseBuf;
    const rumbleLP = audioCtx.createBiquadFilter();
    rumbleLP.type = "lowpass";
    rumbleLP.frequency.setValueAtTime(480 * pitchVar, now);
    rumbleLP.frequency.exponentialRampToValueAtTime(220, now + 0.55);
    rumbleLP.frequency.exponentialRampToValueAtTime(110, now + 2.1);
    const rumbleGain = audioCtx.createGain();
    rumbleGain.gain.setValueAtTime(0.001, now);
    rumbleGain.gain.linearRampToValueAtTime(0.75, now + 0.04);
    rumbleGain.gain.linearRampToValueAtTime(0.42, now + 0.28);
    rumbleGain.gain.linearRampToValueAtTime(0.62, now + 0.48);
    rumbleGain.gain.linearRampToValueAtTime(0.28, now + 0.85);
    rumbleGain.gain.linearRampToValueAtTime(0.38, now + 1.12);
    rumbleGain.gain.exponentialRampToValueAtTime(0.001, now + 2.35);
    rumbleSrc.connect(rumbleLP);
    rumbleLP.connect(rumbleGain);
    rumbleGain.connect(masterOut);
    rumbleSrc.start(now);
    rumbleSrc.stop(now + 2.45);
  }

  function subdivideSegment(x1, y1, x2, y2, displace, depth) {
    if (depth === 0) return [{ x: x1, y: y1 }, { x: x2, y: y2 }];
    const midX = (x1 + x2) * 0.5 + rand(-displace, displace);
    const midY = (y1 + y2) * 0.5 + rand(-displace * 0.22, displace * 0.22);
    const left = subdivideSegment(x1, y1, midX, midY, displace * 0.54, depth - 1);
    const right = subdivideSegment(midX, midY, x2, y2, displace * 0.54, depth - 1);
    return left.concat(right.slice(1));
  }

  function pointsToPath(pts) {
    if (!pts.length) return "";
    let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 1; i < pts.length; i++) {
      d += ` L ${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)}`;
    }
    return d;
  }

  function createPathEl(d, stroke, width, opacity, filterAttr) {
    const p = document.createElementNS(NS, "path");
    p.setAttribute("d", d);
    p.setAttribute("fill", "none");
    p.setAttribute("stroke", stroke);
    p.setAttribute("stroke-width", width);
    p.setAttribute("stroke-linecap", "round");
    p.setAttribute("stroke-linejoin", "round");
    p.setAttribute("opacity", opacity);
    if (filterAttr) p.setAttribute("filter", filterAttr);
    return p;
  }

  function generateBolt() {
    boltGroup.innerHTML = "";

    // Tall narrow strip geometry (viewBox 120×720)
    const startX = rand(38, 82);
    const startY = rand(8, 36);
    const endX = startX + rand(-28, 28);
    const endY = rand(640, 700);

    const mainPts = subdivideSegment(startX, startY, endX, endY, 22, 6);
    const mainD = pointsToPath(mainPts);

    const mainAura = createPathEl(mainD, `url(#${uid}-aura)`, "4.2", "0.72", `url(#${uid}-glow)`);
    const mainCore = createPathEl(mainD, `url(#${uid}-main)`, "1.7", "1", "");

    const mainLen = mainCore.getTotalLength();
    [mainAura, mainCore].forEach((el) => {
      el.style.strokeDasharray = String(mainLen);
      el.style.strokeDashoffset = String(mainLen);
    });

    boltGroup.appendChild(mainAura);
    boltGroup.appendChild(mainCore);

    const branches = [];
    const branchCount = Math.floor(rand(3, 6));
    const usedIndices = new Set();

    for (let i = 0; i < branchCount; i++) {
      const idx = Math.floor(rand(mainPts.length * 0.16, mainPts.length * 0.78));
      if (usedIndices.has(idx)) continue;
      usedIndices.add(idx);

      const origin = mainPts[idx];
      const progressTrigger = idx / (mainPts.length - 1);
      const dir = Math.random() < 0.5 ? -1 : 1;
      const bLenX = dir * rand(18, 42);
      const bLenY = rand(50, 120);

      const bPts = subdivideSegment(
        origin.x,
        origin.y,
        origin.x + bLenX,
        Math.min(710, origin.y + bLenY),
        12,
        4
      );
      const bD = pointsToPath(bPts);
      const bAura = createPathEl(bD, `url(#${uid}-aura)`, "2.2", "0.52", `url(#${uid}-glow)`);
      const bCore = createPathEl(bD, `url(#${uid}-branch)`, "0.95", "0.92", "");
      const totalLen = bCore.getTotalLength();
      [bAura, bCore].forEach((el) => {
        el.style.strokeDasharray = String(totalLen);
        el.style.strokeDashoffset = String(totalLen);
      });
      boltGroup.appendChild(bAura);
      boltGroup.appendChild(bCore);
      branches.push({ aura: bAura, core: bCore, len: totalLen, trigger: progressTrigger });
    }

    return { mainAura, mainCore, mainLen, branches };
  }

  const GROW_MS = 120;
  const FLASH_MS = 240;
  const FADE_MS = 280;
  const HALF_VISIBLE_MS = (GROW_MS + FLASH_MS + FADE_MS) * 0.5;

  let activeBolt = null;
  let phase = "idle";
  let phaseStart = 0;
  let strikeStart = 0;
  let thunderTriggered = false;
  let waitMs = 150;

  function startStrike(now) {
    activeBolt = generateBolt();
    boltGroup.style.opacity = "1";
    phase = "grow";
    phaseStart = now;
    strikeStart = now;
    thunderTriggered = false;
  }

  function tick(now) {
    if (!running) return;
    if (!phaseStart) phaseStart = now;
    const elapsed = now - phaseStart;

    if (phase !== "idle" && !thunderTriggered && now - strikeStart >= HALF_VISIBLE_MS) {
      thunderTriggered = true;
      playThunderSound();
    }

    if (phase === "idle") {
      if (elapsed >= waitMs) startStrike(now);
    } else if (phase === "grow") {
      const p = Math.min(1, elapsed / GROW_MS);
      const eased = 1 - Math.pow(1 - p, 2);
      const mainOffset = activeBolt.mainLen * (1 - eased);
      activeBolt.mainAura.style.strokeDashoffset = String(mainOffset);
      activeBolt.mainCore.style.strokeDashoffset = String(mainOffset);
      activeBolt.branches.forEach((b) => {
        if (eased >= b.trigger) {
          const bp = Math.min(1, (eased - b.trigger) / Math.max(0.18, 1 - b.trigger));
          const bOffset = b.len * (1 - bp);
          if (b.aura) b.aura.style.strokeDashoffset = String(bOffset);
          b.core.style.strokeDashoffset = String(bOffset);
        }
      });
      skyFlash.style.opacity = (eased * 0.4).toFixed(3);
      if (p >= 1) {
        phase = "flash";
        phaseStart = now;
      }
    } else if (phase === "flash") {
      const p = Math.min(1, elapsed / FLASH_MS);
      let intensity;
      if (p < 0.25) intensity = 1.0;
      else if (p < 0.48) intensity = 0.42;
      else if (p < 0.72) intensity = 0.96;
      else intensity = 0.78;
      boltGroup.style.opacity = intensity.toFixed(3);
      skyFlash.style.opacity = (intensity * 0.7).toFixed(3);
      if (p >= 1) {
        phase = "fade";
        phaseStart = now;
      }
    } else if (phase === "fade") {
      const p = Math.min(1, elapsed / FADE_MS);
      const alpha = Math.pow(1 - p, 1.8);
      boltGroup.style.opacity = alpha.toFixed(3);
      skyFlash.style.opacity = (alpha * 0.4).toFixed(3);
      if (p >= 1) {
        boltGroup.innerHTML = "";
        skyFlash.style.opacity = "0";
        phase = "idle";
        phaseStart = now;
        waitMs = rand(1800, 2900);
      }
    }

    rafId = requestAnimationFrame(tick);
  }

  function unlockAudioFromGesture() {
    ensureAudioSync();
  }
  window.addEventListener("pointerdown", unlockAudioFromGesture, { capture: true });
  window.addEventListener("touchstart", unlockAudioFromGesture, { capture: true, passive: true });

  let lastTap = 0;
  function handleTap() {
    const now = performance.now();
    if (now - lastTap < 250) return;
    lastTap = now;
    ensureAudioSync();
    startStrike(now);
  }
  svg.addEventListener("pointerdown", handleTap);
  svg.addEventListener("touchstart", handleTap, { passive: true });

  ensureAudioSync();
  const now = performance.now();
  startStrike(now);
  activeBolt.mainAura.style.strokeDashoffset = "0";
  activeBolt.mainCore.style.strokeDashoffset = "0";
  activeBolt.branches.forEach((b) => {
    if (b.aura) b.aura.style.strokeDashoffset = "0";
    b.core.style.strokeDashoffset = "0";
  });
  skyFlash.style.opacity = "0.55";
  phase = "flash";
  rafId = requestAnimationFrame(tick);

  return {
    destroy() {
      running = false;
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointerdown", unlockAudioFromGesture, { capture: true });
      window.removeEventListener("touchstart", unlockAudioFromGesture, { capture: true });
      svg.removeEventListener("pointerdown", handleTap);
      svg.removeEventListener("touchstart", handleTap);
      if (audioCtx) {
        audioCtx.close().catch(() => {});
        audioCtx = null;
      }
      root.replaceChildren();
    },
  };
}
