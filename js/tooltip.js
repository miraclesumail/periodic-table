/** Hover tooltip mounted on the element card — always sits directly above it. */
export class Tooltip {
  constructor() {
    this.el = document.createElement("div");
    this.el.className = "tooltip";
    this.el.setAttribute("role", "tooltip");
    this.el.hidden = true;
    document.body.appendChild(this.el);

    /** @type {HTMLElement | null} */
    this.anchor = null;
  }

  /**
   * @param {object} element
   * @param {HTMLElement} anchorEl
   */
  show(element, anchorEl) {
    const mass = Number(element.atomicMass);
    const massText = Number.isFinite(mass) ? mass.toFixed(mass < 10 ? 3 : 2) : String(element.atomicMass);

    this.anchor = anchorEl;
    // Clear any leftover viewport coords from older positioning
    this.el.style.left = "";
    this.el.style.top = "";
    this.el.style.visibility = "";

    this.el.innerHTML = `
      <div class="tooltip__symbol" style="color:${element.color}">${element.symbol}</div>
      <div class="tooltip__name">${element.name.zh} · ${element.name.en}</div>
      <div class="tooltip__meta">
        原子序数 ${element.atomicNumber}<br />
        相对原子质量 ${massText}
      </div>
    `;

    // Align edge columns so tooltips don't overflow horizontally
    const col = Number(anchorEl.style.gridColumn || element.group);
    this.el.classList.toggle("tooltip--align-left", col === 1);
    this.el.classList.toggle("tooltip--align-right", col === 18);

    // Live inside the card so scroll/scale keep relative position locked above it
    anchorEl.appendChild(this.el);
    this.el.hidden = false;
    // next frame so enter transition runs after mount
    requestAnimationFrame(() => {
      if (this.anchor === anchorEl) this.el.classList.add("is-visible");
    });
  }

  move() {
    // Position is CSS-absolute on the card; nothing to recompute
  }

  hide() {
    this.anchor = null;
    this.el.classList.remove("is-visible");
    window.setTimeout(() => {
      if (this.el.classList.contains("is-visible")) return;
      this.el.hidden = true;
      if (this.el.parentElement !== document.body) {
        document.body.appendChild(this.el);
      }
    }, 180);
  }
}
