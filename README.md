# 暗刃 · 月下墓园

横版动作游戏，包含三波墓园战斗、九套招式演练和五击试炼。守卫从发光的墓位破土而出，清完 11 名守卫后迎战守墓人。

## 开始游戏

网页入口是仓库根目录的 `index.html`。离线游玩时，下载并解压后直接用浏览器打开该文件。手机建议使用横屏。

| 按键 | 操作 |
| --- | --- |
| A / D、W | 移动、跳跃 |
| J、K | 攻击、格挡 |
| Shift、S | 冲刺、回气 |
| T、B | 进入试招场，在试招场内开启五击试炼 |
| P、M | 暂停并查看招式、静音 |
| − / + | 拉远或拉近镜头 |

## 源码与构建

[完整源码](source/) 保留了原工程目录和两套入口。仓库首页与 [墓园出场版](source/private/index.html) 的文件内容相同。原工程的 [演示版](source/index.html) 使用另一套角色和音效。原工程内的说明以 `source/` 为根目录。

如需复现仓库首页，使用 Node.js 20 或更高版本，在仓库根目录运行以下命令。

```sh
node source/build.js --local source/assets-local
```

结果写入 `source/private/index.html`。构建脚本不会覆盖仓库首页。随附的 [SHA256SUMS](SHA256SUMS) 记录本次发布的文件校验值。

从压缩包新建 Git 仓库时，请注意原工程的忽略规则。提交前检查 `source/private/index.html`、`source/assets-local/01_data.js` 和 `source/assets-local/01_soundbank.js` 是否都已包含。

这是非官方的浏览器实现。游戏包含从 DARKBLADE 安装包提取的图像、动作数据与音效。仓库没有为第三方素材另行授予许可。
