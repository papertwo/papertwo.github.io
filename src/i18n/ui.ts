export const languages = { zh: '中文', en: 'English' } as const;

export const defaultLang = 'zh' as const;

export type Lang = keyof typeof languages;

export const ui = {
  zh: {
    'siteTitle': '个人博客',
    'siteDesc': '记录技术实践、项目经验与日常思考',
    'nav.blog': '博客',
    'nav.about': '关于',
    'nav.cv': '简历',
    'home.kicker': 'PAPER TWO · 个人博客',
    'home.headline': '写下思考，留下实践。',
    'home.intro': '关于 Web 开发、工程化与产品实践的长期笔记，也记录那些值得反复琢磨的日常想法。',
    'home.startReading': '开始阅读',
    'home.blogNote': '把解决问题的过程写下来，让一次经验拥有更长的生命。',
    'home.latestKicker': 'LATEST WRITING',
    'home.latest': '最近更新',
    'home.featured': '最新文章',
    'home.allPosts': '查看全部文章',
    'home.readPost': '阅读全文',
    'home.authorKicker': 'ABOUT THE AUTHOR',
    'home.aboutCta': '了解更多',
    'hero.cta.projects': '查看项目',
    'hero.cta.blog': '阅读博客',
    'about.title': '关于我',
    'skills.title': '技能栈',
    'projects.title': '项目作品',
    'projects.subtitle': '一些值得分享的项目，更多见 GitHub',
    'blog.title': '博客',
    'blog.subtitle': '技术笔记与日常思考',
    'blog.empty': '暂无文章，敬请期待',
    'blog.collections': '文章合集',
    'blog.collectionsSubtitle': '围绕一个主题，按篇章持续整理',
    'blog.collection': '合集',
    'blog.posts': '篇文章',
    'blog.backToBlog': '返回全部文章',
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
    'siteTitle': 'Personal Blog',
    'siteDesc': 'Notes on technology, projects and everyday ideas',
    'nav.blog': 'Blog',
    'nav.about': 'About',
    'nav.cv': 'CV',
    'home.kicker': 'PAPER TWO · PERSONAL BLOG',
    'home.headline': 'Think clearly. Build thoughtfully.',
    'home.intro': 'An evolving notebook on web development, engineering and product craft, with occasional thoughts worth keeping.',
    'home.startReading': 'Start reading',
    'home.blogNote': 'Write down how a problem was solved, and one experience can keep giving.',
    'home.latestKicker': 'LATEST WRITING',
    'home.latest': 'Latest posts',
    'home.featured': 'Featured',
    'home.allPosts': 'View all posts',
    'home.readPost': 'Read article',
    'home.authorKicker': 'ABOUT THE AUTHOR',
    'home.aboutCta': 'More about me',
    'hero.cta.projects': 'View projects',
    'hero.cta.blog': 'Read blog',
    'about.title': 'About me',
    'skills.title': 'Skills',
    'projects.title': 'Projects',
    'projects.subtitle': 'A few projects I like to share, more on GitHub',
    'blog.title': 'Blog',
    'blog.subtitle': 'Notes and thoughts',
    'blog.empty': 'No posts yet, stay tuned',
    'blog.collections': 'Collections',
    'blog.collectionsSubtitle': 'Multi-part writing, organized by topic',
    'blog.collection': 'Collection',
    'blog.posts': 'posts',
    'blog.backToBlog': 'Back to all posts',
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
