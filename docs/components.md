# 组件词汇（所有风格通用）

**最重要的规则：只用下面这些 class 搭页面。** 所有风格都实现了同一套 class，所以用户在工作台切换风格时，页面会自动换装。
- 不要写 `<style>`、不要写内联颜色/字体/阴影/圆角。需要的话用 CSS 变量：`var(--ink)` `var(--muted)` `var(--accent)` `var(--surface)` `var(--line)` `var(--pad)`。
- 允许的内联 style 仅限：布局微调（`--gap`、`--ar`、`--size`、`grid-column`、`margin-top`、`width` 百分比）和图片地址 `background-image:url(...)`。
- 状态栏会自动加上，不要自己写。
- 图标：`<i data-icon="名称"></i>`，可加 `class="is-sm|is-lg|is-fill"`。可用图标：home search user bag cart heart star plus minus x check chevron-right chevron-left chevron-down chevron-up arrow-right arrow-left bell sliders map-pin clock calendar gift cup share more menu ticket scan message wallet grid edit trash truck tag camera bookmark compass flame phone info

## 页面骨架
```html
<header class="appbar">
  <div class="appbar-left"><button class="icon-btn"><i data-icon="chevron-left"></i></button></div>
  <div class="appbar-title">标题</div>
  <div class="appbar-right"><button class="icon-btn"><i data-icon="share"></i></button></div>
</header>
<main class="page"> …若干 .section… </main>
<nav class="tabbar"> …4–5 个 .tab… </nav>        <!-- 一级页面用 tabbar -->
<div class="bottom-bar"> …主操作… </div>          <!-- 详情/结算页用底部操作栏，二者不同时出现 -->
```
- `.appbar-title.is-left`：标题靠左（一级页面常用，或直接在 .page 里放 `.t-display` 大标题而不用 appbar）。
- `.page` 是滚动内容区，自带页边距和区块间距。
- 小程序注意：右上角有微信胶囊按钮（约 87×32），**一级页面的 appbar-right 留空**。

## 布局
| class | 用途 |
|---|---|
| `.section` | 一个内容区块（标题+内容），区块之间间距由风格决定 |
| `.section-head` | 区块标题行：左 `.t-heading`，右 `.link`（"查看全部"） |
| `.stack` | 纵向排列，间距 `style="--gap:8px"` 可调 |
| `.row` | 横向排列、垂直居中 |
| `.spread` | 横向两端对齐 |
| `.grow` | 在 row 里占满剩余空间 |
| `.grid-2` `.grid-3` `.grid-4` | 等宽网格 |
| `.hscroll` | 横向滚动条带（出血到屏幕边缘），子元素需给宽度 `style="width:240px"` |
| `.divider` | 分割线 |
| `.bleed` | 让元素左右出血到屏幕边缘 |

## 文字
`.t-display`（全页最大，一屏最多一个）· `.t-title` · `.t-heading` · `.t-body` · `.t-caption`（小号灰字）· `.t-label`（极小标签，风格决定是否大写）· 修饰：`.t-muted` `.t-accent` `.t-num`（等宽数字）`.t-center` · 链接 `.link`

## 容器与真实配图
- **必须填充真实配图**：先调用 `search_images`（带 `save_prefix`）缓存到本地 `/assets/xxx.jpg`，在 `.img`、`.thumb`、`.detail-hero`、`.avatar` 上加 `style="background-image:url('/assets/xxx.jpg')"`。
- `.card`（可含 `.img` + `.card-body`）· `.panel`（通用面板，加 `.is-list` 用于内嵌列表）
- `.hero`（大横幅，含 `.img` + `.hero-body`；加 `.is-overlay` 让文字压在图片上并自动加底部暗渐变）
- 详情页全出血头图：`<div class="detail-hero" style="background-image:url('/assets/xxx.jpg')"><div class="float-bar"><button class="float-btn"><i data-icon="chevron-left"></i></button><button class="float-btn"><i data-icon="heart"></i></button></div></div>` 后接 `<main class="detail-sheet">...</main>`
- 图片角标：在 `.img` 内放 `<span class="img-pill"><i data-icon="star"></i>4.9</span>`（左上）或 `<button class="img-fav"><i data-icon="heart"></i></button>`（右上）
- 快捷入口：`.grid-4` > `<a class="quick"><span class="quick-ic"><i data-icon="bag"></i></span><span class="t-label">自取</span></a>`
- 规格选项卡：`.opt-grid` > `<button class="opt-card is-active"><b>大杯</b><span>470ml</span></button>`
- 悬浮购物袋条：`<div class="cart-bar"><span class="cart-ic"><i data-icon="bag"></i><span class="badge">2</span></span><div class="grow"><span class="price"><small>¥</small>37.8</span></div><button class="cart-cta">去结算</button></div>`
- 条形码：`<div class="barcode"></div>`（用于取餐/小票/核销页）
- 图片占位（仅无图时兜底）：`<div class="img ph-1" style="--ar:4/3"></div>`
- 缩略图：`<div class="thumb ph-2" style="--size:64px"></div>`

## 控件
- 按钮：`.btn` + `.btn-primary` / `.btn-ghost`，尺寸 `.btn-sm`，撑满 `.btn-block`。**一屏只有一个主按钮。**
- `.icon-btn`（40×40 图标按钮，可内含 `.badge`）
- `.chip`（筛选胶囊，选中加 `.is-active`）· `.segmented`（分段控制，子按钮选中加 `.is-active`）
- `.search` / `.input`：`<label class="search"><i data-icon="search"></i><input placeholder="搜索"></label>`；表单项用 `.field` 包 `.t-label` + `.input`
- `.stepper`：`<div class="stepper"><button><i data-icon="minus"></i></button><span>1</span><button><i data-icon="plus"></i></button></div>`
- `.switch`（`.is-on`）· `.check`（`.is-on`，内放 check 图标）

## 列表
```html
<div class="list">
  <div class="list-item">
    <div class="list-lead"><div class="thumb ph-1"></div></div>
    <div class="list-main"><span class="list-title">标题</span><span class="list-sub">副标题</span></div>
    <div class="list-trail"><span class="price">¥18</span><i data-icon="chevron-right"></i></div>
  </div>
</div>
```

## 数据展示
`.price`（`<small>¥</small>18`，大号 `.is-lg`）· `.price-old`（划线原价）· `.badge`（数字角标）· `.tag`（小标签）· `.avatar`（`--size` 可调）· `.rating`（`<span class="rating"><i data-icon="star"></i>4.9</span>`）· `.progress`（`<div class="progress"><i style="width:60%"></i></div>`）· `.stat`（`.stat-value` + `.stat-label`）· `.steps`（`<div class="steps"><i class="is-done"></i><i></i></div>`）· `.empty`（空状态）

## 导航与浮层
- `.tabbar` > `.tab`（`.is-active`），每个 tab = 图标 + `<span>文字</span>`
- `.bottom-bar`：底部固定操作栏（如"合计 + 去结算"）
- `.fab`：悬浮主按钮
- 静态展示浮层：`.scrim` + `.sheet`（底部弹出面板）· `.toast`
