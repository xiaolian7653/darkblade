# 构建本地资源版

只有需要复用已有资源包时才需要本步骤。默认构建和测试不读取本地资源。

1. 将可用的资源包解压到仓库外，定位包含 `01_data.js` 和 `01_soundbank.js` 的目录。
2. 在项目根目录执行以下命令，将示例路径换成该目录。

```sh
node build.js --local "../local-assets/src"
node test.cjs private/index.html
node combat-test.cjs private/index.html
node rhythm-test.cjs private/index.html
node entrance-test.cjs private/index.html
node sound-test.cjs private/index.html
```

双击生成的 `private/index.html` 即可运行。它与根目录的公开版分开存放。`private/` 默认由 Git 忽略，分享时请检查提交清单，避免上传本地素材。

## 输入格式

两个文件只接受常量声明后跟 JSON 数据的格式。构建器使用 JSON.parse 读取数据，不执行传入的脚本。

- `01_data.js` 声明 `const db = …`。其中 `cha` 按动作编号存放帧数组，帧有 `rect`、`delta` 和 `layers`。渲染器还读取 `images`、`weapon` 和 `costume`。战斗逻辑使用 `skills`、`damage`、`rules` 和 `names`。
- `01_soundbank.js` 声明 `const soundBank = …`。键是数字编号，值是 Base64 编码的 22050 Hz 单声道有符号 16 位小端 PCM。构建时忽略编号 50 及以上的音轨。

公开版和本地版共用输入、战斗、场景和计时模块。公开版使用 `demo/actors.js`，本地版使用 `src/05_sprites.js` 读取分层图像。测试脚本默认打开根目录的公开版，传入 HTML 路径可以改测本地版。
