/**
 * Lab preview registry — add new chemistry interactions here.
 *
 * Each entry mounts into a named slot around the periodic table.
 * Slots are laid out by CSS; unknown slots are skipped.
 *
 * @typedef {{
 *   id: string,
 *   slot: string,
 *   label?: string,
 *   enabled?: boolean,
 *   mount: (root: HTMLElement) => { destroy?: () => void } | void
 * }} LabPreviewDef
 */

import { mountDropper } from "./dropper.js";
import { mountCuso4Tube } from "./cuso4-tube.js";
import { mountFlask } from "./flask.js";
import { mountAlcoholLamp } from "./alcohol-lamp.js";

/** Named regions. Extend when adding new placements. */
export const LAB_PREVIEW_SLOTS = [
  "gap-left",
  "gap-right",
  "side-left",
  "side-right",
];

/** @type {LabPreviewDef[]} */
export const LAB_PREVIEWS = [
  {
    id: "dropper",
    slot: "gap-left",
    label: "胶头滴管",
    enabled: true,
    mount: mountDropper,
  },
  {
    id: "cuso4-tube",
    slot: "gap-right",
    label: "硫酸铜溶液",
    enabled: true,
    mount: mountCuso4Tube,
  },
  {
    id: "flask",
    slot: "side-left",
    label: "锥形瓶气泡",
    enabled: true,
    mount: mountFlask,
  },
  {
    id: "alcohol-lamp",
    slot: "side-right",
    label: "酒精灯",
    enabled: true,
    mount: mountAlcoholLamp,
  },
];
