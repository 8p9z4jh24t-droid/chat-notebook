# 聊天手帐

单文件网页应用（`index.html`），作为 PWA 部署在 GitHub Pages，用户在 iPad 主屏幕上使用。数据只存在设备的 IndexedDB（库 `chat-notebook`：`kv` 表键 `state` 放全部文字数据；`media` 表放图片，每张一条），不连任何云服务。

## 发布规则

- **每次改了要发布的文件（index.html、图标、manifest），都要把 `sw.js` 里的 `VERSION` 改成新值**，否则设备会一直用旧缓存。用户点「有新版本，点一下更新」才会切换。
- `sw.js` 的 `SHELL` 列表要包含所有需要离线可用的文件。
- 仓库是公开的：**绝不能提交任何个人内容**（聊天、名字、截图、备份文件）。测试用的假数据也不要用真实信息。

## 代码约定

- 函数都写成单行长写法，用 grep 找比读整个文件快。
- 所有用户文字都要过 `esc()`，颜色过 `col()`；图片用 `imgTag()` 输出（数据里存 `idb:<id>`，渲染后由 `hydrate()` 填图）。
- 新按钮写 `data-act="名字"`：页面上的动作加在 `A` 里，面板里的动作加在 `sheet(html,{名字:fn})` 的第二个参数里。
- 改了数据调用 `save()`（250ms 后写入），再 `render()`。
- 迁移函数 `migrate0` / `fixEvents` 必须幂等（每次加载都会跑）。
- 不要把图片直接写进 `S`：用 `keepPic(dataUrl)` 存进 media 表，换回 `idb:<id>`。

## 备份格式

- 数据：`{app:'chat-notebook', kind:'data', format:3, exported, data:S}`。旧版（Claude 版）导出的 `{app, exported, data}` 也能恢复，里面直接写着的图片会自动挪进 media 表。
- 照片：`{app:'chat-notebook', kind:'media', format:3, exported, items:[{id,type,at,data(base64)}]}`，每个文件最多约 60MB，只装还没备份过的（media 记录的 `bk` 为 0）。

## 测试

- 抽出 `<script>` 跑 `node --check`。
- Playwright（Windows 上用 Edge，channel `msedge`）：iPad 竖屏 820 宽、横屏 1180 宽、手机 390 宽都不能横向溢出，控制台没有报错。
- service worker 只在 http(s) 下工作，测离线和更新要用本地服务器。

## 和用户合作

用户是编程初学者：先问再做（给选项、标推荐），第一次遇到新概念时解释，改完用一两句话说清楚改了什么。界面文字全中文，简洁温和。触控目标不小于 44px，输入框字号 16px。
