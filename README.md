# 元素星图 · 沉浸式化学元素周期表

纯 **HTML / CSS / JavaScript** 实现（无 React / 无构建工具）。

## 快速打开

因为使用了 ES Module + `fetch` 加载 JSON，请用本地静态服务器打开，不要直接双击 `index.html`。

```bash
cd ~/work/periodic-table
python3 -m http.server 5173
# 浏览器访问 http://127.0.0.1:5173
```

或：

```bash
npx --yes serve .
```

## 目录结构

```text
periodic-table/
  index.html
  css/styles.css
  data/elements.json          # 118 个元素；前 20 个含完整文案
  js/
    app.js                    # 入口
    periodic-table.js         # PeriodicTable + 图例
    element-card.js           # ElementCard（悬浮 / 倾斜）
    element-modal.js          # ElementModal（Tabs）
    tooltip.js                # Tooltip
  README.md
```

## 功能对照

| 需求 | 实现 |
| --- | --- |
| 18 列主表 + 镧系 / 锕系 | CSS Grid 定位 |
| 玻璃拟态 + 分类辉光 | `styles.css` + `--el-color` |
| Hover 放大 / Tooltip / 3D tilt | `element-card.js` + `tooltip.js` |
| Click 毛玻璃 Modal + Tabs | `element-modal.js` |
| 移动端横滑 | `.table-scroll` |
