# 内容工坊 · 本地运行

演示品牌是虚构的戈壁徒步团队「沙行记」（敦煌 / 瓜州线路）。数据在本机 SQLite，重启还在。

公开分享页是只读演示；完整可写版请在本机启动。

## 本机安装

```bash
git clone https://github.com/chenyanzhang047-hue/content-studio.git
cd content-studio
npm install
```

## 启动

```bash
npm run dev
```

浏览器打开 http://127.0.0.1:5173

接口只监听 127.0.0.1:8787，由页面代理，不必单独打开。

## 数据

数据库文件：`data/studio.sqlite`（首次启动自动生成）

想回到最初的演示数据，先停掉服务，删除该文件，再执行 `npm run dev`。

## 这一版故意不做

- 不连接手机，也不做设备绑定
- 不自动登录小红书、视频号、抖音或任何其他平台
- 不自动发布，发布看板只是本地记账
- 不调用付费或外部模型接口，生成在本机用知识库模板完成
- 不做排名的实时抓取，排名靠员工手记
- 不生成成片。只有分镜；检测到 ffmpeg 也只写说明，不编码。没有 ffmpeg 就跳过这个钩子

以后若要接真实模型，看 `server/llm.ts` 里的说明，再改 `server/generate.ts` 的 `composeDraft`。
