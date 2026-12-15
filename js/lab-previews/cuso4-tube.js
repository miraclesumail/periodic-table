/**
 * Copper sulfate (CuSO4) test-tube preview.
 * Ported from code_artifact.html — liquid sway / bubble motion preserved.
 */

let tubeSeq = 0;

/**
 * @param {HTMLElement} root
 * @returns {{ destroy: () => void }}
 */
export function mountCuso4Tube(root) {
  const uid = `cuso4-${++tubeSeq}`;
  root.classList.add("lab-preview__tube");

  root.innerHTML = `
    <div class="lab-preview__tube-wrap" data-tube-wrap>
      <svg viewBox="0 0 320 480" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="装有蓝色硫酸铜溶液的玻璃试管">
        <defs>
          <clipPath id="${uid}-inner-cavity">
            <path d="M 116 60 L 116 370 A 44 44 0 0 0 204 370 L 204 60 Z" />
          </clipPath>
          <linearGradient id="${uid}-glass-body-grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.22" />
            <stop offset="12%" stop-color="#e0f2fe" stop-opacity="0.09" />
            <stop offset="45%" stop-color="#ffffff" stop-opacity="0.02" />
            <stop offset="82%" stop-color="#bae6fd" stop-opacity="0.06" />
            <stop offset="94%" stop-color="#ffffff" stop-opacity="0.20" />
            <stop offset="100%" stop-color="#ffffff" stop-opacity="0.08" />
          </linearGradient>
          <linearGradient id="${uid}-rim-grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#bae6fd" stop-opacity="0.45" />
            <stop offset="22%" stop-color="#ffffff" stop-opacity="0.85" />
            <stop offset="50%" stop-color="#94a3b8" stop-opacity="0.35" />
            <stop offset="80%" stop-color="#ffffff" stop-opacity="0.72" />
            <stop offset="100%" stop-color="#7dd3fc" stop-opacity="0.4" />
          </linearGradient>
          <linearGradient id="${uid}-cuso4-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.88" />
            <stop offset="35%" stop-color="#0ea5e9" stop-opacity="0.92" />
            <stop offset="72%" stop-color="#0284c7" stop-opacity="0.96" />
            <stop offset="100%" stop-color="#0369a1" stop-opacity="0.98" />
          </linearGradient>
          <linearGradient id="${uid}-liquid-cylinder" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#075985" stop-opacity="0.65" />
            <stop offset="18%" stop-color="#38bdf8" stop-opacity="0.15" />
            <stop offset="48%" stop-color="#7dd3fc" stop-opacity="0.28" />
            <stop offset="84%" stop-color="#0284c7" stop-opacity="0.2" />
            <stop offset="100%" stop-color="#0c4a6e" stop-opacity="0.72" />
          </linearGradient>
          <radialGradient id="${uid}-meniscus-grad" cx="42%" cy="45%" r="60%">
            <stop offset="0%" stop-color="#bae6fd" stop-opacity="0.95" />
            <stop offset="55%" stop-color="#38bdf8" stop-opacity="0.9" />
            <stop offset="100%" stop-color="#0284c7" stop-opacity="0.95" />
          </radialGradient>
          <radialGradient id="${uid}-caustic-bottom" cx="50%" cy="40%" r="55%">
            <stop offset="0%" stop-color="#e0f2fe" stop-opacity="0.85" />
            <stop offset="40%" stop-color="#38bdf8" stop-opacity="0.45" />
            <stop offset="100%" stop-color="#0284c7" stop-opacity="0" />
          </radialGradient>
          <linearGradient id="${uid}-spec-left" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.0" />
            <stop offset="35%" stop-color="#ffffff" stop-opacity="0.52" />
            <stop offset="70%" stop-color="#ffffff" stop-opacity="0.18" />
            <stop offset="100%" stop-color="#ffffff" stop-opacity="0.0" />
          </linearGradient>
          <linearGradient id="${uid}-spec-right" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.0" />
            <stop offset="50%" stop-color="#e0f2fe" stop-opacity="0.32" />
            <stop offset="100%" stop-color="#ffffff" stop-opacity="0.0" />
          </linearGradient>
          <radialGradient id="${uid}-floor-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#0ea5e9" stop-opacity="0.42" />
            <stop offset="60%" stop-color="#0284c7" stop-opacity="0.14" />
            <stop offset="100%" stop-color="#000000" stop-opacity="0" />
          </radialGradient>
        </defs>

        <ellipse data-ambient-glow cx="160" cy="442" rx="68" ry="16" fill="url(#${uid}-floor-glow)" />

        <path d="M 110 56 L 110 370 A 50 50 0 0 0 210 370 L 210 56"
              fill="url(#${uid}-glass-body-grad)" />

        <ellipse cx="160" cy="56" rx="50" ry="11"
                 fill="rgba(255,255,255,0.04)"
                 stroke="rgba(224,242,254,0.32)"
                 stroke-width="1.5" />

        <g clip-path="url(#${uid}-inner-cavity)">
          <path data-liquid-body
                d="M 105 196 Q 160 199 215 196 L 215 430 L 105 430 Z"
                fill="url(#${uid}-cuso4-grad)" />
          <path data-liquid-depth
                d="M 105 196 Q 160 199 215 196 L 215 430 L 105 430 Z"
                fill="url(#${uid}-liquid-cylinder)" />
          <ellipse cx="160" cy="392" rx="34" ry="22" fill="url(#${uid}-caustic-bottom)" />
          <g data-bubbles fill="#e0f2fe" opacity="0.55">
            <circle cx="144" cy="340" r="1.4" />
            <circle cx="174" cy="305" r="1.1" />
            <circle cx="156" cy="260" r="1.6" />
            <circle cx="182" cy="235" r="1.0" />
            <circle cx="136" cy="285" r="1.2" />
          </g>
          <g data-meniscus-group>
            <ellipse cx="160" cy="196" rx="44" ry="8.5" fill="url(#${uid}-meniscus-grad)" />
            <path d="M 116 196 A 44 8.5 0 0 0 204 196"
                  fill="none" stroke="#e0f2fe" stroke-width="1.6" stroke-opacity="0.85" />
            <path d="M 116 196 A 44 8.5 0 0 1 204 196"
                  fill="none" stroke="#bae6fd" stroke-width="1" stroke-opacity="0.45" />
          </g>
        </g>

        <path d="M 113 58 L 113 370 A 47 47 0 0 0 207 370 L 207 58"
              fill="none" stroke="rgba(224, 242, 254, 0.24)" stroke-width="2.5" />
        <path d="M 110 56 L 110 370 A 50 50 0 0 0 210 370 L 210 56"
              fill="none" stroke="rgba(255, 255, 255, 0.42)" stroke-width="1.4" />

        <rect x="118" y="64" width="13" height="308" rx="6" fill="url(#${uid}-spec-left)" />
        <path d="M 114.5 64 L 114.5 368 A 45.5 45.5 0 0 0 132 404"
              fill="none" stroke="rgba(255, 255, 255, 0.68)" stroke-width="1.4" stroke-linecap="round" />
        <rect x="194" y="66" width="8" height="302" rx="4" fill="url(#${uid}-spec-right)" />
        <path d="M 205.5 66 L 205.5 368 A 45.5 45.5 0 0 1 187 405"
              fill="none" stroke="rgba(186, 230, 253, 0.48)" stroke-width="1.2" stroke-linecap="round" />
        <path d="M 126 396 A 42 42 0 0 0 194 396"
              fill="none" stroke="rgba(224, 242, 254, 0.55)" stroke-width="2.2" stroke-linecap="round" />

        <path d="M 103 52 C 103 44, 217 44, 217 52 C 217 61, 103 61, 103 52 Z"
              fill="none" stroke="url(#${uid}-rim-grad)" stroke-width="4.5" />
        <ellipse cx="160" cy="51" rx="54" ry="9.5"
                 fill="none" stroke="rgba(255, 255, 255, 0.55)" stroke-width="1.1" />
        <path d="M 114 48 Q 140 43 166 44"
              fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" opacity="0.85" />
      </svg>
    </div>
  `;

  const wrapper = root.querySelector("[data-tube-wrap]");
  const liquidBody = root.querySelector("[data-liquid-body]");
  const liquidDepth = root.querySelector("[data-liquid-depth]");
  const meniscusGroup = root.querySelector("[data-meniscus-group]");
  const ambientGlow = root.querySelector("[data-ambient-glow]");
  const bubbleNodes = Array.from(root.querySelectorAll("[data-bubbles] circle"));

  const bubbles = bubbleNodes.map((node, i) => ({
    node,
    baseX: Number(node.getAttribute("cx")),
    y: Number(node.getAttribute("cy")),
    speed: 0.14 + (i % 3) * 0.06,
    phase: i * 1.4,
  }));

  let startTime = null;
  let running = true;
  let rafId = 0;

  // Soften float amplitude so it stays inside the table gap
  const BASE_Y = -8; // nudge tube upward vs element row
  const FLOAT_Y = 8;
  const SWAY_X = 3.5;
  const SWAY_DEG = 2.4;

  function animate(ts) {
    if (!running) return;
    if (!startTime) startTime = ts;
    const t = (ts - startTime) / 1000;

    const oscY = Math.sin(t * 1.35) * FLOAT_Y;
    const floatY = BASE_Y + oscY;
    const swayX = Math.sin(t * 0.85) * SWAY_X;
    const swayAngle = Math.sin(t * 0.85 - 0.35) * SWAY_DEG;

    wrapper.style.transform = `translate3d(${swayX.toFixed(2)}px, ${floatY.toFixed(2)}px, 0) rotate(${swayAngle.toFixed(2)}deg)`;

    const counterTilt = -swayAngle * 0.72;
    const ripple = Math.sin(t * 2.4) * 1.2;
    const leftY = 196 - Math.tan((counterTilt * Math.PI) / 180) * 44 + ripple;
    const rightY = 196 + Math.tan((counterTilt * Math.PI) / 180) * 44 - ripple;
    const midY = (leftY + rightY) / 2 + 3.2;

    const pathD = `M 105 ${leftY.toFixed(2)} Q 160 ${midY.toFixed(2)} 215 ${rightY.toFixed(2)} L 215 430 L 105 430 Z`;
    liquidBody.setAttribute("d", pathD);
    liquidDepth.setAttribute("d", pathD);
    meniscusGroup.setAttribute("transform", `rotate(${counterTilt.toFixed(2)} 160 196)`);

    const glowScale = 1 - (oscY / FLOAT_Y) * 0.08;
    ambientGlow.setAttribute("rx", (68 * glowScale).toFixed(1));
    ambientGlow.setAttribute("opacity", (0.85 - (oscY / FLOAT_Y) * 0.15).toFixed(2));

    bubbles.forEach((b) => {
      b.y -= b.speed;
      if (b.y < 208) b.y = 388;
      const wobbleX = b.baseX + Math.sin(t * 1.8 + b.phase) * 2.5;
      b.node.setAttribute("cx", wobbleX.toFixed(2));
      b.node.setAttribute("cy", b.y.toFixed(2));
    });

    rafId = requestAnimationFrame(animate);
  }

  rafId = requestAnimationFrame(animate);

  return {
    destroy() {
      running = false;
      cancelAnimationFrame(rafId);
      root.replaceChildren();
    },
  };
}
