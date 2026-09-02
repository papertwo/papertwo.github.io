export type Lang = 'zh' | 'en';

export interface LocalizedText {
  zh: string;
  en: string;
}

export interface Project {
  title: LocalizedText;
  description: LocalizedText;
  stack: string[];
  repo?: string;
  demo?: string;
}

export interface Social {
  label: string;
  url: string;
}

/**
 * 个人资料 —— 把这里的内容换成你自己的。
 * title/description 这类字段同时提供中英文，页面会自动按语言取用。
 */
export const profile = {
  name: '你的名字',
  nameEn: 'Your Name',
  avatarText: 'Y', // 头像占位字母（还没有头像图时显示）
  role: {
    zh: '全栈开发者 · 开源爱好者',
    en: 'Full-stack Developer · Open Source Enthusiast',
  },
  tagline: {
    zh: '热爱用代码解决问题，关注 Web 技术、性能优化与工程化实践。',
    en: 'I love solving problems with code — passionate about web tech, performance and engineering.',
  },
  about: {
    zh: '我是「你的名字」，一名热爱技术的开发者。X 年经验，主要方向是 Web 前后端与工程化；工作之外喜欢折腾开源项目、写技术博客，也乐于分享踩坑经验。',
    en: "I'm \"Your Name\", a developer who loves technology. X years of experience focused on web frontend/backend and engineering. Outside work I enjoy tinkering with open source, writing tech posts and sharing lessons learned.",
  },
  location: {
    zh: '中国 · 可远程',
    en: 'China · Remote-friendly',
  },
  email: 'you@example.com',
  socials: [
    { label: 'GitHub', url: 'https://github.com/yourname' },
    { label: 'X / Twitter', url: 'https://x.com/yourname' },
    { label: '掘金', url: 'https://juejin.cn/user/yourname' },
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/yourname' },
  ],
  skills: {
    zh: ['JavaScript / TypeScript', 'Vue / React', 'Node.js', 'Python', 'Go', 'Docker', 'PostgreSQL', 'Git / CI/CD'],
    en: ['JavaScript / TypeScript', 'Vue / React', 'Node.js', 'Python', 'Go', 'Docker', 'PostgreSQL', 'Git / CI/CD'],
  },
  projects: [
    {
      title: {
        zh: '示例项目 A',
        en: 'Sample Project A',
      },
      description: {
        zh: '一句话介绍这个项目：它解决什么问题，亮点是什么。',
        en: 'One-liner about this project: the problem it solves and its highlights.',
      },
      stack: ['TypeScript', 'Node.js', 'PostgreSQL'],
      repo: 'https://github.com/yourname/project-a',
      demo: 'https://example.com',
    },
    {
      title: {
        zh: '示例项目 B',
        en: 'Sample Project B',
      },
      description: {
        zh: '另一个项目的简介，可以提到用户量、Star 数或技术难点。',
        en: 'Another project intro — mention users, stars or interesting challenges.',
      },
      stack: ['React', 'Vite', 'Tailwind CSS'],
      repo: 'https://github.com/yourname/project-b',
    },
    {
      title: {
        zh: '示例项目 C',
        en: 'Sample Project C',
      },
      description: {
        zh: '第三个示例，纯前端或工具类项目都可以放这里。',
        en: 'Third sample — a frontend or tooling project fits here.',
      },
      stack: ['Python', 'FastAPI', 'Docker'],
      demo: 'https://example.com',
    },
  ],
};
