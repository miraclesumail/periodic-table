import { PeriodicTable, buildLegend } from "./periodic-table.js";
import { ElementModal } from "./element-modal.js";
import { initFontSwitcher } from "./font-switcher.js";
import { mountLabPreviews } from "./lab-previews/index.js";
import { mountPageLightning } from "./page-lightning.js";
import { mountPageSnow } from "./page-snow.js";

async function main() {
  const response = await fetch("./data/elements.json");
  if (!response.ok) {
    throw new Error(`无法加载元素数据：${response.status}`);
  }
  const elements = await response.json();

  const modal = new ElementModal();
  const mount = document.getElementById("periodic-table");
  const legend = document.getElementById("legend");

  initFontSwitcher(document.getElementById("font-switcher"));
  const table = new PeriodicTable(mount, elements, {
    onSelect: (element) => modal.open(element),
  });
  buildLegend(legend, elements, {
    onCategory: (category) => table.waveCategory(category),
  });

  mountLabPreviews(document.getElementById("lab-previews"));
  mountPageLightning(document.getElementById("page-lightning"));
  mountPageSnow(document.getElementById("page-snow"));

  document.getElementById("element-count").textContent = String(elements.length);
}

main().catch((error) => {
  console.error(error);
  const mount = document.getElementById("periodic-table");
  if (mount) {
    mount.innerHTML = `<p style="color:#f07178;padding:1rem">加载失败：${error.message}<br/>请用本地静态服务器打开（见 README）。</p>`;
  }
});
