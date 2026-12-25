# UTAR 散打基础训练手册

UTAR 武术散打队新人基础训练手册的网站版。

## 链接

| 用途 | 链接 |
| --- | --- |
| 手册网站（给所有人看） | https://utar-sanda.github.io |
| 新人进度（手机查看，教练登录后可改） | https://utar-sanda.github.io/progress.html |
| 内容表（改手册内容，只有获授权的人能编辑） | https://docs.google.com/spreadsheets/d/1w9bWDu2FM8i-XJFyfmhYTSlq3KtzrPb7XYtlxfzEwA4/edit |
| 维护与交接指南（PDF） | [maintenance-guide.pdf](maintenance-guide.pdf) |
| 武术散打规则和裁判法（IWUF 2024，PDF） | [iwuf-sanda-rules-2024.pdf](iwuf-sanda-rules-2024.pdf) |
| 规则与裁判法讲解（IWUF 2024 裁判培训班讲义，PPT） | [iwuf-sanda-rules-lecture-2024.pptx](iwuf-sanda-rules-lecture-2024.pptx) |

需要编辑内容表的话，打开链接后按「请求访问权限」，等负责人批准。

## 文件

- `index.html`：手册网页。每个章节、每个动作有自己的网址，例如 `#ch3` 是腿法、`#t60` 是接腿，可以直接传给队友。章节介绍写在 `CHAPTERS`，资料下载清单写在 `FILES`。
- `data.json`：手册内容的快照。网页先显示这份，再去读 Google Sheet 的最新内容（`index.html` 里的 `PUB` 设定）。
- `progress.html`：新人进度页。输入名字看进度；教练输入密码后可以改。资料存在 Google Sheet「UTAR 散打 · 新人进度记录表」，不在这个 repo 里。
- `backend/Code.gs`：进度页的后台（Google Apps Script），贴在进度记录表的「扩展程序 → Apps Script」里部署。教练密码放在 Apps Script 的脚本属性 `COACH_PIN`，不要写进代码或这个 repo。部署后的网址填在 `progress.html` 和 `index.html` 的 `API`（两个都要改）。
- `sw.js`、`manifest*.webmanifest`：让手册可以加到手机主画面，没有网络时显示上次看过的版本。
- `utar-sanda-progress.xlsx`：空白进度表（Excel），离线备用。
- `iwuf-sanda-rules-2024.pdf`、`iwuf-sanda-rules-lecture-2024.pptx`：IWUF 2024 散打规则原文和裁判培训班讲义，网站上可以下载。
- `maintenance-guide.pdf`：维护与交接指南（怎么改内容、加动作、发布设定、换届交接），网站上可以直接下载。

## 进度页的设定（换负责人时看这里）

1. 进度记录表要在负责人自己的 Google 账号里（或至少有编辑权限）。
2. 打开进度记录表 → 扩展程序 → Apps Script，把 `backend/Code.gs` 的内容贴进去，保存。
3. 项目设置（齿轮）→ 脚本属性 → 添加 `COACH_PIN` = 教练密码。换密码只改这里，不用重新部署。
4. 部署 → 新建部署 → Web 应用；执行身份「我」，谁可以访问「任何人」。复制 `/exec` 结尾的网址。
5. 把网址填进 `progress.html` 的 `const API = "...";` 和 `index.html` 的 `const API="...";`，提交。
6. 以后改了 Code.gs：部署 → 管理部署 → 编辑 → 版本选「新版本」→ 部署（网址不变）。

内容不要在这里改，请改内容表。
