## 软糖 Soft

**概念**：街角那家让人放松的小店。奶油色底、圆滚滚的白卡片、一点点活力橙。亲切、好懂、手指一点就会用——适合大众消费类小程序。

**颜色**：背景奶油 `#f7f3ee`，卡片纯白，正文深棕 `#2b2420`，弱化 `#8c8178`。**唯一强调色是活力橙 `#ff6a3d`**，只用于：主按钮、价格、角标、选中态的关键提示。一屏里橙色面积不超过 10%。

**文字**：
- 圆润无衬线，标题加粗（`.t-display` 30px / `.t-title` 22px / `.t-heading` 17px，均为粗体）。
- 层级靠字号+字重：标题粗、正文常规、辅助文字灰色。不要全大写。
- 价格 `.price` 自动橙色加粗，用 `<small>¥</small>` 缩小货币符号。

**招牌元素**：
1. 白卡片浮在奶油底上：`.card` / `.panel` 有 20px 圆角和柔和阴影；分组用卡片，不用分割线。
2. 胶囊筛选 `.chip`：白底带轻阴影，选中是深棕实底。
3. 橙色主按钮 `.btn-primary` 圆角 16px、高 50px；次按钮是米色底。

**版式**：16px 页边距，卡片之间 12px，区块之间 26px。图片圆角 16px。商品列表优先用 `.grid-2` 卡片或 `.list` + `.thumb`。

**文案语气**：口语、温暖、带一点俏皮（例："今天也辛苦啦，来杯热的？"）。

**示例片段**：
```html
<div class="page">
  <div class="stack" style="--gap:4px">
    <span class="t-caption">下午好，阿青 👋</span>
    <h1 class="t-display">今天想喝点什么？</h1>
  </div>
  <div class="grid-2">
    <div class="card">
      <div class="img ph-1" style="--ar:1/1"></div>
      <div class="card-body">
        <span class="list-title">生椰拿铁</span>
        <div class="spread"><span class="price"><small>¥</small>18</span><button class="icon-btn btn-primary" style="width:28px;height:28px"><i data-icon="plus" class="is-sm"></i></button></div>
      </div>
    </div>
  </div>
</div>
```
