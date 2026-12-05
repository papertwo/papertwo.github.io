---
title: 你好，世界
description: 第一篇示例文章，用来演示博客功能
pubDate: 2025-01-06
lang: zh
tags: [astro, 个人站]
collection:
  name: 博客搭建手记
  slug: build-a-blog
  order: 1
---

欢迎来到我的博客！这是一篇用 Astro 内容集合写成的示例文章。

## 怎么写文章

在 `src/content/blog/zh/` 目录下新建一个 `.md` 文件即可，文件开头的 `frontmatter` 用于设置标题、日期、语言和标签：

```yaml
---
title: 我的第一篇文章
pubDate: 2025-02-01
lang: zh
tags: [随笔]
---
```

写完后保存，博客列表页会自动出现这篇文章，无需任何额外配置。

## 支持的语法

- **加粗**、*斜体*、`行内代码`
- 代码块
- 引用块：

> 好的个人主页，是用内容而不是样式打动人的。
