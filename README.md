# CubeFlow

三阶魔方学习和训练工具，适用于 Android、Windows 和浏览器。作者 [YunShuiLe](https://github.com/YunShuiLe)。

[下载最新版本](https://github.com/YunShuiLe/CubeFlow/releases/latest) · [使用说明](docs/使用说明.txt) · [构建与验证](构建与验证.md)

![CubeFlow 公式库与指法演示](docs/library.png)

## 选择版本

| 平台 | 文件 | 使用方法 |
| --- | --- | --- |
| Android 8.0 及以上 | [CubeFlow.apk](https://github.com/YunShuiLe/CubeFlow/releases/latest/download/CubeFlow.apk) | 安装后可离线使用。旧版用户可以直接更新 |
| Windows x64 | [CubeFlow.exe](https://github.com/YunShuiLe/CubeFlow/releases/latest/download/CubeFlow.exe) | 单文件运行，需要 Microsoft Edge WebView2 运行环境 |
| 浏览器 | [CubeFlow.html](https://github.com/YunShuiLe/CubeFlow/releases/latest/download/CubeFlow.html) | 保存到本地后打开，蓝牙功能取决于浏览器支持 |

## 练习功能

- 按分类、步数、手法和掌握情况筛选。内置 20 套公式，共 6,231 个条目，包含 F2L、OLL、PLL 和 472 个 ZBLL 案例。不同体系的条目可能重叠。
- 查看公式用途，拖动 3D 魔方，逐步学习用哪根手指拨动哪一层。手法建议由程序生成，可比较主公式和备选解法。
- 设置每日练习范围和目标，按自评结果安排复习。
- 整颗还原和各条公式分别计时，统计 Ao5、Ao12、总平均和最佳单次。
- 练习记录保存在当前设备，跨设备迁移可在偏好设置里导出和导入 JSON 备份。

## 智能魔方

选择「智能魔方」，唤醒魔方并连接。黄顶绿前握持，按箭头打乱。完成后有 15 秒观察时间，提前转动会立即开表。没有智能魔方时可选择「试用模拟转动」。

| 引导打乱 | 转错纠正 | 观察倒计时 |
| --- | --- | --- |
| ![引导打乱](docs/scramble.png) | ![纠正](docs/correct.png) | ![观察](docs/inspect.png) |

已接入部分 GAN、奇艺和魔域文化三阶协议。部分魔域 MHC 设备需要先确认实物已还原。蓝牙流程经过模拟测试，实体设备兼容性和延迟仍需逐款验证。

## 从源码运行

使用 Node.js 24 和 npm，在项目根目录执行以下命令。

```sh
npm ci
npm run build
```

用浏览器打开生成的 `CubeFlow.html`。`npm test` 使用本机 Microsoft Edge 运行测试。Windows 和 Android 打包依赖见[构建说明](构建与验证.md)。

## 资料与致谢

公式数据来自 [Alg Trainer](https://github.com/tao-yu/Alg-Trainer)，图标来自 [Lucide](https://lucide.dev/)。蓝牙连接使用 [BTCube Web](https://github.com/simonkellly/btcube-web)，打乱路径计算使用 [cubejs](https://github.com/ldez/cubejs)。第三方许可和参考资料见[致谢文件](docs/notices.txt)或应用内「偏好设置 → 快捷键与数据来源」。

