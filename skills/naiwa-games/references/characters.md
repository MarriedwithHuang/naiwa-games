# 奶蛙与奶蛋的原型图

角色以 Naiwa Hub 的[奶蛙资产页](https://naiwahub.com/zh/assets?character=frog)和[奶蛋资产页](https://naiwahub.com/zh/assets?character=egg)为准。奶蛙默认显示正面全身。点击下表的图名可直接打开高清原图。

下载后打开[角色原型图册](characters.html)。可以切换背景、放大查看和检查透明边缘。左右键切换同一角色的图片，按 Esc 关闭。公开版点「从来源载入图片」后才连接 Naiwa Hub。也可以离线选择本地原图，按文件内容校验。

正面、侧面、背面和三视图为图库的模型渲染。「原型取景」保留图库提供的对照角度。标有「预览」的图片点开后读取原图，下表记录原文件尺寸。

## 奶蛙 · Naiwa

奶黄色的梨形身体，头小、绿眼、浅肚皮，指尖深色。正面能看到长腿分开、脚趾贴地。切到侧面看向前突出的肚子。

| 原图 | 类型 | 原始像素 | 格式 | 本地文件名 | 来源 |
| --- | --- | --- | --- | --- | --- |
| [正面](https://naiwahub.com/brand/character-asset-files/523d6f2daf168f49b517cc053f2ed226745a9e26f3f6c90f985fec6d088dc780/front.png) | 全身单图 | 1024 × 1024 | 透明 PNG | `frog-front.png` | [Naiwa Hub](https://naiwahub.com/zh/assets?character=frog) |
| [侧面](https://naiwahub.com/brand/character-asset-files/be8d63e5d0a8bbcd4203cd7487640ae4342b10a535b558ab042ecdc9a243674a/side.png) | 全身单图 | 1024 × 1024 | 透明 PNG | `frog-side.png` | [Naiwa Hub](https://naiwahub.com/zh/assets?character=frog) |
| [背面](https://naiwahub.com/brand/character-asset-files/5a3d3f30e6d54fbf6bc38dbf306056be77cd109d489837d1f2e5b80b2fecff5e/back.png) | 全身单图 | 1024 × 1024 | 透明 PNG | `frog-back.png` | [Naiwa Hub](https://naiwahub.com/zh/assets?character=frog) |
| [三视图](https://naiwahub.com/brand/character-asset-files/d23909bfa805c4628620ea363f6986c503cb1dafd805724b8323004fdda1d80a/sheet.png) | 三视图合图 | 1884 × 1042 | PNG | `frog-sheet.png` | [Naiwa Hub](https://naiwahub.com/zh/assets?character=frog) |
| [原型取景](https://naiwahub.com/brand/character-asset-files/e0339022a9e222f553e20729a5db97ec74e56cc3b73b5442bc337d5735f7ac42/identity.webp) | 原型对照 | 421 × 700 | 透明 WEBP | `frog-identity.webp` | [Naiwa Hub](https://naiwahub.com/zh/assets?character=frog) |

## 奶蛋 · NaiDan

金黄蛋形，上窄下宽，绿眼靠近顶端，小嘴微翘，没有外露的手脚。用「原型取景」核对五官位置。侧面和背面由图库三维重建。

| 原图 | 类型 | 原始像素 | 格式 | 本地文件名 | 来源 |
| --- | --- | --- | --- | --- | --- |
| [正面](https://naiwahub.com/brand/character-asset-files/5002de0bef35e138514acef5c4e0454409448f00b06a0bcc4b0f5695b03f1b13/front.png) | 全身单图 | 1024 × 1024 | 透明 PNG | `egg-front.png` | [Naiwa Hub](https://naiwahub.com/zh/assets?character=egg) |
| [侧面](https://naiwahub.com/brand/character-asset-files/39696d7e98aeab5bdb54b2283c9552507138c1fd308259a7c4ebfb3a15a83f73/side.png) | 全身单图 | 1024 × 1024 | 透明 PNG | `egg-side.png` | [Naiwa Hub](https://naiwahub.com/zh/assets?character=egg) |
| [背面](https://naiwahub.com/brand/character-asset-files/19aa868aae5ea89382eab99aece9466bbcc2456721885eb38cd9f28d846ec3eb/back.png) | 全身单图 | 1024 × 1024 | 透明 PNG | `egg-back.png` | [Naiwa Hub](https://naiwahub.com/zh/assets?character=egg) |
| [三视图](https://naiwahub.com/brand/character-asset-files/1641151d761dfc89125985a8f6e472872aeb469576f1a058dfa32a95c8cb6117/sheet.png) | 三视图合图 | 2640 × 1042 | PNG | `egg-sheet.png` | [Naiwa Hub](https://naiwahub.com/zh/assets?character=egg) |
| [原型取景](https://naiwahub.com/brand/character-asset-files/3f5da378072834fe0b32956bb724812a6f52c14c5f5af21c86cb06b9d3c5b540/identity.webp) | 原型对照 | 618 × 700 | 透明 WEBP | `egg-identity.webp` | [Naiwa Hub](https://naiwahub.com/zh/assets?character=egg) |

## 核对与使用

- [原图清单](characters.json)记录每张图片的地址、尺寸、字节数和 SHA-256。可用 `python scripts/characters.py` 在技能目录列出全部原图。遇到来源失效或尺寸变化时，回到相应的来源页核对，不要把缩略图当原图。
- 若本机有对应的整套原图，可在技能目录执行 `python scripts/characters.py --local ../my-images --out ../my-gallery.html`。脚本仅校验本地文件并生成带相对路径的新图册。移动图册时请保持图片目录相对位置不变。
- 图片仅供查阅对照。请查看 [Naiwa Hub 使用说明](https://naiwahub.com/zh/terms)并核实素材许可。工坊代码许可不覆盖第三方形象，公开仓库不含原图。
- 需要辨认声音时见[爆笑原声](sound.md)。需要游戏示例时见[角色与玩法](gameplay.md)。
