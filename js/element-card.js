/** Shared sweep clock: short dwells across cards ⇒ longer afterglow trail. */
let lastSweepAt = 0;

/** Single glass element cell with hover tilt + spectral afterglow. */
export class ElementCard {
  /**
   * @param {object} element
   * @param {{ onHover?: Function, onLeave?: Function, onClick?: Function }} handlers
   */
  constructor(element, handlers = {}) {
    this.element = element;
    this.handlers = handlers;
    this.node = document.createElement("button");
    this.node.type = "button";
    this.node.className = "element-card";
    this.node.style.setProperty("--el-color", element.color);
    this.node.style.gridColumn = String(this.#column());
    this.node.style.gridRow = String(this.#row());
    this.node.setAttribute("aria-label", `${element.name.zh} ${element.name.en}`);
    this.node.dataset.atomicNumber = String(element.atomicNumber);

    this.node.innerHTML = `
      <span class="element-card__num">${element.atomicNumber}</span>
      <span class="element-card__symbol">${element.symbol}</span>
      <span class="element-card__name">${element.name.zh}</span>
    `;

    this.#bind();
  }

  /** @type {"idle" | "hot" | "cooling"} */
  #phase = "idle";

  /** @type {ReturnType<typeof setTimeout> | null} */
  #coolTimer = null;

  /** @type {number} */
  #hotSince = 0;

  /** @type {boolean} */
  #fastContext = false;

  #column() {
    const { atomicNumber: z, group, category } = this.element;
    if (category === "lanthanide") return (z - 57) + 3; // La..Lu → cols 3..17
    if (category === "actinide") return (z - 89) + 3; // Ac..Lr → cols 3..17
    return group;
  }

  #row() {
    const { period, category } = this.element;
    if (category === "lanthanide") return 9;
    if (category === "actinide") return 10;
    return period;
  }

  #canAfterglow() {
    return (
      window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  #bind() {
    this.node.addEventListener("pointerenter", (event) => {
      this.#excite();
      this.handlers.onHover?.(this.element, this.node.getBoundingClientRect(), event);
    });

    this.node.addEventListener("pointermove", (event) => {
      if (this.#phase === "hot") this.#tilt(event);
      this.handlers.onMove?.(this.element, this.node.getBoundingClientRect(), event);
    });

    this.node.addEventListener("pointerleave", () => {
      this.#cool();
      this.handlers.onLeave?.(this.element);
    });

    this.node.addEventListener("transitionend", (event) => {
      if (event.target !== this.node) return;
      if (event.propertyName !== "transform") return;
      this.#finishCooling();
    });

    this.node.addEventListener("click", () => {
      this.handlers.onClick?.(this.element);
    });
  }

  /** idle | cooling → hot (fast excite) */
  #excite() {
    this.#clearCoolTimer();
    this.node.classList.remove("is-cooling");
    this.node.style.transform = "";
    this.node.style.removeProperty("--afterglow-ms");
    this.node.style.removeProperty("--glow-lag");
    void this.node.offsetWidth;
    this.node.classList.add("is-hot");
    this.#phase = "hot";
    this.#hotSince = performance.now();
    // Entered another cell soon after the previous ⇒ sweep context
    this.#fastContext = lastSweepAt > 0 && this.#hotSince - lastSweepAt < 100;
    lastSweepAt = this.#hotSince;
  }

  /** hot → cooling (slow afterglow) or idle if motion/hover unavailable */
  #cool() {
    if (this.#phase !== "hot") {
      this.node.classList.remove("is-hot");
      this.node.style.transform = "";
      return;
    }

    if (!this.#canAfterglow()) {
      this.#clearCoolTimer();
      this.node.classList.remove("is-hot", "is-cooling");
      this.node.style.transform = "";
      this.#phase = "idle";
      return;
    }

    const now = performance.now();
    const dwell = now - this.#hotSince;
    // Fast skim across cells: stretch the trail so staggered decay is obvious
    const fastSweep = dwell < 120 || this.#fastContext;
    const afterglowMs = fastSweep ? 980 : 720;
    const glowLagMs = fastSweep ? 220 : 140;
    this.node.style.setProperty("--afterglow-ms", `${afterglowMs}ms`);
    this.node.style.setProperty("--glow-lag", `${glowLagMs}ms`);

    // Snap to peak excite (drop tilt) so even a brief skim leaves a full trail
    this.node.style.transform = "scale(1.16) translateY(-2px)";
    this.node.classList.remove("is-hot");
    this.node.classList.add("is-cooling");
    this.#phase = "cooling";
    void this.node.offsetWidth;
    this.node.style.transform = "";

    this.#clearCoolTimer();
    this.#coolTimer = setTimeout(() => this.#finishCooling(), afterglowMs + glowLagMs + 80);
  }

  #finishCooling() {
    if (this.#phase !== "cooling") return;
    this.#clearCoolTimer();
    this.node.classList.remove("is-cooling");
    this.node.style.removeProperty("--afterglow-ms");
    this.node.style.removeProperty("--glow-lag");
    this.#phase = "idle";
  }

  #clearCoolTimer() {
    if (this.#coolTimer != null) {
      clearTimeout(this.#coolTimer);
      this.#coolTimer = null;
    }
  }

  #tilt(event) {
    const rect = this.node.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    const rotateY = (px - 0.5) * 14;
    const rotateX = (0.5 - py) * 14;
    this.node.style.transform = `scale(1.16) translateY(-2px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
  }
}
