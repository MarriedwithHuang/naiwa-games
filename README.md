# 奶蛙奶蛋小游戏工坊

一套可以直接试玩的 Codex Skill。帮奶蛋跳荷叶、换道躲刺球，或者在荷塘里找出成对的伙伴。用手机点按，电脑上也能用鼠标和键盘。

**[下载整个工坊 ZIP](https://github.com/MarriedwithHuang/naiwa-games/archive/refs/heads/main.zip)**，解压后打开 [examples](examples) 里的 HTML。三款游戏和试听台可以单独复制，打开就能玩，不需要启动服务器。

| 荷叶接力 | 左右开溜 | 荷塘配对 |
| :---: | :---: | :---: |
| <img width="226" src="docs/relay.png" alt="荷叶接力的游戏画面"> | <img width="226" src="docs/dash.png" alt="奶蛋换道避开刺球"> | <img width="226" src="docs/sort.png" alt="翻牌寻找相同伙伴"> |
| 准备好后轻点跳到下一片荷叶 | 点一下换道，也可用左右键 | 翻两张牌，用记忆找到六对 |
| [relay.html](examples/relay.html) | [dash.html](examples/dash.html) | [sort.html](examples/sort.html) |

## 奶龙、奶蛋与奶蛙的原型图

**[浏览 18 张原图的索引](skills/naiwa-games/references/characters.md)**，也可以下载工坊 ZIP，解压后双击 `skills/naiwa-games/references/characters.html`。点击「从来源载入图片」，即可并排对照角色、切换角度、放大和检查透明边缘。大图先显示小幅预览，点图后载入原尺寸。点击「选择本地原图」可离线核对已有文件，图片不会上传。

| 角色 | 参考图 | 原始尺寸 |
| --- | --- | --- |
| [奶龙](https://www.nailoong.com/ipStar/Nailong/) | 第七印象的站姿、趴姿、表情与合照，共 7 张 | 正面单体 500 × 500，笑脸合照 1824 × 1026 |
| [奶蛋](https://naiwahub.com/zh/assets?character=egg) | 原型取景、正、侧、背面和三视图，共 5 张 | 透明 PNG 各 1024 × 1024，三视图 2640 × 1042 |
| [奶蛙](https://naiwahub.com/zh/assets?character=frog) | [双手抱肚](https://milkyfrog.com/)、原型取景、正、侧、背面和三视图，共 6 张 | 抱肚 512 × 512，三张全身图各 1024 × 1024 |

公开版保存图源、原始尺寸和 SHA-256。外部角色图仅供对照，未打包进仓库或游戏。

## 听到那条爆笑

工坊里的「奶龙爆笑」对应片单源文件《奶蛙爆笑.mp4》。打开 `examples/listen.html`，点「载入原声」。在游戏开始或结算时，也能点「载入爆笑原声」。

- **载入片单原声** 会在你点击后从 GitHub 读取[有声片单这条短片的源文件](https://naiwahub.com/zh/memes/ghn-naiwa-universe-16da121cfe57)，核对文件指纹，在当前页面解码。试听台可以听完整爆笑（约 11.49 秒）和同一条录音的结算片段（4.06 秒）。连击和配对只响操作音。
- **选择本地文件** 可以在断网时导入你有权使用的笑声。录音留在当前页面，刷新后清除。遇到网络或解码问题，优先试试本地 MP3、WAV。
- **一局连听** 从鸟鸣、敲壳开始，经过起跳、连击和落空，最后响起爆笑。音乐和音效可以分别开关。

公开包内置 **3 首原创循环配乐、19 个动作与环境音效**。它们可以离线播放。未载入角色录音时不会出现替配的笑声。原声来自外部社区素材，未随仓库分发。

<img src="docs/listen.png" width="820" alt="试听台可以分别试听笑声、配乐和游戏音效">

## 安装 Skill

把 [skills/naiwa-games](skills/naiwa-games) 整个目录复制到 `~/.codex/skills/naiwa-games`。Windows 对应 `%USERPROFILE%\.codex\skills\naiwa-games`。已有同名技能时先备份，保留自己的录音与改动。新开会话后可以这样使用。

> 用 $naiwa-games 做一款奶蛋传递小游戏。点一下把蛋抛给移动的奶蛙，三连击给出连击提示，失手时先停下音乐，再触发奶蛙爆笑。先给我一个手机和电脑都能玩的版本。

> 用 $naiwa-games 对照奶龙和奶蛋的原型图，给我单体、合照和三视图的原始尺寸与来源。

## 构建自己的版本

在仓库根目录使用 Python 3.9 或更新版本。默认构建只用标准库。下面每条命令可以单独运行。

```sh
python skills/naiwa-games/scripts/build.py game --mode relay --out build/play.html
python skills/naiwa-games/scripts/build.py listen --out build/listen.html
python skills/naiwa-games/scripts/build.py web --track pond --out build/naiwa-audio.js
python skills/naiwa-games/scripts/build.py dy --track disco --out build/dy
python skills/naiwa-games/scripts/check.py
```

用 `--mode dash` 或 `--mode sort` 切换示例。用 `--egg`、`--frog` 指定自己的透明 PNG 或 WebP。小站命令生成音频模块和包内 MP3，需接入自己的小站工程。

### 把本地笑声放进离线试玩版

以下示例假设你有一段可用于项目的 `laugh.wav`。处理单个录音需安装 FFmpeg。同一段爆笑录音用于完整试听和结算，保留音高和速度。

```sh
python skills/naiwa-games/scripts/build.py game --mode dash --voice laugh.wav --out build/local.html
```

修改后要分享时，先确认素材许可。用 `--no-voice` 可跳过本地录音，建议导出到新目录。更多用法见[原声与音频接入](skills/naiwa-games/references/integration.md)、[选曲和触发时机](skills/naiwa-games/references/sound.md)及[玩法设计](skills/naiwa-games/references/gameplay.md)。

## 素材与许可

示例用原创围巾蛋和耳机蛙作测试造型。游戏配乐与常规音效由 Sound 原创生成和后期编辑。外部笑声参考 [NaiWa-Universe 中的源文件](https://github.com/WencueCryforme/NaiWa-Universe/blob/b717bc9980922b649815f4626c2f2b7949172d70/dist/video/奶蛙爆笑合集/奶蛙爆笑.mp4)，[收录站](https://naiwahub.com/zh/terms)未确认第三方录音的再分发许可。使用外部素材前请自行核实相应用途的权利。

仓库按 [MITNC-1.1 · MIT + No Capture](LICENSE) 公开源码。该许可证包含适用对象与用途限制。它不为外部角色形象、录音或自行导入的素材授予许可。
