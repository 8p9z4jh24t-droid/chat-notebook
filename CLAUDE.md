# 聊天手帐

单文件网页应用（`index.html`），作为 PWA 部署在 GitHub Pages，用户在 iPad 主屏幕上使用。数据只存在设备的 IndexedDB（库 `chat-notebook`：`kv` 表键 `state` 放全部文字数据；`media` 表放图片，每张一条），除了天气（见下面「天气」）不连任何云服务。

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

## 数据要点（`S`）

- 人物 `person`：`tzHist`（所在地历史）、`routine`（作息模版：`wd/we` 的 `sleep` 和 `busy`；`wake` 已不用）、`sleepPlan:{len,thr,step}`（分钟：健康睡眠时长、晚多少算晚很多、每天往回调多少）、`avatar`（`idb:<id>`）。
- 作息 `sleep`：`{pid, d(入睡那晚的当地日期), sleep, wake, note, len?(这晚单独的睡眠时长，分钟)}`。
- 推荐入睡 `recRel(p,d)`：前一晚实际（没记就用前一晚的推荐）比模版晚超过 `thr`，推荐「前一晚 − step」，不早于模版。`nightEv(p,d)` 的 `exp` 是建议入睡 / 预计起床（＝实际或建议入睡＋时长），`act` 是记录，`eff` 用来画图。`stAt` 的 `l` 表示「比预计晚」那段（画斜纹）。
- 收藏 `favs`：`{id,pid,kind:'photo'|'video'|'chat',type(ftypes 的 id),d,pic,w,h,dur,place,tag,note,where,spans?,quote?,at}`。聊天收藏的 `quote` 是原文快照，原消息删了也还在。旧版的 `videos/vtypes` 由 `fixFavs` 并进来。

## 天空（时间 → 时差与重叠）

- 太阳月亮只用日期和经纬度算（`skyAt`、`sunDay`），不联网，没有图片，都画在 canvas 上：`paintWin` 画两张卡片的窗，`paintStrip` 画时间轴里一整天的长条。
- `cu` 开头的是云：`cuBake` 把几十个云团叠成几张光照图（每种大小只算一次，约 0.1 秒），之后 `cuPaint` 按太阳高度上色。构图在 `cuWin`、`cuDay`。存亮度要用 `Uint8ClampedArray`，普通的 `Uint8Array` 超过 255 会绕回去变成黑点。
- 拖动时 `skDpr` 只用 0.62 的精细度，松手再画细。
- 城市：`WC` 是可以选的，`ZC` 是其余时区的代表城市（时区数据库 zone.tab，公有领域）。选过的记在 `tzHist[].sky={n,la,lo}`；没选过就看地点名里有没有城市名，再没有就用这个时区的第一个。中国大陆只列上海，香港和台北后面写「中国」。
- `ZONES` 里每个时区的第一个城市要和 `WC` 里同一个时区的第一个同名，不然首页和天空写的地点会不一样。

## 天气（画在天空里）

- 来自 Open-Meteo（免费，不用密钥，CC BY 4.0）：显示天气的地方必须写来源和链接（`wxNote`）。只发城市的经纬度，不发名字和聊天。设置里可以关（`S.settings.wx`，没设过算开着）。
- `wxLoad` 只在打开「时差与重叠」时问，两个城市一次问完，一小时最多一次，失败后过五分钟再试。存在 `kv` 表的 `wx` 里：不进 `S`，不进备份，清空数据时一起清掉。没网就用上次的。
- 时间一定用 `timeformat=unixtime` 拿：它给的当地钟点整段只用一个时差，跨过夏令时会差一小时。雨雪的代码说的是前面那一个小时，云和雾是整点那一刻（`wxAt`）。
- `wxAt(c,ms)` 给出 `q.x={c 中低云,n 大朵的云在不在,v 高处薄云,r 雨,s 雪,f 雾,b 雷}`，都是 0 到 1，画的时候只看这些。没有 `q.x` 就照平常的天空画，画面和没有天气时逐像素一样。
- 窗前落下来的雨雪和闪电是盖在画上的几层（`.fall`、`.fla`），用 CSS 动，不每帧重画。

## 备份格式

- 数据：`{app:'chat-notebook', kind:'data', format:3, exported, data:S}`。旧版（Claude 版）导出的 `{app, exported, data}` 也能恢复，里面直接写着的图片会自动挪进 media 表。
- 照片：`{app:'chat-notebook', kind:'media', format:3, exported, items:[{id,type,at,data(base64)}]}`，每个文件最多约 60MB，只装还没备份过的（media 记录的 `bk` 为 0）。

## 测试

- 抽出 `<script>` 跑 `node --check`。
- Playwright（Windows 上用 Edge，channel `msedge`）：iPad 竖屏 820 宽、横屏 1180 宽、手机 390 宽都不能横向溢出，控制台没有报错。
- service worker 只在 http(s) 下工作，测离线和更新要用本地服务器。

## 和用户合作

用户是编程初学者：先问再做（给选项、标推荐），第一次遇到新概念时解释，改完用一两句话说清楚改了什么。界面文字全中文，简洁温和。触控目标不小于 44px，输入框字号 16px。
