# 随手账

一个面向 iPhone 的记账 PWA。支持手动记账、截图与文字识别、分类统计、预算、月报复制，并可以通过 Cloudflare 云账本让快捷指令自动入账，在主屏幕 App、Safari 之间同步，无需再手动打开页面确认。

线上地址：<https://tttt01328.github.io/suishouzhang/>

云端 API：<https://suishouzhang-api.pages.dev/api/health>

## 当前功能

- 快捷指令截屏 → 直接把图片上传到工具云端识别 → 写入云数据库；快捷指令不打开网页，也不需要本地 OCR 步骤。
- 主屏幕 App 与 Safari 输入同一个同步密钥后，自动合并快捷指令、手动和截图识别记录。
- 手动新增、编辑、删除支出和收入，包含商户、分类、支付账户、日期时间与备注。
- 上传支付截图，在浏览器内运行 Tesseract 中文 OCR。
- 读取剪贴板中的截图或文字，作为快捷指令不可用时的备用桥接。
- 月度预算、分类占比、每周支出、账户分布和消费分析。
- 一键生成月报文本并复制到微信。
- 导出完整 JSON 备份、CSV 明细，并从 JSON 合并恢复；删除墓碑也会随云同步传播。
- 可安装到 iPhone 主屏幕，页面外壳离线缓存；离线时本地继续可写，恢复网络后自动同步。

## 云同步

主屏幕 PWA 和 Safari 在 iOS 上使用相互隔离的本地存储。当前版本通过以下组件解决：

```text
主屏幕 App / Safari ─┐
                     ├─ 同步 API ─ Cloudflare D1
iPhone 快捷指令 ─────┘
```

API 源码位于 [suishouzhang-cloud-backend](../suishouzhang-cloud-backend)。客户端只保存用户输入的同步密钥，不把密钥写入公开代码。云端目前采用单账本同步密钥模型，适用于个人使用。

第一次在每台设备或每个浏览器入口配置：

1. 打开随手账“设置”。
2. 在“云同步”粘贴同步密钥。
3. 点击“连接并同步”。
4. 以后进入 App、回到前台或恢复网络时自动同步，也可以点“立即同步”。

同步会合并不同记录 ID，保留最新修改，并通过删除墓碑避免已删除记录复活。月预算以较新的修改时间为准。

## 自动记账快捷指令

完整步骤见 [快捷指令配置.md](./快捷指令配置.md)。核心请求：

```http
POST https://suishouzhang-api.pages.dev/api/ingest-image?format=text
Content-Type: image/png
X-Sync-Token: 你的同步密钥

<PNG 支付截图二进制>
```

服务端使用 Cloudflare Workers AI 中文视觉模型识别截图，再解析金额、商户、分类、账户和时间，自动去重并写入 D1。快捷指令可以绑定背面轻点、操作按钮或锁屏入口。iOS 仍不允许监听其他 App 的支付结果，因此付款成功后要手动触发一次快捷指令；截图、图片上传、识别、分类和入账随后自动完成。

## 本地预览

```powershell
python -m http.server 8765
```

打开 `http://127.0.0.1:8765/`。本地 HTTP 只用于预览；主屏幕安装和 Service Worker 需要 HTTPS。

## 数据与隐私

- 未配置同步密钥时，账目只保存在当前浏览器本地。
- 配置云同步后，交易字段会发送到 `suishouzhang-api.pages.dev` 并保存在 Cloudflare D1。
- 自动快捷指令会上传原始支付截图到 Cloudflare Workers AI 进行识别；截图不写入 D1 账本，只保存提取出的交易字段。
- 网页内手动上传截图时，图片在浏览器内用 Tesseract 识别；首次需从 fastly.jsdelivr.net 加载约 24 MB 组件与中文语言包。
- 请妥善保管同步密钥。任何获得密钥的人都可以读取或修改该云账本。

## 关于微信小程序

当前可以在随手账中复制月报并粘贴到微信。云数据库已经具备后续接入微信小程序只读看板所需的数据。微信小程序仍不能自动读取微信支付账单，继续由快捷指令写入云端、由小程序展示汇总更可靠。

## 文件结构

```text
index.html              页面与弹窗
app.css                 手机优先的响应式样式
app.js                  账本、OCR、解析、统计、导入导出、云同步
manifest.webmanifest    PWA 清单
service-worker.js       离线缓存
icons/                  主屏幕图标
快捷指令配置.md          自动记账快捷指令与备用流程
```
