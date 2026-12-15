import { ElementCard } from "./element-card.js";
import { Tooltip } from "./tooltip.js";

const WAVE_STEP_MS = 37;
const WAVE_HOLD_MS = 280;
const WAVE_COOL_STEP_MS = 23;

/** Renders the 18×N periodic grid including f-block rows. */
export class PeriodicTable {
  /**
   * @param {HTMLElement} mount
   * @param {object[]} elements
   * @param {{ onSelect: (el: object) => void }} options
   */
  constructor(mount, elements, options) {
    this.mount = mount;
    this.elements = elements;
    this.options = options;
    this.tooltip = new Tooltip();
    /** @type {ElementCard[]} */
    this.cards = [];
    /** @type {number[]} */
    this.#waveTimers = [];
    this.#waveToken = 0;
    this.render();
  }

  /** @type {number[]} */
  #waveTimers = [];

  /** @type {number} */
  #waveToken = 0;

  render() {
    this.#clearWaveTimers();
    this.mount.innerHTML = "";
    this.mount.classList.add("periodic-table");
    this.mount.setAttribute("role", "grid");
    this.mount.setAttribute("aria-label", "化学元素周期表");
    this.cards = [];

    // Invisible spacer between main block (rows 1-7) and f-block (9-10)
    const spacer = document.createElement("div");
    spacer.className = "periodic-table__spacer";
    spacer.style.gridColumn = "1 / -1";
    spacer.style.gridRow = "8";
    this.mount.appendChild(spacer);

    for (const element of this.elements) {
      const card = new ElementCard(element, {
        onHover: (el) => this.tooltip.show(el, card.node),
        onMove: () => this.tooltip.move(),
        onLeave: () => this.tooltip.hide(),
        onClick: (el) => {
          this.tooltip.hide();
          this.options.onSelect?.(el);
        },
      });
      this.cards.push(card);
      this.mount.appendChild(card.node);
    }
  }

  /**
   * Stadium-wave highlight for one category: light cells in visual order, then cool.
   * @param {string} category
   */
  waveCategory(category) {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const targets = this.cards
      .filter((card) => card.element.category === category)
      .sort((a, b) => {
        const row = Number(a.node.style.gridRow) - Number(b.node.style.gridRow);
        if (row !== 0) return row;
        return Number(a.node.style.gridColumn) - Number(b.node.style.gridColumn);
      });

    this.#clearWaveTimers();
    this.cards.forEach((card) => card.node.classList.remove("is-wave", "is-wave-cool"));
    this.mount.classList.toggle("is-waving", targets.length > 0);

    if (!targets.length) return;

    const token = ++this.#waveToken;

    if (reduceMotion) {
      targets.forEach((card) => card.node.classList.add("is-wave"));
      this.#waveTimers.push(
        window.setTimeout(() => {
          if (token !== this.#waveToken) return;
          targets.forEach((card) => card.node.classList.remove("is-wave"));
          this.mount.classList.remove("is-waving");
        }, 900),
      );
      return;
    }

    targets.forEach((card, index) => {
      this.#waveTimers.push(
        window.setTimeout(() => {
          if (token !== this.#waveToken) return;
          card.node.classList.add("is-wave");
        }, index * WAVE_STEP_MS),
      );
    });

    const coolStart = targets.length * WAVE_STEP_MS + WAVE_HOLD_MS;
    targets.forEach((card, index) => {
      this.#waveTimers.push(
        window.setTimeout(() => {
          if (token !== this.#waveToken) return;
          card.node.classList.remove("is-wave");
          card.node.classList.add("is-wave-cool");
        }, coolStart + index * WAVE_COOL_STEP_MS),
      );
      this.#waveTimers.push(
        window.setTimeout(() => {
          if (token !== this.#waveToken) return;
          card.node.classList.remove("is-wave-cool");
          if (index === targets.length - 1) this.mount.classList.remove("is-waving");
        }, coolStart + index * WAVE_COOL_STEP_MS + 350),
      );
    });
  }

  #clearWaveTimers() {
    this.#waveTimers.forEach((id) => window.clearTimeout(id));
    this.#waveTimers = [];
  }
}

/**
 * @param {HTMLElement} container
 * @param {object[]} elements
 * @param {{ onCategory?: (category: string) => void }} [options]
 */
export function buildLegend(container, elements, options = {}) {
  const seen = new Map();
  for (const el of elements) {
    if (!seen.has(el.category)) {
      seen.set(el.category, { category: el.category, label: el.categoryLabel, color: el.color });
    }
  }

  container.innerHTML = "";
  container.setAttribute("role", "group");
  container.setAttribute("aria-label", "元素分类图例，点击可高亮该类元素");

  for (const item of seen.values()) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "legend__item";
    btn.dataset.category = item.category;
    btn.setAttribute("aria-pressed", "false");
    btn.innerHTML = `
      <span class="legend__swatch" style="color:${item.color};background:${item.color}"></span>
      <span class="legend__label">${item.label}</span>
    `;
    btn.addEventListener("click", () => {
      container.querySelectorAll(".legend__item").forEach((node) => {
        const on = node === btn;
        node.classList.toggle("is-active", on);
        node.setAttribute("aria-pressed", on ? "true" : "false");
      });
      options.onCategory?.(item.category);
    });
    container.appendChild(btn);
  }
}
