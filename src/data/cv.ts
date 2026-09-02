import type { LocalizedText } from './profile';

export interface CvItem {
  role: LocalizedText;
  org: LocalizedText;
  period: string;
  bullets: LocalizedText[];
}

/**
 * 简历数据 —— 中英双语，页面会自动按语言取用。
 * 简历页右上角有「打印 / 导出 PDF」按钮。
 */
export const cv = {
  summary: {
    zh: 'X 年经验的 Web 开发者，擅长从 0 到 1 搭建产品，负责过多个中大型项目的前后端与性能优化。',
    en: 'A web developer with X years of experience, skilled at building products from 0 to 1 — worked on frontend, backend and performance for several mid-to-large projects.',
  },
  experience: [
    {
      role: { zh: '高级前端工程师', en: 'Senior Frontend Engineer' },
      org: { zh: '某某科技公司', en: 'Some Tech Company' },
      period: '2021.07 – 至今',
      bullets: [
        {
          zh: '负责核心业务前端架构，推动团队落地 TypeScript 与组件规范。',
          en: 'Owned the frontend architecture of core products and drove TypeScript & component conventions.',
        },
        {
          zh: '主导性能优化，首屏加载时间降低 40%。',
          en: 'Led performance optimization, cutting first-paint time by 40%.',
        },
      ],
    },
    {
      role: { zh: '后端开发工程师', en: 'Backend Engineer' },
      org: { zh: '某某工作室', en: 'Some Studio' },
      period: '2019.06 – 2021.06',
      bullets: [
        {
          zh: '使用 Node.js / Go 开发高并发 API 服务。',
          en: 'Built high-concurrency API services with Node.js / Go.',
        },
      ],
    },
  ],
  education: [
    {
      role: { zh: '计算机科学与技术 · 本科', en: 'B.S. in Computer Science' },
      org: { zh: '某某大学', en: 'Some University' },
      period: '2015.09 – 2019.06',
      bullets: [],
    },
  ],
  skills: {
    zh: ['JavaScript / TypeScript', 'Vue / React', 'Node.js', 'Go', 'Docker / K8s', 'PostgreSQL / Redis', 'CI/CD'],
    en: ['JavaScript / TypeScript', 'Vue / React', 'Node.js', 'Go', 'Docker / K8s', 'PostgreSQL / Redis', 'CI/CD'],
  },
};
