export const languages = { zh: '中文', en: 'English' } as const;

export const defaultLang = 'zh' as const;

export type Lang = keyof typeof languages;

export const ui = {
  zh: {
    'siteTitle': '个人主页',
    'siteDesc': '个人简介、项目作品、技术博客与简历',
    'nav.home': '首页',
    'nav.blog': '博客',
    'nav.cv': '简历',
    'hero.cta.projects': '查看项目',
    'hero.cta.blog': '阅读博客',
    'about.title': '关于我',
    'skills.title': '技能栈',
    'projects.title': '项目作品',
    'projects.subtitle': '一些值得分享的项目，更多见 GitHub',
    'blog.title': '博客',
    'blog.subtitle': '技术笔记与日常思考',
    'blog.empty': '暂无文章，敬请期待',
    'cv.title': '简历',
    'cv.print': '打印 / 导出 PDF',
    'cv.summary': '个人简介',
    'cv.experience': '工作经历',
    'cv.education': '教育背景',
    'cv.skills': '专业技能',
    'cv.contact': '联系方式',
    'footer.text': '由 Astro 构建 · 免费托管于 GitHub Pages',
  },
  en: {
    'siteTitle': 'Personal Site',
    'siteDesc': 'Profile, projects, blog and CV',
    'nav.home': 'Home',
    'nav.blog': 'Blog',
    'nav.cv': 'CV',
    'hero.cta.projects': 'View projects',
    'hero.cta.blog': 'Read blog',
    'about.title': 'About me',
    'skills.title': 'Skills',
    'projects.title': 'Projects',
    'projects.subtitle': 'A few projects I like to share, more on GitHub',
    'blog.title': 'Blog',
    'blog.subtitle': 'Notes and thoughts',
    'blog.empty': 'No posts yet, stay tuned',
    'cv.title': 'Curriculum Vitae',
    'cv.print': 'Print / Save as PDF',
    'cv.summary': 'Summary',
    'cv.experience': 'Experience',
    'cv.education': 'Education',
    'cv.skills': 'Skills',
    'cv.contact': 'Contact',
    'footer.text': 'Built with Astro · Free hosting on GitHub Pages',
  },
} as const;

export type UiKey = keyof (typeof ui)['zh'];

export function getLangFromUrl(url: URL): Lang {
  const [, lang] = url.pathname.split('/');
  if (lang in ui) return lang as Lang;
  return defaultLang;
}

export function useTranslations(lang: Lang) {
  return (key: UiKey) => ui[lang][key] ?? ui[defaultLang][key];
}
