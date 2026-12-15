/**
 * Alcohol lamp with blue flame.
 * Ported from code_artifact (3).html — zoom dock omitted; scales to slot.
 */

/**
 * @param {HTMLElement} root
 * @returns {{ destroy: () => void }}
 */
export function mountAlcoholLamp(root) {
  root.classList.add("lab-preview__lamp");
  root.innerHTML = `<canvas class="lab-preview__lamp-canvas" aria-label="酒精灯蓝色火焰动画"></canvas>`;

  const canvas = root.querySelector("canvas");
  const ctx = canvas.getContext("2d");

  let width = 0;
  let height = 0;
  let dpr = 1;
  let running = true;
  let rafId = 0;

  const flameCanvas = document.createElement("canvas");
  const flameCtx = flameCanvas.getContext("2d");
  let FW = 180;
  let FH = 260;
  let flameImg = null;
  let flamePixels = null;

  function allocateFlameBuffer(targetW, targetH) {
    const w = Math.max(100, Math.min(260, Math.round(targetW)));
    const h = Math.max(140, Math.min(360, Math.round(targetH)));
    if (flameImg && w === FW && h === FH) return;
    FW = w;
    FH = h;
    flameCanvas.width = FW;
    flameCanvas.height = FH;
    flameImg = flameCtx.createImageData(FW, FH);
    flamePixels = flameImg.data;
  }

  function getBaseScale() {
    // Compact for f-block right gutter; another −1/3 vs prior
    return Math.min(width / 110, height / 240, 0.48) * (2 / 3);
  }

  function updateFlameResolution() {
    const s = getBaseScale();
    allocateFlameBuffer(106 * s * dpr * 1.15, 156 * s * dpr * 1.15);
  }

  function resize() {
    const rect = root.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(1, Math.floor(rect.width));
    height = Math.max(1, Math.floor(rect.height));
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    updateFlameResolution();
  }

  const PERM_SIZE = 256;
  const perm = new Uint8Array(PERM_SIZE * 2);
  const randTable = new Float32Array(PERM_SIZE);
  for (let i = 0; i < PERM_SIZE; i++) {
    perm[i] = i;
    randTable[i] = Math.random();
  }
  for (let i = PERM_SIZE - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = perm[i];
    perm[i] = perm[j];
    perm[j] = tmp;
  }
  for (let i = 0; i < PERM_SIZE; i++) perm[i + PERM_SIZE] = perm[i];

  function fade(t) {
    return t * t * t * (t * (t * 6 - 15) + 10);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function noise2D(x, y) {
    const xi = Math.floor(x) & 255;
    const yi = Math.floor(y) & 255;
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);
    const u = fade(xf);
    const v = fade(yf);
    const aa = randTable[perm[perm[xi] + yi]];
    const ab = randTable[perm[perm[xi] + yi + 1]];
    const ba = randTable[perm[perm[xi + 1] + yi]];
    const bb = randTable[perm[perm[xi + 1] + yi + 1]];
    return lerp(lerp(aa, ba, u), lerp(ab, bb, u), v);
  }

  function fbm(x, y) {
    let val = 0;
    let amp = 0.55;
    let freq = 1;
    for (let i = 0; i < 4; i++) {
      val += amp * noise2D(x * freq, y * freq);
      freq *= 2.08;
      amp *= 0.48;
    }
    return val;
  }

  const LUT_SIZE = 256;
  const blueLUT = new Uint8ClampedArray(LUT_SIZE * 4);
  for (let i = 0; i < LUT_SIZE; i++) {
    const t = i / (LUT_SIZE - 1);
    let r = 0;
    let g = 0;
    let b = 0;
    let a = 0;
    if (t < 0.07) {
      const k = t / 0.07;
      r = 18;
      g = 48;
      b = 185;
      a = 245 * k * k;
    } else if (t < 0.34) {
      const k = (t - 0.07) / 0.27;
      r = lerp(22, 37, k);
      g = lerp(58, 122, k);
      b = lerp(195, 245, k);
      a = lerp(245, 255, k);
    } else if (t < 0.68) {
      const k = (t - 0.34) / 0.34;
      r = lerp(37, 118, k);
      g = lerp(122, 206, k);
      b = lerp(245, 255, k);
      a = 255;
    } else {
      const k = (t - 0.68) / 0.32;
      r = lerp(118, 214, k);
      g = lerp(206, 242, k);
      b = 255;
      a = 255;
    }
    const idx = i * 4;
    blueLUT[idx] = r;
    blueLUT[idx + 1] = g;
    blueLUT[idx + 2] = b;
    blueLUT[idx + 3] = a;
  }

  function renderAlcoholFlame(t) {
    const cx = FW * 0.5;
    const bottomY = FH * 0.9;
    const topY = FH * 0.08;
    const spanY = bottomY - topY;
    const maxHalfW = FW * 0.23;

    const airSway =
      Math.sin(t * 2.1) * (FW * 0.052) + Math.sin(t * 4.7 + 0.9) * (FW * 0.024);

    for (let y = 0; y < FH; y++) {
      const s = (bottomY - y) / spanY;

      for (let x = 0; x < FW; x++) {
        const idx = (y * FW + x) * 4;

        if (s <= 0.01 || s >= 0.99) {
          flamePixels[idx + 3] = 0;
          continue;
        }

        const profileW = maxHalfW * Math.sin(Math.pow(s, 0.55) * Math.PI) * Math.pow(1 - s, 0.16);
        if (profileW < 0.7) {
          flamePixels[idx + 3] = 0;
          continue;
        }

        const waveBend =
          airSway * Math.pow(s, 1.45) + Math.sin(s * 8.2 - t * 5.8) * (FW * 0.025) * s;

        const dx = x - (cx + waveBend);

        const u = (x / FW) * 7.8;
        const v = (y / FH) * 7.8 + t * 3.8;
        const turb = fbm(u + Math.sin(t * 0.95) * 0.4, v) - 0.5;

        const turbStrength = 0.22 + Math.pow(s, 0.85) * 1.05;
        const dist = Math.abs(dx) / profileW + turb * turbStrength * 0.62;

        const verticalHeat = Math.sin(Math.pow(s, 0.46) * Math.PI * 0.93) * 1.15;
        let temp = (1 - dist * dist) * verticalHeat;

        const absDxNorm = Math.abs(dx) / maxHalfW;
        if (s > 0.02 && s < 0.26 && absDxNorm < 0.34) {
          const pocket = (1 - absDxNorm / 0.34) * (1 - Math.abs(s - 0.12) / 0.14);
          temp -= pocket * 0.68;
        }

        temp += turb * 0.2 * Math.pow(s, 0.85);

        if (temp <= 0.035) {
          flamePixels[idx + 3] = 0;
          continue;
        }

        const lutIdx = Math.min(LUT_SIZE - 1, Math.max(0, Math.floor(temp * (LUT_SIZE - 1)))) * 4;
        flamePixels[idx] = blueLUT[lutIdx];
        flamePixels[idx + 1] = blueLUT[lutIdx + 1];
        flamePixels[idx + 2] = blueLUT[lutIdx + 2];
        flamePixels[idx + 3] = blueLUT[lutIdx + 3];
      }
    }

    flameCtx.putImageData(flameImg, 0, 0);
  }

  function drawAlcoholLamp(cx, wickTipY, s, flicker) {
    ctx.save();
    ctx.translate(cx, wickTipY);
    ctx.scale(s, s);

    const amb = ctx.createRadialGradient(0, -48, 6, 0, -44, 114);
    amb.addColorStop(0, `rgba(56, 189, 248, ${0.2 * flicker})`);
    amb.addColorStop(0.45, `rgba(37, 99, 235, ${0.09 * flicker})`);
    amb.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = amb;
    ctx.beginPath();
    ctx.arc(0, -44, 114, 0, Math.PI * 2);
    ctx.fill();

    const floorGrad = ctx.createRadialGradient(0, 198, 4, 0, 198, 64);
    floorGrad.addColorStop(0, `rgba(59, 130, 246, ${0.18 * flicker})`);
    floorGrad.addColorStop(0.6, "rgba(148, 163, 184, 0.06)");
    floorGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = floorGrad;
    ctx.beginPath();
    ctx.ellipse(0, 198, 64, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    function traceGlassOuter() {
      ctx.beginPath();
      ctx.moveTo(-19, 38);
      ctx.lineTo(-19, 54);
      ctx.bezierCurveTo(-24, 62, -40, 74, -46, 102);
      ctx.lineTo(-55, 166);
      ctx.quadraticCurveTo(-57, 190, -42, 194);
      ctx.lineTo(42, 194);
      ctx.quadraticCurveTo(57, 190, 55, 166);
      ctx.lineTo(46, 102);
      ctx.bezierCurveTo(40, 74, 24, 62, 19, 54);
      ctx.lineTo(19, 38);
      ctx.closePath();
    }

    function traceGlassInner() {
      ctx.beginPath();
      ctx.moveTo(-15.5, 42);
      ctx.lineTo(-15.5, 56);
      ctx.bezierCurveTo(-20, 64, -36, 76, -41.5, 103);
      ctx.lineTo(-50, 165);
      ctx.quadraticCurveTo(-51.5, 184, -38, 187.5);
      ctx.lineTo(38, 187.5);
      ctx.quadraticCurveTo(51.5, 184, 50, 165);
      ctx.lineTo(41.5, 103);
      ctx.bezierCurveTo(36, 76, 20, 64, 15.5, 56);
      ctx.lineTo(15.5, 42);
      ctx.closePath();
    }

    traceGlassOuter();
    const shellGrad = ctx.createLinearGradient(-56, 0, 56, 0);
    shellGrad.addColorStop(0, "rgba(255, 255, 255, 0.22)");
    shellGrad.addColorStop(0.16, "rgba(186, 230, 253, 0.09)");
    shellGrad.addColorStop(0.5, "rgba(255, 255, 255, 0.02)");
    shellGrad.addColorStop(0.84, "rgba(147, 197, 253, 0.09)");
    shellGrad.addColorStop(1, "rgba(255, 255, 255, 0.20)");
    ctx.fillStyle = shellGrad;
    ctx.fill();

    ctx.save();
    traceGlassInner();
    ctx.clip();

    ctx.beginPath();
    ctx.moveTo(0, 38);
    ctx.lineTo(0, 136);
    ctx.bezierCurveTo(0, 162, -4, 175, -18, 181);
    ctx.bezierCurveTo(-26, 184, -34, 183, -38, 179);
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 6.2;
    ctx.lineCap = "round";
    ctx.stroke();

    ctx.strokeStyle = "rgba(71, 85, 105, 0.35)";
    ctx.lineWidth = 5.4;
    ctx.setLineDash([2.2, 3.2]);
    ctx.stroke();
    ctx.setLineDash([]);

    const ethGrad = ctx.createLinearGradient(0, 114, 0, 190);
    ethGrad.addColorStop(0, "rgba(186, 230, 253, 0.22)");
    ethGrad.addColorStop(0.5, "rgba(148, 163, 184, 0.14)");
    ethGrad.addColorStop(1, "rgba(100, 116, 139, 0.24)");
    ctx.fillStyle = ethGrad;
    ctx.fillRect(-62, 114, 124, 82);

    ctx.beginPath();
    ctx.ellipse(0, 114, 45, 5.2, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(224, 242, 254, 0.15)";
    ctx.fill();
    ctx.strokeStyle = "rgba(224, 242, 254, 0.62)";
    ctx.lineWidth = 1.1;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(0, 114, 15, 2.2, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(96, 165, 250, ${0.34 * flicker})`;
    ctx.fill();

    ctx.restore();

    ctx.beginPath();
    ctx.moveTo(-42, 187.5);
    ctx.lineTo(42, 187.5);
    ctx.quadraticCurveTo(50, 186, 53, 178);
    ctx.lineTo(54.5, 181);
    ctx.quadraticCurveTo(52, 192, 41, 194);
    ctx.lineTo(-41, 194);
    ctx.quadraticCurveTo(-52, 192, -54.5, 181);
    ctx.lineTo(-53, 178);
    ctx.quadraticCurveTo(-50, 186, -42, 187.5);
    ctx.closePath();
    ctx.fillStyle = "rgba(224, 242, 254, 0.25)";
    ctx.fill();

    traceGlassOuter();
    ctx.strokeStyle = "rgba(226, 232, 240, 0.56)";
    ctx.lineWidth = 1.4;
    ctx.stroke();

    traceGlassInner();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
    ctx.lineWidth = 1.0;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-25, 68);
    ctx.bezierCurveTo(-34, 78, -39, 92, -41.5, 106);
    ctx.lineTo(-48.5, 166);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.62)";
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(26, 70);
    ctx.bezierCurveTo(35, 80, 39, 94, 41.5, 108);
    ctx.lineTo(48, 165);
    ctx.strokeStyle = `rgba(147, 197, 253, ${0.34 * flicker})`;
    ctx.lineWidth = 1.5;
    ctx.lineCap = "round";
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(0, 38, 21, 4.4, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(226, 232, 240, 0.16)";
    ctx.fill();
    ctx.strokeStyle = "rgba(241, 245, 249, 0.55)";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    const cerGrad = ctx.createLinearGradient(-23, 0, 23, 0);
    cerGrad.addColorStop(0, "#94a3b8");
    cerGrad.addColorStop(0.28, "#f8fafc");
    cerGrad.addColorStop(0.65, "#e2e8f0");
    cerGrad.addColorStop(1, "#64748b");

    ctx.beginPath();
    ctx.moveTo(-23, 34);
    ctx.bezierCurveTo(-23, 29, 23, 29, 23, 34);
    ctx.lineTo(23, 39.5);
    ctx.bezierCurveTo(23, 44, -23, 44, -23, 39.5);
    ctx.closePath();
    ctx.fillStyle = cerGrad;
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
    ctx.lineWidth = 0.85;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(0, 34, 23, 4.2, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#f1f5f9";
    ctx.fill();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.65)";
    ctx.lineWidth = 0.8;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(0, 34, 16, 2.8, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(96, 165, 250, ${0.42 * flicker})`;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-7.2, 13);
    ctx.lineTo(-7.2, 34);
    ctx.ellipse(0, 34, 7.2, 2.2, 0, Math.PI, 0, true);
    ctx.lineTo(7.2, 13);
    ctx.closePath();
    ctx.fillStyle = cerGrad;
    ctx.fill();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.5)";
    ctx.lineWidth = 0.8;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(0, 13, 7.2, 2.0, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#e2e8f0";
    ctx.fill();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.7)";
    ctx.lineWidth = 0.8;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-3.4, 13);
    ctx.lineTo(-2.9, 2);
    ctx.bezierCurveTo(-2.7, -1.2, 2.7, -1.2, 2.9, 2);
    ctx.lineTo(3.4, 13);
    ctx.closePath();
    ctx.fillStyle = "#d6d3d1";
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-2.7, 5.5);
    ctx.lineTo(-2.5, 1.5);
    ctx.bezierCurveTo(-2.2, -1.3, 2.2, -1.3, 2.5, 1.5);
    ctx.lineTo(2.7, 5.5);
    ctx.closePath();
    ctx.fillStyle = "#1e293b";
    ctx.fill();

    ctx.restore();
  }

  function animate(ts) {
    if (!running) return;
    const t = ts / 1000;
    renderAlcoholFlame(t);

    ctx.clearRect(0, 0, width, height);

    const s = getBaseScale();
    // Bias right inside the slot (no CSS translate — avoids H-scroll)
    const cx = width * 0.62;
    const wickTipY = height * 0.3;

    const flicker = 0.88 + Math.sin(t * 7.2) * 0.08 + Math.sin(t * 3.7) * 0.04;

    drawAlcoholLamp(cx, wickTipY, s, flicker);

    const drawW = 106 * s;
    const drawH = 156 * s;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(flameCanvas, cx - drawW * 0.5, wickTipY - drawH * 0.85, drawW, drawH);
    ctx.restore();

    rafId = requestAnimationFrame(animate);
  }

  const ro = new ResizeObserver(() => resize());
  ro.observe(root);

  resize();
  rafId = requestAnimationFrame(animate);

  return {
    destroy() {
      running = false;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      root.replaceChildren();
    },
  };
}
