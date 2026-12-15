import { resolveModalTheme } from "./modal-themes.js";

const TAB_ORDER = ["discovery", "reactions", "applications", "research"];
const PANEL_EXIT_MS = 220;
const PANEL_ENTER_MS = 420;

/** Detail modal with liquid tab indicator and directional panel transitions. */
export class ElementModal {
  constructor() {
    this.root = document.getElementById("modal-root");
    this.dialog = this.root.querySelector(".modal");
    this.backdrop = this.root.querySelector(".modal-backdrop");
    this.tabsEl = this.root.querySelector(".modal__tabs");
    this.indicator = this.root.querySelector(".modal__tab-indicator");
    this.bodyEl = this.root.querySelector(".modal__body");
    this.activeTab = "discovery";
    this.element = null;
    this.#animating = false;
    this.#tabButtons = [...this.root.querySelectorAll(".modal__tab")];

    this.backdrop.addEventListener("click", () => this.close());
    this.root.querySelector("[data-close]").addEventListener("click", () => this.close());
    this.root.querySelector("[data-close-footer]").addEventListener("click", () => this.close());

    this.#tabButtons.forEach((tab) => {
      tab.addEventListener("click", () => this.#setTab(tab.dataset.tab));
    });

    this.tabsEl.addEventListener("keydown", (event) => this.#onTabsKeydown(event));

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !this.root.hidden) this.close();
    });

    window.addEventListener("resize", () => {
      if (!this.root.hidden) this.#syncIndicator(false);
    });
  }

  /** @type {boolean} */
  #animating = false;

  /** @type {HTMLButtonElement[]} */
  #tabButtons = [];

  open(element) {
    this.element = element;
    this.root.hidden = false;
    this.#animating = false;
    this.#applyTheme(element);
    this.#renderHeader(element);
    this.#renderPanels(element);
    this.#resetPanelsTo("discovery");

    requestAnimationFrame(() => {
      this.root.classList.add("is-open");
      document.body.classList.add("modal-open");
      this.#syncIndicator(false);
    });
  }

  close() {
    this.root.classList.remove("is-open");
    document.body.classList.remove("modal-open");
    window.setTimeout(() => {
      this.root.hidden = true;
    }, 260);
  }

  #applyTheme(element) {
    const theme = resolveModalTheme(element);
    this.dialog.dataset.theme = theme.theme;
    this.dialog.dataset.elCategory = theme.category;
    this.dialog.style.setProperty("--modal-accent", theme.accent);
    this.dialog.style.setProperty("--modal-border", theme.borderGradient);
    this.dialog.style.setProperty("--modal-inner-bg", theme.innerBackground);
  }

  #onTabsKeydown(event) {
    if (this.root.hidden) return;
    const key = event.key;
    if (key !== "ArrowLeft" && key !== "ArrowRight" && key !== "Home" && key !== "End") return;

    event.preventDefault();
    const idx = TAB_ORDER.indexOf(this.activeTab);
    let next = idx;
    if (key === "ArrowLeft") next = (idx - 1 + TAB_ORDER.length) % TAB_ORDER.length;
    if (key === "ArrowRight") next = (idx + 1) % TAB_ORDER.length;
    if (key === "Home") next = 0;
    if (key === "End") next = TAB_ORDER.length - 1;

    const tabId = TAB_ORDER[next];
    this.#setTab(tabId);
    this.#tabButtons.find((tab) => tab.dataset.tab === tabId)?.focus();
  }

  #resetPanelsTo(tabId) {
    this.activeTab = tabId;
    this.#tabButtons.forEach((tab) => {
      const on = tab.dataset.tab === tabId;
      tab.classList.toggle("is-active", on);
      tab.setAttribute("aria-selected", on ? "true" : "false");
      tab.tabIndex = on ? 0 : -1;
    });

    this.root.querySelectorAll(".modal__panel").forEach((panel) => {
      const on = panel.dataset.panel === tabId;
      panel.hidden = !on;
      panel.classList.toggle("is-active", on);
      panel.classList.remove(
        "is-exit-left",
        "is-exit-right",
        "is-enter-from-left",
        "is-enter-from-right",
        "is-entered",
      );
    });

    this.bodyEl.style.height = "";
  }

  async #setTab(tabId) {
    if (!tabId || tabId === this.activeTab || this.#animating) return;

    const fromIdx = TAB_ORDER.indexOf(this.activeTab);
    const toIdx = TAB_ORDER.indexOf(tabId);
    if (fromIdx < 0 || toIdx < 0) return;

    const dir = toIdx > fromIdx ? "right" : "left";
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    this.#animating = true;
    this.activeTab = tabId;

    this.#tabButtons.forEach((tab) => {
      const on = tab.dataset.tab === tabId;
      tab.classList.toggle("is-active", on);
      tab.setAttribute("aria-selected", on ? "true" : "false");
      tab.tabIndex = on ? 0 : -1;
    });

    this.tabsEl.dataset.dir = dir;
    this.#syncIndicator(true);

    const oldPanel = this.root.querySelector(`.modal__panel.is-active`);
    const newPanel = this.root.querySelector(`.modal__panel[data-panel="${tabId}"]`);
    if (!oldPanel || !newPanel || oldPanel === newPanel) {
      this.#animating = false;
      return;
    }

    if (reduceMotion) {
      oldPanel.hidden = true;
      oldPanel.classList.remove("is-active");
      newPanel.hidden = false;
      newPanel.classList.add("is-active");
      this.bodyEl.style.height = "";
      this.#animating = false;
      return;
    }

    const startHeight = this.bodyEl.offsetHeight;
    oldPanel.classList.add(dir === "right" ? "is-exit-left" : "is-exit-right");
    await wait(PANEL_EXIT_MS);

    oldPanel.hidden = true;
    oldPanel.classList.remove("is-active", "is-exit-left", "is-exit-right");

    newPanel.hidden = false;
    newPanel.classList.add(
      "is-active",
      dir === "right" ? "is-enter-from-right" : "is-enter-from-left",
    );

    // Measure target height while enter pose is applied
    const endHeight = Math.max(newPanel.scrollHeight + 8, 80);
    this.bodyEl.style.height = `${startHeight}px`;
    void this.bodyEl.offsetHeight;
    this.bodyEl.style.height = `${endHeight}px`;

    requestAnimationFrame(() => {
      newPanel.classList.add("is-entered");
      this.#staggerBlocks(newPanel);
    });

    await wait(PANEL_ENTER_MS);

    newPanel.classList.remove("is-enter-from-left", "is-enter-from-right", "is-entered");
    this.bodyEl.style.height = "";
    this.#animating = false;
  }

  #staggerBlocks(panel) {
    const blocks = panel.querySelectorAll(
      ".timeline__item, .reaction-list li, .prose-card, .modal__panel > *",
    );
    const seen = new Set();
    let delay = 0;
    blocks.forEach((node) => {
      if (seen.has(node)) return;
      // Prefer leaf content blocks; skip wrapping duplicates
      if (node.matches(".modal__panel > *") && node.querySelector(".timeline__item, li, p")) {
        return;
      }
      seen.add(node);
      node.style.setProperty("--stagger-delay", `${delay}ms`);
      node.classList.add("is-stagger-in");
      delay += 50;
      window.setTimeout(() => node.classList.remove("is-stagger-in"), 520 + delay);
    });
  }

  #syncIndicator(animate) {
    const active = this.#tabButtons.find((tab) => tab.classList.contains("is-active"));
    if (!active || !this.indicator) return;

    const left = active.offsetLeft - this.tabsEl.scrollLeft;
    const right = this.tabsEl.clientWidth - left - active.offsetWidth;

    if (!animate) {
      this.indicator.style.transition = "none";
    } else {
      this.indicator.style.transition = "";
    }

    this.tabsEl.style.setProperty("--ind-left", `${Math.max(left, 0)}px`);
    this.tabsEl.style.setProperty("--ind-right", `${Math.max(right, 0)}px`);

    if (!animate) {
      void this.indicator.offsetWidth;
      this.indicator.style.transition = "";
    }
  }

  #renderHeader(element) {
    const mass = Number(element.atomicMass);
    const massText = Number.isFinite(mass)
      ? (Number.isInteger(mass) ? String(mass) : String(Number(mass.toPrecision(6))))
      : String(element.atomicMass);

    this.root.querySelector("[data-symbol]").textContent = element.symbol;
    this.root.querySelector("[data-name-zh]").textContent = element.name.zh;
    this.root.querySelector("[data-name-en]").textContent = element.name.en;
    this.root.querySelector(".modal__chip[data-category]").textContent = element.categoryLabel;
    this.root.querySelector("[data-atomic-number]").textContent = element.atomicNumber;
    this.root.querySelector("[data-atomic-mass]").textContent = massText;
    this.root.querySelector("[data-electron]").textContent = element.electronConfiguration;
    this.root.querySelector("[data-group-period]").textContent =
      `${element.group ?? "—"} / ${element.period ?? "—"}`;
  }

  #renderPanels(element) {
    const year = element.discoveryYear == null ? "远古 / 未知" : String(element.discoveryYear);
    const discovery = this.root.querySelector('[data-panel="discovery"]');
    discovery.innerHTML = `
      <div class="timeline">
        <div class="timeline__item">
          <div class="timeline__year">${year}</div>
          <p class="timeline__text">发现者：${element.discoverer || "—"}</p>
        </div>
        <div class="timeline__item">
          <div class="timeline__year">命名与定位</div>
          <p class="timeline__text">${element.name.en}（${element.name.zh}）· 第 ${element.atomicNumber} 号元素 · ${element.categoryLabel}</p>
        </div>
      </div>
    `;

    const reactions = this.root.querySelector('[data-panel="reactions"]');
    const list = (element.commonReactions || [])
      .map((line) => `<li><code>${escapeHtml(line)}</code></li>`)
      .join("");
    reactions.innerHTML = `<ul class="reaction-list">${list || "<li><code>—</code></li>"}</ul>`;

    const apps = this.root.querySelector('[data-panel="applications"]');
    apps.innerHTML = `
      <div class="prose-card">
        <p>${escapeHtml(element.applications || "")}</p>
      </div>
    `;

    const research = this.root.querySelector('[data-panel="research"]');
    research.innerHTML = `
      <div class="prose-card">
        <p>${escapeHtml(element.academicProgress || "")}</p>
      </div>
    `;
  }
}

function wait(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
