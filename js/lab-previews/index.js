import { LAB_PREVIEWS, LAB_PREVIEW_SLOTS } from "./config.js";

/**
 * Mount configured lab previews into the table-stage gap.
 * @param {HTMLElement | null} host
 * @param {{ previews?: import("./config.js").LabPreviewDef[] }} [options]
 * @returns {{ destroy: () => void }}
 */
export function mountLabPreviews(host, options = {}) {
  if (!host) {
    return { destroy() {} };
  }

  const previews = (options.previews ?? LAB_PREVIEWS).filter(
    (item) => item.enabled !== false && typeof item.mount === "function"
  );

  host.classList.add("lab-previews");
  host.setAttribute("aria-hidden", "false");
  host.replaceChildren();

  /** @type {Map<string, HTMLElement>} */
  const slotNodes = new Map();
  for (const slot of LAB_PREVIEW_SLOTS) {
    const el = document.createElement("div");
    el.className = `lab-preview lab-preview--${slot}`;
    el.dataset.slot = slot;
    host.appendChild(el);
    slotNodes.set(slot, el);
  }

  /** @type {Array<() => void>} */
  const cleanups = [];

  for (const def of previews) {
    const slot = slotNodes.get(def.slot);
    if (!slot) {
      console.warn(`[lab-previews] unknown slot "${def.slot}" for "${def.id}"`);
      continue;
    }

    slot.dataset.previewId = def.id;
    if (def.label) {
      slot.setAttribute("aria-label", def.label);
      slot.title = def.label;
    }

    try {
      const handle = def.mount(slot);
      if (handle?.destroy) {
        cleanups.push(() => handle.destroy());
      }
    } catch (error) {
      console.error(`[lab-previews] failed to mount "${def.id}"`, error);
      slot.classList.add("lab-preview--error");
    }
  }

  return {
    destroy() {
      cleanups.splice(0).forEach((fn) => {
        try {
          fn();
        } catch {
          /* ignore */
        }
      });
      host.replaceChildren();
    },
  };
}
