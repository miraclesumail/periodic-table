/** Display-font presets for element symbols / titles. */
const FONTS = [
  {
    id: "space-grotesk",
    label: "Space Grotesk",
    family: '"Space Grotesk", "Segoe UI", sans-serif',
  },
  {
    id: "syne",
    label: "Syne",
    family: '"Syne", "Segoe UI", sans-serif',
  },
  {
    id: "outfit",
    label: "Outfit",
    family: '"Outfit", "Segoe UI", sans-serif',
  },
  {
    id: "sora",
    label: "Sora",
    family: '"Sora", "Segoe UI", sans-serif',
  },
  {
    id: "orbitron",
    label: "Orbitron · 科幻星际",
    family: '"Orbitron", "Segoe UI", sans-serif',
  },
  {
    id: "chakra-petch",
    label: "Chakra Petch · 机甲工业",
    family: '"Chakra Petch", "Segoe UI", sans-serif',
  },
  {
    id: "cinzel",
    label: "Cinzel · 古典铭文",
    family: '"Cinzel", Georgia, serif',
  },
  {
    id: "playfair-display",
    label: "Playfair · 优雅衬线",
    family: '"Playfair Display", Georgia, serif',
  },
];

const STORAGE_KEY = "periodic-table:display-font";
const DEFAULT_ID = "space-grotesk";

export function initFontSwitcher(mount) {
  if (!mount) return;

  const saved = localStorage.getItem(STORAGE_KEY);
  const initial = FONTS.some((f) => f.id === saved) ? saved : DEFAULT_ID;
  applyFont(initial);

  mount.innerHTML = `
    <label class="font-switcher" for="font-select">
      <span class="font-switcher__label">元素字体</span>
      <select id="font-select" class="font-switcher__select" aria-label="切换元素符号字体">
        ${FONTS.map(
          (font) =>
            `<option value="${font.id}"${font.id === initial ? " selected" : ""}>${font.label}</option>`,
        ).join("")}
      </select>
    </label>
  `;

  mount.querySelector("#font-select").addEventListener("change", (event) => {
    applyFont(event.target.value);
  });
}

function applyFont(id) {
  const font = FONTS.find((item) => item.id === id) || FONTS[0];
  document.documentElement.style.setProperty("--font-display", font.family);
  localStorage.setItem(STORAGE_KEY, font.id);
}
