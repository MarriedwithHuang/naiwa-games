# 接入和验收

## 定位技能和产物

命令从本技能目录运行，路径相对于当前工作目录。也可从工程目录调用 `python <技能绝对路径>/scripts/build.py ...`。Python 3.9+，标准库，无网络依赖。工具默认拒绝覆盖，确实要更新自己生成的文件时先确认原件可恢复，再加 `--force`。技能目录本身不能作输出位置。

| 命令 | 用途 |
| --- | --- |
| `python scripts/build.py listen --out ../listen.html` | 一页试听全部音乐与音效，可单听、换歌、分轨调音量和模拟一局。 |
| `python scripts/build.py game --mode relay --out ../demo.html` | 生成时机跳跃。也可用 `--mode dash` 换道或 `--mode sort` 配对。可选 `--title`、`--track`、`--egg` 和 `--frog`，图片选 PNG / WebP。 |
| `python scripts/build.py web --track pond --out ../naiwa-audio.js` | 浏览器版，内嵌所选 MP3。作为普通本地脚本引入，单文件交付时把脚本文本直接放入 script 元素。 |
| `python scripts/build.py dy --track disco --out ../project` | 给小站工程添加 `naiwa-audio.js` 和 `sound/naiwa/*.mp3`。按现有构建流程纳入包内，确认根路径正确。 |
| `python scripts/check.py` | 检查曲库、音频资源与导出脚本。环境有 FFmpeg、FFprobe 时追加解码、声道、采样率、时长和峰值检查。 |

三条配乐的 ID 是 `hop`、`disco`、`pond`。网页与小站模块默认选一首配乐和 19 种普通音效。按需添加 `--effects launch,plop,combo1,combo2,combo3,combo4,shield,warning,block,win,fail`，只写出这些音效。调用 `combo()` 时保留四个档位。

## 奶蛙模型工坊

三个游戏默认内嵌同一份[暖黄奶蛙图集](../assets/frog-poses.webp)，SHA-256 为 `a89d36c98f1dd26edf91a817316785781bd34e0feb10595f8420268de0b30d3f`。从仓库下载后，直接打开游戏 HTML 即可。只有查看三维原模或导出新动作时才需要下方的模型工坊。

```sh
python scripts/model.py --out ../model.html
python scripts/model.py --pink ../pink.glb --out ../personal-model.html
python scripts/build.py game --mode relay --poses ../frog-poses.webp --out ../local.html
python scripts/build.py game --mode dash --bgm ../music.mp3 --out ../music-game.html
python scripts/build.py game --mode sort --no-voice --poses assets/frog-poses.webp --out ../public.html
```

选择[普通奶粉](https://naiwahub.com/zh/assets?character=pink&view=model)的原始粉色 GLB，5,717,996 字节，SHA-256 为 `5677d298601df1b5e6643940a1d528370c6109c823f5c45d13c62051eae349fb`。不用该站黄色模型。打开[模型工坊模板](../assets/studio.html)前先用 [model.py](../scripts/model.py) 构建。默认页面只含代码。`--pink` 会将本机模型内嵌到输出，注意分发范围。

- [模型脚本](../assets/model.js) 将身体主色从 `#E997A6` 调到 `#FFD553`，按两条原始渐变重算交界处的颜色。肚皮 `#DFD2C3`，指尖与脚掌 `#554E46`，眼睛和嘴的材质不改。站姿 GLB 有 208,218 个三角面，保持顶点、法线、UV 和索引。它不含骨骼动画。
- 站姿、挥手、起跳、换道、抱蛋与爆笑可旋转查看。预览用网格变形和分开控制的手臂，保留源模型的手指。用支持 WebGL 2 的 Chrome 或 Edge 导出动作。图集 6 列 8 行、每帧 384 × 384，整体 2304 × 3072，透明 WebP。游戏按事件选帧，脚底保持同一基线，游戏运行不要求每帧渲染模型。
- `game` 优先使用 `--poses` 指定的图集。没有指定路径时，先查看 `assets/local/frog-poses.webp`，再使用仓库的 `assets/frog-poses.webp`。缺少图集时构建会提示恢复文件。`--frog` 指定单张静态图，`--no-model` 改用手绘造型并提供手动导入按钮。三项互斥。
- [素材站条款](https://naiwahub.com/zh/terms)没有给出统一的第三方素材再分发许可。游戏使用手调改色后渲染的动作图集，仓库未附原始 GLB、源贴图或个人录音。素材权利归各自权利人，代码许可证不额外授权这些素材。

## 音乐和笑声分开导入

游戏开始页和结算页的「换配乐」只读取本地文件。选择后试听，开始游戏后同一曲目循环。恢复内置或刷新即可解除。「换笑声」只处理角色音效。换曲不会取代爆笑，结算时仍先停配乐。

网页导入适合 1 秒至 8 分钟、24 MB 以内的单声道或立体声音频。常用格式为 MP3、WAV、M4A，实际取决于浏览器解码器。`game --bgm` 用 FFmpeg 预处理本地音乐，不与 `--track` 同用。它会将音乐写入游戏，`--no-voice` 只控制笑声，不能移除显式导入的配乐。

## 处理原声

- 试听台和示例都带[导入窗口](../assets/voice.html)。未内嵌录音时，主动选择「载入片单原声」会从 GitHub 官方 API 或原文件地址读取指定的非音乐短片，核对 SHA-256，只在当前页面解码。网络、校验或浏览器解码失败时选「选择本地文件」，支持浏览器能解码的 MP3、WAV、M4A 等。不会上传文件。页面刷新后清除本次导入。
- 要让本地项目断网也能直接播放，给任一构建命令加 `--voice ../laugh.wav`。用自己有权使用的干净笑声，输入不超过 16 MB。预处理读取最初 30 秒，跳过开头静音，再保留最多 15 秒，绝不变速变调。素材太短时按实际长度截取。请勿把背景歌曲和其他声音混进角色音效。
- 多次复用时执行 `python scripts/voice.py ../laugh.wav --out ../my-voice`，然后用 `--voice ../my-voice`。只在预处理单个源文件时需要 FFmpeg。保留整个原声目录和校验清单。仅本机常用时可将准备好的目录放在 `assets/local/`，后续构建自动使用。显式传 `--voice` 优先于本机默认目录。公共版不附带个人录音。
- 原声包只含结算用的 `laugh` 和试听用的 `full`。使用 `--effects` 后也要显式选中所需的角色 ID。连续命中只用 `audio.combo(chain)`。在结算事件暂停音乐，间隔约 0.64 秒后确认仍在结算页，再调用 `audio.sfx('laugh')`。浏览器自定义入口可在点击时解锁后调用 `await audio.loadVoice(await file.arrayBuffer())`，再检查 `audio.bank.effects.laugh`。小站用构建期素材，不用网页载入窗口。
- 重新生成三个公开示例时用 `--no-voice --poses assets/frog-poses.webp`，其他声音输出用 `--no-voice`，向全新目录导出，检查 `audio.bank` 和打包清单。旧目录中的嵌入式 HTML 和 MP3 不会自动清空。短片许可另行核实，不能用代码许可证覆盖网络声音。

示例由[页面骨架](../assets/game.html)、[奶蛙和奶蛋](../assets/actors.js)、[场景](../assets/draw.js)、[跳跃](../assets/modes/relay.js)、[换道](../assets/modes/dash.js)、[配对](../assets/modes/sort.js) 和声音模块拼成。调整机制时复制源文件，在副本里改动并重新构建。三个模板共用同一套操作和声音生命周期。

`hero(x, ground, height, pose)` 画主角奶蛙和护盾。用 `pondCast('egg', x, ground, height, pose)` 画奶蛋。两者的横坐标都在角色正中，纵坐标取脚底或蛋底。动作参数 `lift`、`wave`、`fold` 从 0 到 1 分别控制起跳、挥手、合抱。卡牌的 `still` 是姿势缓存名，不同造型应使用不同名字。传入静态 `--frog` 或 `--egg` 时保留落点、缩放和转角，图片本身不做关节动画。

## 网页端

参照 [MDN 网页游戏音频指南](https://developer.mozilla.org/en-US/docs/Games/Techniques/Audio_for_Web_Games) 和 [分轨音量建议](https://gameaccessibilityguidelines.com/provide-separate-volume-controls-or-mutes-for-effects-speech-and-background-music/)。在用户实际按下的回调里直接调用 `play()`，不要先等待网络或切换场景。默认运行可断网，只有玩家主动载入片单原声才会访问 GitHub。示例播放器预置音乐 0.46、音效 0.78。新项目换独立的存储键。

```js
// 在 naiwa-audio.js 加载后执行一次
let levels = {}
try { levels = JSON.parse(localStorage.getItem('my-pond.audio')) || {} } catch {}
const audio = createNaiwaAudio({
  ...levels,
  onMix(mix) { try { localStorage.setItem('my-pond.audio', JSON.stringify(mix)) } catch {} },
  onError(id, error) { console.warn('请检查音频', id, error) }
})
function startOrRetry() {
  audio.reset()                 // 停掉上一局短音，保留伴奏和笑声冷却
  audio.play()                  // 由点击或按键直接调用
  audio.sfx('launch')
}
function land(chain) {
  if (chain > 0) audio.combo(chain)
  else audio.sfx('plop')
}
function shieldTick(before, after) {
  if (after <= 0) return
  if ([0.84, 0.42].some(t => before > t && after <= t)) audio.sfx('warning')
}
```

- 网页模块自动监听可见性和页面离开、返回。游戏层也要停模拟、清输入和重置上一帧时间。若返回需用户确认，进入后台时另调用 `audio.pause()`，继续按钮调用 `audio.resume()`。不要在绘制循环反复调用播放。
- `audio.unlock()` 只在首次手势或恢复时调用。已选音乐用 `audio.play()` 播放，换曲用 `audio.play('pond')`，前提是导出时已包含该曲。重复调用同一首不重头播放。`audio.pauseMusic()` 仅停音乐，`play()` 从原位置继续。音乐暂停不更改静音偏好。
- `audio.sfx(id)` 接受已接入事件，冷却、静音、缺音源或被中断时返回 false。返回 true 只代表已排队，不能证明扬声器出声。首次只听音效时先解锁。`audio.combo(n)` 用连续命中序号选 1 到 4 档。
- `audio.setMix('music', 0)`、`audio.setMix('fx', 0)` 分别静音。传 0 到 1 之间的值恢复音量。`audio.status()` 用于观察曲名、音量、位置、暂停原因合并结果、活动声部数和暂降状态。存档只存用户选择，不存临时让位值。
- `audio.stop()` 结束播放并归零。`audio.dispose()` 解绑和销毁，离开整个游戏时调用一次。重新开局用 `reset()`。声音不可用时保留画面与输入，明确提示故障并修到可响才交付。

## 抖音小站

以本机最新 `douyin-interact-bridge-skill` 的容器、资源规范和当前项目的 `.dy/dy.d.ts` 为准。以下模块用于支持 `dy.createInnerAudioContext()` 的工程。导出后由入口模块导入，Feed 与详情共用同一个实例。默认相对工程根的包内路径，资源另有根目录时一并改路径和构建映射。

```js
import {createNaiwaAudio} from './naiwa-audio.js'
const audio = createNaiwaAudio({host: dy})
// 在已确认可见的 Feed 首次展示时
audio.play()
// 点按触发动作时解锁可能被浏览器拦截的声音
function onLaunch() { audio.unlock(); audio.sfx('launch') }
```

- 遵循宿主的音乐开关和可见性规则。框架已提供的音乐控件不要再造一套。区分业务暂停、来电和后台，恢复时只能解除对应原因。模块监听 `onLifecycleChange`、可用的 `onAudioInterruptionBegin/End`。若宿主生命周期由工程中心转发，使用 `visible(bool)` 和 `interrupt(bool)` 对齐，保证同一状态来源一致。逻辑暂停由游戏负责。
- 仅使用包内预制 MP3。配乐 44.1 kHz、立体声 128 kbps，普通音效 44.1 kHz、单声道 96 kbps，另行导入的笑声为单声道 128 kbps。严禁把网页专用解码脚本、运行时音色合成、试听页、原始 WAV 或私有生成数据混进小站产物。
- 模块验证与完整工程验证分开。当前端别用对应命令，在实际模拟器核对 Feed、详情、点按、返回、音频与进度，再核对被测包和交付包是否一致。移动端与电脑端分开检查。模拟宿主单测不能写成真机或平台验收。

## 验收矩阵

| 测什么 | 操作与通过依据 |
| --- | --- |
| 首次操作与重开 | 从全新会话点击或按键。音乐开始，动作音同步。持续按住不会拉出一串重复音，连重开三次始终只有一条音乐。 |
| 事件正确 | 真实达成一次主要动作、成功、失败或过关，命中和擦过要可区分。每种重要事件有视觉提示，音效触发次数与事件相符。 |
| 混音 | 单听和混听。至少经过一个完整循环，接缝无明显爆音、断拍或突变。快速连击不过载，预警时伴奏暂降，三个示例在结算时停下配乐，重开后继续。必要时采集实际输出总线测峰值。 |
| 静音与异常 | 分别关闭音乐和音效，重开或刷新确认记忆。全部静音仍可完成核心目标。模拟缺失文件或拒绝解码，排查错误路径，不能把有报错的版本当成通过。 |
| 前后台 | 进行中切后台、手动暂停后切后台、来电与隐藏重叠。返回没有叠音，手动暂停不能被自动解除，恢复不突跳，结算音不会跨局。 |
| 输入与屏幕 | 窄手机和桌面实际操作。检查按钮无遮挡、画面完整、键盘和触摸一致。可用浏览器自动化测状态和声音总线，并另列实际手机扬声器、宿主真机等尚未实测项目。 |

实测结果与原始资料分开保存。只做语法检查、读取 MP3、看到进度条前进，都不能代替一次有声运行。
