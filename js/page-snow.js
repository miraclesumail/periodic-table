/**
 * Page-right fixed snowfall strip — from 元素周期表漂浮图标效果预览.html (雪花).
 * CSS-driven; mirrors the left lightning strip. Does not scroll with the table.
 */

/**
 * @param {HTMLElement} root
 * @returns {{ destroy: () => void }}
 */
export function mountPageSnow(root) {
  const uid = `snow-${Math.random().toString(36).slice(2, 8)}`;
  root.classList.add("page-snow");
  root.setAttribute("aria-hidden", "true");

  const rand = (a, b) => a + Math.random() * (b - a);

  const flakes = [];
  const count = 18;
  for (let i = 0; i < count; i++) {
    const size = rand(12, 28).toFixed(1);
    const sway = (rand(10, 22) * (i % 2 ? 1 : -1)).toFixed(1);
    const dur = rand(7, 12).toFixed(2);
    const delay = rand(0, 12).toFixed(2);
    const opacity = rand(0.45, 0.95).toFixed(2);
    const left = rand(6, 88).toFixed(1);
    flakes.push(
      `<svg class="page-snow__flake" width="${size}" height="${size}" style="left:${left}%;--sw:${sway}px;--t:${dur}s;--d:-${delay}s;--o:${opacity}" aria-hidden="true"><use href="#${uid}-sf"/></svg>`
    );
  }

  root.innerHTML = `
    <svg width="0" height="0" class="page-snow__defs" aria-hidden="true">
      <defs>
        <g id="${uid}-arm">
          <path d="M0 0V-17M0-6L-4-10M0-6L4-10M0-11L-3.5-15M0-11L3.5-15"/>
        </g>
        <symbol id="${uid}-sf" viewBox="-20 -20 40 40">
          <g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <use href="#${uid}-arm"/>
            <use href="#${uid}-arm" transform="rotate(60)"/>
            <use href="#${uid}-arm" transform="rotate(120)"/>
            <use href="#${uid}-arm" transform="rotate(180)"/>
            <use href="#${uid}-arm" transform="rotate(240)"/>
            <use href="#${uid}-arm" transform="rotate(300)"/>
          </g>
        </symbol>
      </defs>
    </svg>
    <div class="page-snow__stage">
      ${flakes.join("")}
    </div>
  `;

  return {
    destroy() {
      root.replaceChildren();
      root.classList.remove("page-snow");
    },
  };
}
