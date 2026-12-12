# 墨间素材与许可记录

## 外部美术与字体

| 本地文件 / 资源 | 来源 | 原始许可和改动 |
| --- | --- | --- |
| [Shibu.vrm](public/Shibu.vrm) | [VRoid Studio β · Sendagaya Shibu](https://github.com/madjin/vrm-samples/blob/master/vroid/beta/Sendagaya_Shibu.vrm) | 模型自身 VRM.meta.licenseName 为 CC0。缩小嵌入纹理及缩略图、使用调色板 PNG 重新编码，保留骨骼与元数据。运行时调整姿态、颜色、配件和着装。 |
| [Shino.vrm](public/Shino.vrm) | [VRoid Studio β · Sendagaya Shino](https://github.com/madjin/vrm-samples/blob/master/vroid/beta/Sendagaya_Shino.vrm) | 同上，独立核对该文件的 CC0 元数据。 |
| Anton Latin 400 | [Anton Project](https://github.com/googlefonts/AntonFont)，通过 @fontsource/anton 引入 | SIL OFL 1.1，未修改字体。 |
| 界面图标 | [Lucide](https://github.com/lucide-icons/lucide) | ISC，含源自 Feather 的 MIT 许可部分，调整大小、线宽和颜色。 |
| 公式与数学字体 | [KaTeX](https://github.com/KaTeX/KaTeX) | MIT，随依赖引入，未自行修改字体。 |

VRoid 样本逐个适用各自许可，参阅 [VRoid 官方说明](https://vroid.pixiv.help/hc/en-us/articles/4402614652569)与 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)。以上模型的许可不代表所有 VRoid 模型均可再分发。

## 项目内部素材

- [海湾窗景](public/bay.webp) 使用内置 imagegen 工具生成，转为 WebP，在场景中用作窗外全景、照片和笔记本电脑壁纸。生成提示词如下。
- 家具、书脊、木纹、织物、日历、灯光、粒子、耳机和衣袖由项目代码生成。站点图标为自绘 SVG。
- 三首短曲和三类环境声均通过 Web Audio 现场合成，不含商业歌曲或音频采样。
- 文档截图由 Playwright 在本项目中实拍，不含用户提供的参考图。测试所用条目不随应用预置。
- 第三方程序包的许可记录收录于 [THIRD_PARTY_NOTICES.txt](public/THIRD_PARTY_NOTICES.txt)。依赖的准确版本见 package-lock.json。

### 海湾窗景生成提示词

> Use case: illustration-story. Asset type: widescreen outdoor panorama skybox texture for a 3D anime game, 16:9. Primary request: exquisite Japanese anime painted background landscape of a tranquil hilly coastal Japanese city at a luminous golden pink sunset. Unobstructed view looking out above nearby tiled rooftops and utility poles, overhead wires sweeping from left across top, lush green foliage on edges, a distant rail bridge with a tiny cream and red train in the midground, bay with distant hazy mountains, huge towering beautiful salmon peach and gold lit summer cumulus cloud formations rising into a periwinkle and turquoise sky, a few small birds. Sun slightly right of center with dreamy bloom and glistening ocean, horizon at 60%. Detailed hand painted cel art, cinematic and nostalgic, violet blue shadows, crisp elegant linework. Fill entire frame, no borders, absolutely no interior, no window frame, no glass, no text, people, watermark or logo.
