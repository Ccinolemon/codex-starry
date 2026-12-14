# Codex Starry · 星空龙娘

Windows 版 Codex 的非官方动态主题。主聊天开始生成回复时，龙娘会闭眼沉思。停下输入约一分钟，她会托腮晃脚、侧身回眸，或伸个懒腰。

[下载 ZIP](https://github.com/Ccinolemon/codex-starry/archive/refs/heads/main.zip) · [25 秒动作演示](docs/demo.mp4) · [离线预览](#离线预览) · [调节亮度和动画](#调节亮度和动画)

![白发龙娘坐在悬崖边，远处是星空下的森林与古堡](Codex-Starry.png)

壁纸绘制在聊天窗口内，横竖屏会采用不同的裁切位置。切换到其他应用时，背景跟着 Codex 窗口走。启动脚本应用主题后退出，无需常驻皮肤管理器，也不改动 Codex 安装文件。

## 开始使用

已在 Windows 11、Microsoft Store 版 Codex（`OpenAI.Codex` 26.1209.5187.0）和 Node.js 22.17.1 下验证启动检查。其他客户端版本可能更改页面结构或禁用调试接口。

> [!IMPORTANT]
> 主题会以本机调试模式启动 Codex，并通过 Chrome DevTools Protocol（CDP）在主页面执行主题脚本。脚本会检查监听地址和进程归属。**本机调试端口会一直开放到 Codex 完全退出**，本机其他程序可能通过它读取或控制窗口。请只在可信的个人电脑上使用，不要转发端口。只想看效果可以使用离线预览。

1. 安装 [Node.js](https://nodejs.org/) 22.17 或更高版本，确保在终端中运行 `node -v` 能看到版本号。无需 `npm install`。
2. 下载并完整解压 ZIP，或运行 `git clone https://github.com/Ccinolemon/codex-starry.git`。保留目录结构。
3. 保存工作，在系统托盘右键 Codex 选择 **Exit**，再双击解压目录中的 **Start.cmd**。
4. 想从 Windows 搜索启动，可以为 `Start.cmd` 创建名为 **Codex 星空** 的快捷方式，按 Win + R 输入 `shell:programs`，把快捷方式放进打开的目录。

每次完全退出后，用 **Start.cmd** 或上述快捷方式启动。若页面刷新后壁纸消失，可再次运行脚本。主题只应用于匹配的主页面，托盘菜单和弹窗不参与动画。

**恢复原样**　从托盘完全退出 Codex，再从原版图标启动。要卸载时，删除项目目录和自行创建的快捷方式即可。若无需保留设置和日志，可一并删除 `%LOCALAPPDATA%\CodexStarry`。

## 离线预览

在项目目录运行以下命令，然后用浏览器打开生成的 `StarryNative/preview.html`。预览页可以手动触发思考和三种闲置动作，不启动 Codex，也不开调试端口。为便于看清动作，预览比实际主题更亮，闲置时间缩短至约 4 秒。

```sh
node StarryNative/theme.mjs preview
```

## 调节亮度和动画

首次启动后，按 Win + R 打开 `%LOCALAPPDATA%\CodexStarry`，新建或编辑 `preferences.json`，保存为 UTF-8。重新运行 **Start.cmd** 生效。

```json
{
  "level": 22,
  "motion": true
}
```

| 设置 | 说明 |
| --- | --- |
| `level` | 壁纸可见度，可选 8、14、18、22、26、32。数值越高，插画越明显，默认 22。 |
| `motion` | 默认 `true`。改为 `false` 只加载静态壁纸，适合希望降低资源占用的设备。 |

动画依据主聊天输入区可见的停止按钮判断生成状态，无需读取对话文本。系统开启“减少动态效果”时，角色和星光动画会隐藏。插画按 1672 × 941 坐标绘制，替换为构图不同的壁纸时，建议同时关闭动画。

## 故障排查

- **启动不了**　先检查 Node.js、商店版应用和素材是否齐全。在项目目录的 PowerShell 中运行下面的自检命令。若系统提示脚本签名或来源限制，请先审阅源码，遵循设备的安全策略。也可用 Git 克隆仓库。
- **没有加载主题**　确认已从托盘退出普通版 Codex。查看 `%LOCALAPPDATA%\CodexStarry\native.log` 的最新一条记录。若启动过程中报错，先从托盘退出以关闭可能已开启的调试端口。
- **壁纸存在但角色不动**　确认动画已打开、系统没有要求减少动态效果。可先用离线预览测试。客户端更新可能改变停止按钮的文字或页面结构。

```powershell
powershell.exe -NoProfile -STA -ExecutionPolicy RemoteSigned -File .\StarryNative\Open-Starry.ps1 -Check
```

## 开发与测试

| 文件 | 用途 |
| --- | --- |
| [Open-Starry.ps1](StarryNative/Open-Starry.ps1) | 定位应用、读取偏好、校验本机监听进程 |
| [theme.mjs](StarryNative/theme.mjs) | 构建离线预览、挂载主题、检查背景是否被遮挡 |
| [starry.css](StarryNative/starry.css) | 适配横竖屏、明暗主题和星光效果 |
| [dragon.mjs](StarryNative/dragon.mjs) | 控制眨眼、姿态切换、晃脚和输入中断 |

运行 `node --test` 检查素材尺寸、中文路径下的离线预览和端口参数。另有一组可选的 Edge 回归测试，逐帧抽查托腮晃脚切换至其他状态时腿部图层是否清空。需要 Python、Playwright 和本机 Microsoft Edge。

```sh
python -m pip install playwright
node StarryNative/theme.mjs preview
python test/poses.py
```

## 许可与致谢

- 项目源码使用 [MIT 许可证](LICENSE)。本机 CDP 连接及页面样式处理参考了 [HeiGe Codex Skin Studio](https://github.com/HeiGeAi/heige-codex-skin-studio)，保留了[上游许可声明](THIRD_PARTY_NOTICES.md)。
- 插画和动作帧由 AI 生成，角色造型参考 ZipZipPipe 的白发龙娘「GPT 娘」设计。演示视频由独立预览场景录制。代码许可不涵盖插画、视频、第三方角色或商标。
- 这是社区主题，与 OpenAI 或 Codex 官方无隶属关系。
