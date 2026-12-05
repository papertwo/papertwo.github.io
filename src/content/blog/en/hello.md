---
title: Hello, World
description: A sample post to demonstrate the blog feature
pubDate: 2025-01-06
lang: en
tags: [astro, personal-site]
collection:
  name: Building This Blog
  slug: build-a-blog
  order: 1
---

Welcome to my blog! This is a sample post written with Astro content collections.

## How to write posts

Create a new `.md` file under `src/content/blog/en/`. The `frontmatter` at the top of the file sets the title, date, language and tags:

```yaml
---
title: My First Post
pubDate: 2025-02-01
lang: en
tags: [notes]
---
```

Save the file and it automatically shows up on the blog index — no extra config needed.

## Supported syntax

- **bold**, *italic*, `inline code`
- code blocks
- blockquotes:

> A great personal site convinces with content, not decoration.
