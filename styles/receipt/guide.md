## 收据 Receipt

**概念**：一张从收银机里打印出来的小票。黑白灰，克制、安静、有点冷幽默。颜色全部交给商品图片，界面本身不抢戏。

**颜色**：只有 4 个——背景 `#ececec`、纸白 `#fff`、墨黑 `#000`、弱化灰 `#6f6f6f`。**没有任何彩色强调色**，不要自己加颜色。

**文字**：
- 大标题用 `.t-display` / `.t-title`：细体、全大写、字距收紧。适合英文短词或数字（如 `MORNING`、`NO.07`），中文标题放在旁边或下方用 `.t-heading`。
- 小标签一律 `.t-label`（11px 全大写、字距放开），做分类、编号、计量单位。
- 字号只用这几级：44 / 30 / 15 / 12 / 11。靠字号差拉开层级，不要加粗。
- 价格 `.price` 是斜体，大额价格加 `.is-lg`。

**招牌元素**：
1. 1px **虚线**胶囊：`.chip`、`.btn`、`.tag`、`.input` 都是虚线描边圆角胶囊。选中/主按钮 = 实心黑底白字。
2. **小票锯齿边**：`.panel` 底部自带锯齿，用来做订单、账单、会员卡、优惠券。
3. 编号文化：给列表项、步骤、商品加 `01 / 02 / 03` 这样的编号（`.t-label .t-num`）。

**版式**：大面积留白，左对齐。卡片不要阴影、不要圆角；分组靠虚线 `.divider` 和留白。

**文案语气**：短、冷静、带一点幽默（例："THANKS FOR WAITING."、"今日 · 不赶时间"）。

**示例片段**：
```html
<div class="page">
  <div class="stack" style="--gap:6px">
    <span class="t-label t-muted">NO.07 · 本周新品</span>
    <h1 class="t-display">Slow<br>Morning</h1>
    <p class="t-caption">手冲耶加雪菲，柑橘与茉莉。</p>
  </div>
  <div class="panel stack">
    <div class="spread"><span class="t-label">小计</span><span class="price">¥ 64</span></div>
    <div class="divider"></div>
    <div class="spread"><span class="t-label">合计</span><span class="price is-lg">¥58</span></div>
  </div>
  <button class="btn btn-primary btn-block">确认下单</button>
</div>
```
