# 个人主页（Astro + GitHub Pages）

一套低预算、稳定、适合个人开发者的个人 profile 网站：**个人简介 + 项目展示 + 博客 + 简历**，**中英双语**，托管在 GitHub Pages 上 **免费**（含 HTTPS）。唯一可选开销是自定义域名（约 ¥75/年，也可以先用免费的 `你的名字.github.io`）。

## 快速开始（本地预览）

```bash
npm install
npm run dev        # 打开 http://localhost:4321
```

## 目录结构

```
.
├── astro.config.mjs            # 站点配置（site / base / 双语路由）
├── .github/workflows/deploy.yml # 推送到 main 自动部署
├── src/
│   ├── pages/                  # 页面：/ 、/blog、/cv，en/ 下是英文版
│   │   ├── index.astro         #   中文首页（简介 + 项目）
│   │   ├── blog.astro          #   中文博客列表
│   │   ├── blog/[slug].astro   #   中文文章页
│   │   ├── cv.astro            #   中文简历页
│   │   └── en/                 #   英文版对应页面
│   ├── content/blog/           # 博客文章（Markdown）
│   │   ├── zh/*.md             #   中文文章
│   │   └── en/*.md             #   英文文章
│   ├── data/
│   │   ├── profile.ts          # ★ 个人资料 + 项目（改这里）
│   │   └── cv.ts               # ★ 简历数据（改这里）
│   ├── i18n/ui.ts              # 界面文案（中英字典，改这里）
│   ├── layouts/BaseLayout.astro
│   ├── components/             # Header / Footer / ProjectCard
│   └── styles/global.css       # 全局样式（浅色 + 自动深色）
└── public/                     # 静态资源
```

## 修改内容（三步上线）

1. **`src/data/profile.ts`** — 你的名字、简介、技能、项目、社交链接
2. **`src/data/cv.ts`** — 工作经历、教育背景（简历页可打印/导出 PDF）
3. **`src/i18n/ui.ts`** — 界面按钮等文案

写博客：在 `src/content/blog/zh/`（或 `en/`）下新建 `.md` 文件，头部写 frontmatter：

```yaml
---
title: 我的第一篇文章
pubDate: 2025-02-01
lang: zh
tags: [随笔]
---
```

保存后列表页自动出现，无需其他配置。

## 部署到 GitHub Pages（免费）

1. 在 GitHub 新建仓库，名字取 **`你的用户名.github.io`**（比如 `zhangsan.github.io`），可见性选 Public
2. 把本目录推上去：

   ```bash
   git init
   git add .
   git commit -m "init personal site"
   git branch -M main
   git remote add origin https://github.com/你的用户名/你的用户名.github.io.git
   git push -u origin main
   ```

3. 打开仓库 **Settings → Pages**，在 “Build and deployment” 的 **Source** 处选择 **GitHub Actions**（工作流已自带）
4. 等 Actions 跑完（约 1 分钟），访问 `https://你的用户名.github.io` 🎉

> 注意：若部署后样式/链接异常，检查 `astro.config.mjs` 里的 `site` 是否改成了你的地址；如果仓库名不是 `用户名.github.io`（例如 `my-site`），需要把 `base` 改成 `'/my-site'`。

## 以后想加自定义域名（可选）

1. 在 Cloudflare 或任意注册商买域名（`.com` 约 ¥75/年）
2. GitHub 仓库 **Settings → Pages → Custom domain** 填入你的域名
3. 在 DNS 加一条 CNAME 记录指向 `你的用户名.github.io`
4. 更新 `astro.config.mjs` 中的 `site`

## 成本

| 项目 | 费用 |
|---|---|
| 托管 + HTTPS + CDN | ¥0（GitHub Pages 免费） |
| 免费子域名 `用户名.github.io` | ¥0 |
| 自定义域名（可选） | 约 ¥75/年 |

## 技术栈

- [Astro](https://astro.build)（静态站点生成，构建后无 JS，加载飞快）
- 内容集合（Content Collections）管理博客
- 内置 i18n 路由：中文为默认语言，`/en` 为英文版
- 明暗主题切换按钮（右上角，选择会记住；默认跟随系统）
