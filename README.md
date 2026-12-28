# 奶蛙奶蛋小游戏工坊

三款以奶蛙为主角的小游戏，附带生成它们的 Codex Skill。带奶蛙跳上荷叶找奶蛋，换道接住掉下来的奶蛋，或翻牌找出动作相同的两只奶蛙。手机可以点按，电脑可以用鼠标和键盘。

**[下载整个工坊 ZIP](https://github.com/MarriedwithHuang/naiwa-games/archive/refs/heads/main.zip)**，解压后打开 [examples](examples) 里的 HTML。三个游戏文件都内嵌了手调暖黄奶蛙的 48 帧动作。任选一个 HTML 单独复制到本地，断网打开就能玩，无需导入模型或启动服务器。

| 荷叶接力 | 左右开溜 | 荷塘配对 |
| :---: | :---: | :---: |
| <img width="226" src="docs/relay.png" alt="奶蛙和奶蛋站在荷叶上"> | <img width="226" src="docs/dash.png" alt="奶蛙换道接蛋，避开刺球"> | <img width="226" src="docs/sort.png" alt="翻牌配对奶蛙的六种动作"> |
| 荷叶转黄时点一下或按空格起跳 | 点一下或按左右键换道，接住奶蛋 | 55 秒内找齐六对奶蛙 |
| [relay.html](examples/relay.html) | [dash.html](examples/dash.html) | [sort.html](examples/sort.html) |

## 奶蛙的造型和动作

三个示例直接读取[暖黄动作图集](skills/naiwa-games/assets/frog-poses.webp)。起跳时奶蛙张开双臂，接到奶蛋时把它抱住，配对牌上有六种不同的动作。图集由粉色模型改色后渲染，游戏运行不依赖 WebGL。

### 可选的模型工坊

想查看模型细节或自己导出动作时，可用独立的模型工坊。

1. 从[普通奶粉的模型页](https://naiwahub.com/zh/assets?character=pink&view=model)辨认 `pink.glb`。本预设只接受这一版粉色基模。网页上的黄色模型、黄色角色 PNG 和录屏截图都不作为游戏模型输入。
2. 在允许使用该文件的前提下，打开 [模型工坊](examples/model.html)，点「选择粉色 GLB」。拖动模型，切换「暖黄 / 原粉」看正面、背面和指尖。转换在浏览器本地完成。
3. 选择「导出暖黄模型」得到站姿 GLB。选择「导出游戏动作」得到 48 帧透明 WebP。用 `--poses` 可将新导出的图集嵌入自己构建的游戏。

手动配色把 `#E997A6` 调为 `#FFD553`，保留奶油色肚皮、深色指尖与脚掌、绿眼和原始网格。模型工坊的 3D 预览和导出需要 WebGL 2。仓库附带游戏动作图集，原始 GLB 和原始材质贴图未打包。

## 奶蛙和奶蛋的原型图

**[浏览 10 张原图](skills/naiwa-games/references/characters.md)**。图册只收录下列两个 Naiwa Hub 角色，打开后先看到奶蛙正面全身。每个角色都有正面、侧面、背面、三视图和原型取景。

| 角色 | 辨认要点 | 透明 PNG | 三视图 |
| --- | --- | --- | --- |
| [奶蛙](https://naiwahub.com/zh/assets?character=frog) | 小头、浅肚皮、深色指尖，长腿向外分开 | 1024 × 1024 | 1884 × 1042 |
| [奶蛋](https://naiwahub.com/zh/assets?character=egg) | 金黄色蛋形，绿眼和小嘴，没有外露手脚 | 1024 × 1024 | 2640 × 1042 |

下载工坊 ZIP，解压后双击 `skills/naiwa-games/references/characters.html`。点击「从来源载入图片」后可并排对照两个角色，点图片放大。点击「选择本地原图」可离线核对已有图片，文件不会上传。

图册保存参考图来源、原始尺寸和 SHA-256。十张角色原图只供对照，与游戏使用的动作图集分开。

## 听到那条爆笑

奶蛙的爆笑来自片单源文件《奶蛙爆笑.mp4》。打开 `examples/listen.html`，点「载入原声」。在游戏开始或结算时，也能点「载入爆笑原声」。

- **载入片单原声** 会在你点击后从 GitHub 读取[有声片单这条短片的源文件](https://naiwahub.com/zh/memes/ghn-naiwa-universe-16da121cfe57)，核对文件指纹，在当前页面解码。试听台可以听完整爆笑（约 11.49 秒）和同一条录音的结算片段（4.06 秒）。连击和配对只响操作音。
- **选择本地文件** 可以在断网时导入你有权使用的笑声。录音留在当前页面，刷新后清除。遇到网络或解码问题，优先试试本地 MP3、WAV。
- **一局连听** 从鸟鸣、敲壳开始，经过起跳、连击和落空，最后响起爆笑。音乐和音效可以分别开关。

公开包内置 **3 首原创循环配乐、19 个动作与环境音效**。它们可以离线播放。未载入角色录音时不会出现替配的笑声。原声来自外部社区素材，未随仓库分发。

<img src="docs/listen.png" width="820" alt="试听台可以分别试听笑声、配乐和游戏音效">

## 选择游戏配乐

三款示例的开始页和结算页都有「换配乐」。选本地音频可以先试听，下一局循环播放，结算时停下。选「恢复内置」可换回原来的曲子。导入只在当前页面生效。

PVZ 风格的《东南苦行山》是[配乐检索线索](skills/naiwa-games/references/sound.md)。公开包未收录这首曲子。需要导出自带音乐的离线版本时，可在有权使用本地音乐的前提下给 `game` 添加 `--bgm music.mp3`。

## 安装 Skill

把 [skills/naiwa-games](skills/naiwa-games) 整个目录复制到 `~/.codex/skills/naiwa-games`。Windows 对应 `%USERPROFILE%\.codex\skills\naiwa-games`。已有同名技能时先备份，保留自己的录音与改动。新开会话后可以这样使用。

> 用 $naiwa-games 做一款奶蛙接奶蛋的小游戏。点一下让奶蛙换道，连着接住三个就给出连击提示，失手时先停下音乐，再触发奶蛙爆笑。先给我一个手机和电脑都能玩的版本。

> 用 $naiwa-games 对照奶蛙和奶蛋的原型图，给我正面、侧面、背面和三视图的原始尺寸与来源。

## 构建自己的版本

在仓库根目录使用 Python 3.9 或更新版本。默认构建只用标准库。下面每条命令可以单独运行。

```sh
python skills/naiwa-games/scripts/build.py game --mode relay --out build/play.html
python skills/naiwa-games/scripts/model.py --out build/model.html
python skills/naiwa-games/scripts/build.py listen --out build/listen.html
python skills/naiwa-games/scripts/build.py web --track pond --out build/naiwa-audio.js
python skills/naiwa-games/scripts/build.py dy --track disco --out build/dy
python skills/naiwa-games/scripts/check.py
```

用 `--mode dash` 或 `--mode sort` 切换示例。默认造型会随起跳、接蛋和结算改变动作。配对牌有挥手、抱蛋、摘星、玩水、戴花和晚安六种图案。用 `--egg`、`--frog` 可换成自己的透明 PNG 或 WebP。静态图会跟随角色移动，但不会单独动手脚。小站命令生成音频模块和包内 MP3，需接入自己的小站工程。

### 把本地笑声放进离线试玩版

以下示例假设你有一段可用于项目的 `laugh.wav`。处理单个录音需安装 FFmpeg。同一段爆笑录音用于完整试听和结算，保留音高和速度。

```sh
python skills/naiwa-games/scripts/build.py game --mode dash --voice laugh.wav --out build/local.html
```

重新构建仓库示例时，加 `--no-voice` 跳过个人录音。若本机放有自定义动作图集，另加 `--poses skills/naiwa-games/assets/frog-poses.webp` 指定仓库图集。仅在需要手绘造型和手动导入入口时使用 `--no-model`。更多用法见[原声与音频接入](skills/naiwa-games/references/integration.md)、[选曲和触发时机](skills/naiwa-games/references/sound.md)及[玩法设计](skills/naiwa-games/references/gameplay.md)。

## 素材与许可

三款示例共用 [Canvas 角色绘制](skills/naiwa-games/assets/actors.js) 和[可选模型工具](skills/naiwa-games/assets/model.js)。运行游戏无须加载图册或视频。游戏配乐与常规音效由 Sound 原创生成和后期编辑。外部笑声参考 [NaiWa-Universe 中的源文件](https://github.com/WencueCryforme/NaiWa-Universe/blob/b717bc9980922b649815f4626c2f2b7949172d70/dist/video/奶蛙爆笑合集/奶蛙爆笑.mp4)，[收录站](https://naiwahub.com/zh/terms)未确认第三方录音的再分发许可。使用外部素材前请自行核实相应用途的权利。

暖黄奶蛙的动作图集和示例截图采用 [Naiwa Hub 的普通奶粉模型](https://naiwahub.com/zh/assets?character=pink&view=model)改色渲染，具体步骤和文件指纹见[模型工坊说明](skills/naiwa-games/references/integration.md)。使用这些素材时请核对[来源说明](https://naiwahub.com/zh/terms)。

仓库按 [MITNC-1.1 · MIT + No Capture](LICENSE) 公开源码。该许可证包含适用对象与用途限制，未对第三方模型、角色及其衍生图像、录音或自行导入的素材额外授予许可。
