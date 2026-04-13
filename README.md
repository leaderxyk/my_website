# GPS 导航页

一个静态导航页项目，包含多主题切换、搜索与 AI 入口、天气预报模块、生日页等功能。

## 本地预览

直接双击 `index.html` 即可打开，或使用任意静态服务器进行预览。

## 发布到 GitHub Pages（项目仓库）

以下步骤适用于仓库地址形式：`https://github.com/<username>/<repo>.git`。

1. 创建项目仓库（例如 `GPS`）。
2. 在项目目录执行：

```bash
git add .
git commit -m "feat: add themes and weather widget"
git remote add origin https://github.com/<username>/<repo>.git
git push -u origin main
```

3. 打开 GitHub 仓库设置：
   - `Settings` -> `Pages`
   - `Build and deployment` 选择 `Deploy from a branch`
   - Branch 选择 `main`，目录选择 `/ (root)`
4. 等待发布完成后访问：

`https://<username>.github.io/<repo>/`

## 功能说明

- 主题：浅紫、白、浅蓝、浅粉、深色（自动持久化）。
- 天气：Open-Meteo 接口，自动定位，失败时回落默认城市，带本地缓存。
- 搜索：多搜索引擎切换，AI 助手快捷提问。
