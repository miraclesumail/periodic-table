/**
 * Upright Erlenmeyer flask with rising bubbles (FeCl2-tint solution).
 * Ported from code_artifact (2).html.
 */

/**
 * @param {HTMLElement} root
 * @returns {{ destroy: () => void }}
 */
export function mountFlask(root) {
  root.classList.add("lab-preview__flask");
  root.innerHTML = `<canvas class="lab-preview__flask-canvas" aria-label="直立锥形瓶气泡动画"></canvas>`;

  const canvas = root.querySelector("canvas");
  const ctx = canvas.getContext("2d");

  let width = 0;
  let height = 0;
  let dpr = 1;
  let running = true;
  let rafId = 0;
  let lastTs = null;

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
  }

  function getLayout() {
    // prior ×1.5, then −1/4
    const s = Math.min(width / 175, height / 250, 1.05) * 1.5 * 0.75;
    const cx = width * 0.5;
    const baseY = height * 0.88;
    const flaskH = 112 * s;
    const topY = baseY - flaskH;
    const neckHalfW = 15.8 * s;
    const baseHalfW = 40 * s;
    const neckBottomY = topY + 32 * s;
    const liqSurfaceY = baseY - 42 * s;
    const vanishY = topY - Math.min(56, height * 0.18);

    return {
      s,
      cx,
      baseY,
      topY,
      flaskH,
      neckHalfW,
      baseHalfW,
      neckBottomY,
      liqSurfaceY,
      vanishY,
    };
  }

  function traceFlaskPath(L, inset) {
    const { cx, baseY, topY, neckHalfW, baseHalfW, neckBottomY, s } = L;
    const ins = inset || 0;
    const nw = neckHalfW - ins;
    const bw = baseHalfW - ins;
    const by = baseY - ins;
    const rCorner = Math.max(4, 9.5 * s - ins);

    ctx.beginPath();
    ctx.moveTo(cx - nw, topY + ins);
    ctx.lineTo(cx - nw, neckBottomY);
    ctx.lineTo(cx - bw + rCorner * 0.35, by - rCorner * 1.15);
    ctx.quadraticCurveTo(cx - bw - 1 * s, by, cx - bw + rCorner * 1.4, by);
    ctx.lineTo(cx + bw - rCorner * 1.4, by);
    ctx.quadraticCurveTo(cx + bw + 1 * s, by, cx + bw - rCorner * 0.35, by - rCorner * 1.15);
    ctx.lineTo(cx + nw, neckBottomY);
    ctx.lineTo(cx + nw, topY + ins);
  }

  const BUBBLE_COUNT = 18;
  const bubbles = [];
  const popRings = [];

  const TINTS = ["187, 247, 208", "220, 252, 231", "224, 242, 254", "167, 243, 208"];

  function createBubble(L, slotIndex) {
    const { cx, liqSurfaceY, baseHalfW, neckHalfW, neckBottomY, baseY, vanishY, s } = L;
    const targetLargeR = 6.2 * s;
    const roll = Math.random();
    const r = roll < 0.3 ? targetLargeR : (2.4 + Math.random() * 3.4) * s;

    const spanTotal = liqSurfaceY - vanishY;
    const startY =
      typeof slotIndex === "number"
        ? liqSurfaceY - ((slotIndex + Math.random() * 0.55) / BUBBLE_COUNT) * spanTotal
        : liqSurfaceY - Math.random() * 4 * s;

    const surfaceHalfW =
      neckHalfW + (baseHalfW - neckHalfW) * ((liqSurfaceY - neckBottomY) / (baseY - neckBottomY));
    const maxSpan = startY >= liqSurfaceY - 6 * s ? surfaceHalfW * 0.72 : neckHalfW * 0.78;
    const baseX = cx + (Math.random() - 0.5) * 2 * maxSpan;

    if (typeof slotIndex !== "number") {
      popRings.push({
        x: baseX,
        y: liqSurfaceY,
        r: r * 0.55,
        maxR: r * 1.9,
        life: 0,
        maxLife: 0.32,
      });
    }

    return {
      baseX,
      x: baseX,
      y: startY,
      baseR: r,
      targetR: targetLargeR,
      r,
      vy: (26 + Math.random() * 16) * s,
      swayAmp: (3.2 + Math.random() * 6.5) * s,
      swayFreq: 1.6 + Math.random() * 2.0,
      phase: Math.random() * Math.PI * 2,
      wobblePhase: Math.random() * Math.PI * 2,
      tint: TINTS[Math.floor(Math.random() * TINTS.length)],
      alpha: typeof slotIndex === "number" ? 0.9 : 0,
    };
  }

  function initBubbles() {
    const L = getLayout();
    bubbles.length = 0;
    for (let i = 0; i < BUBBLE_COUNT; i++) {
      bubbles.push(createBubble(L, i));
    }
  }

  function drawBubble(b, t) {
    if (b.alpha <= 0.01) return;

    const squish = 1 + Math.sin(t * 4.4 + b.wobblePhase) * 0.045;
    const rx = b.r * squish;
    const ry = b.r / squish;

    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.globalAlpha = b.alpha;

    const bodyGrad = ctx.createRadialGradient(-rx * 0.22, -ry * 0.25, b.r * 0.08, 0, 0, Math.max(rx, ry));
    bodyGrad.addColorStop(0, "rgba(255, 255, 255, 0.03)");
    bodyGrad.addColorStop(0.56, `rgba(${b.tint}, 0.08)`);
    bodyGrad.addColorStop(0.84, `rgba(${b.tint}, 0.30)`);
    bodyGrad.addColorStop(0.96, "rgba(255, 255, 255, 0.62)");
    bodyGrad.addColorStop(1, `rgba(${b.tint}, 0.0)`);

    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    ctx.strokeStyle = `rgba(${b.tint}, 0.56)`;
    ctx.lineWidth = Math.max(0.6, b.r * 0.11);
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(-rx * 0.34, -ry * 0.34, rx * 0.25, ry * 0.14, -0.65, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 255, 255, 0.90)";
    ctx.fill();

    if (b.r > 2.8) {
      ctx.beginPath();
      ctx.arc(rx * 0.36, ry * 0.36, Math.max(0.6, b.r * 0.1), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${b.tint}, 0.75)`;
      ctx.fill();
    }

    ctx.restore();
  }

  function drawFlaskBack(L) {
    const { cx, topY, neckHalfW, baseHalfW, liqSurfaceY, baseY, neckBottomY, s } = L;

    ctx.save();
    traceFlaskPath(L, 0);
    ctx.closePath();
    const glassGrad = ctx.createLinearGradient(cx - baseHalfW, 0, cx + baseHalfW, 0);
    glassGrad.addColorStop(0, "rgba(255, 255, 255, 0.15)");
    glassGrad.addColorStop(0.22, "rgba(240, 253, 244, 0.04)");
    glassGrad.addColorStop(0.55, "rgba(255, 255, 255, 0.02)");
    glassGrad.addColorStop(0.84, "rgba(220, 252, 231, 0.05)");
    glassGrad.addColorStop(1, "rgba(255, 255, 255, 0.15)");
    ctx.fillStyle = glassGrad;
    ctx.fill();

    ctx.save();
    traceFlaskPath(L, 1.8 * s);
    ctx.closePath();
    ctx.clip();

    const liqGrad = ctx.createLinearGradient(0, liqSurfaceY, 0, baseY);
    liqGrad.addColorStop(0, "rgba(134, 239, 172, 0.34)");
    liqGrad.addColorStop(0.5, "rgba(74, 222, 128, 0.42)");
    liqGrad.addColorStop(1, "rgba(34, 197, 94, 0.48)");
    ctx.fillStyle = liqGrad;
    ctx.fillRect(cx - baseHalfW - 8, liqSurfaceY, baseHalfW * 2 + 16, baseY - liqSurfaceY + 8);

    const halfWAtSurface =
      neckHalfW + (baseHalfW - neckHalfW) * ((liqSurfaceY - neckBottomY) / (baseY - neckBottomY));
    ctx.beginPath();
    ctx.ellipse(cx, liqSurfaceY, halfWAtSurface, 3.6 * s, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(187, 247, 208, 0.38)";
    ctx.fill();
    ctx.strokeStyle = "rgba(220, 252, 231, 0.72)";
    ctx.lineWidth = 1.1 * s;
    ctx.stroke();

    ctx.restore();

    ctx.beginPath();
    ctx.ellipse(cx, topY, neckHalfW + 2.4 * s, 3 * s, 0, Math.PI, Math.PI * 2);
    ctx.strokeStyle = "rgba(226, 232, 240, 0.38)";
    ctx.lineWidth = 1.2 * s;
    ctx.stroke();

    ctx.restore();
  }

  function drawFlaskFront(L) {
    const { cx, baseY, topY, neckHalfW, baseHalfW, neckBottomY, s } = L;

    ctx.save();

    traceFlaskPath(L, 0);
    ctx.strokeStyle = "rgba(226, 232, 240, 0.52)";
    ctx.lineWidth = 1.2 * s;
    ctx.stroke();

    traceFlaskPath(L, 1.8 * s);
    ctx.strokeStyle = "rgba(220, 252, 231, 0.18)";
    ctx.lineWidth = 0.9 * s;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx - neckHalfW + 2.8 * s, topY + 6 * s);
    ctx.lineTo(cx - neckHalfW + 2.8 * s, neckBottomY);
    ctx.lineTo(cx - baseHalfW + 7.2 * s, baseY - 9 * s);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.58)";
    ctx.lineWidth = 1.6 * s;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx + neckHalfW - 2.6 * s, topY + 8 * s);
    ctx.lineTo(cx + neckHalfW - 2.6 * s, neckBottomY);
    ctx.lineTo(cx + baseHalfW - 6 * s, baseY - 11 * s);
    ctx.strokeStyle = "rgba(220, 252, 231, 0.30)";
    ctx.lineWidth = 1.0 * s;
    ctx.lineCap = "round";
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(cx, topY, neckHalfW + 2.6 * s, 3 * s, 0, 0, Math.PI);
    ctx.strokeStyle = "rgba(241, 245, 249, 0.76)";
    ctx.lineWidth = 1.6 * s;
    ctx.stroke();

    ctx.restore();
  }

  function animate(ts) {
    if (!running) return;
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.04, (ts - lastTs) / 1000);
    lastTs = ts;
    const t = ts / 1000;

    const L = getLayout();

    ctx.clearRect(0, 0, width, height);

    drawFlaskBack(L);

    for (let i = 0; i < bubbles.length; i++) {
      const b = bubbles[i];
      b.y -= b.vy * dt;

      if (b.baseR < b.targetR && b.y <= L.topY) {
        const growProgress = Math.min(1, (L.topY - b.y) / 55);
        const easedGrow = 1 - Math.pow(1 - growProgress, 2);
        b.r = b.baseR + (b.targetR - b.baseR) * easedGrow;
      } else {
        b.r = b.baseR;
      }

      const sway = Math.sin(t * b.swayFreq + b.phase) * b.swayAmp;
      if (b.y > L.topY) {
        let allowedHalfW;
        if (b.y > L.neckBottomY) {
          const frac = (b.y - L.neckBottomY) / (L.baseY - L.neckBottomY);
          allowedHalfW = L.neckHalfW + (L.baseHalfW - L.neckHalfW) * frac - b.r - 3 * L.s;
        } else {
          allowedHalfW = L.neckHalfW - b.r - 2 * L.s;
        }
        const targetX = b.baseX + sway * 0.45;
        const offset = Math.max(-allowedHalfW, Math.min(allowedHalfW, targetX - L.cx));
        b.x = L.cx + offset;
      } else {
        b.x = b.baseX + sway;
      }

      const fadeInEnd = L.liqSurfaceY - 14 * L.s;
      const fadeOutStart = L.topY - 36;
      if (b.y > fadeInEnd) {
        b.alpha = Math.min(1, (L.liqSurfaceY - b.y) / (12 * L.s));
      } else if (b.y < fadeOutStart) {
        b.alpha = Math.max(0, (b.y - L.vanishY) / (fadeOutStart - L.vanishY));
      } else {
        b.alpha = Math.min(1, b.alpha + dt * 4);
      }

      if (b.y <= L.vanishY) {
        bubbles[i] = createBubble(L);
      } else {
        drawBubble(b, t);
      }
    }

    for (let i = popRings.length - 1; i >= 0; i--) {
      const pr = popRings[i];
      pr.life += dt;
      const p = pr.life / pr.maxLife;
      if (p >= 1) {
        popRings.splice(i, 1);
        continue;
      }
      const curR = pr.r + (pr.maxR - pr.r) * p;
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(pr.x, pr.y, curR, curR * 0.28, 0, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(220, 252, 231, ${(1 - p) * 0.52})`;
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.restore();
    }

    drawFlaskFront(L);

    rafId = requestAnimationFrame(animate);
  }

  const ro = new ResizeObserver(() => {
    resize();
    initBubbles();
  });
  ro.observe(root);

  resize();
  initBubbles();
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
