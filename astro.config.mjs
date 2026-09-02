// @ts-check
import { defineConfig } from 'astro/config';

// site: 上线后改成你的 GitHub Pages 地址，例如 https://yourname.github.io
// base: 如果仓库名是 yourname.github.io（用户主页）用 '/'；
//       如果是普通仓库（项目页，如 https://yourname.github.io/my-site），改成 '/my-site'
export default defineConfig({
  site: 'https://papertwo.github.io',
  base: '/wxw.github.io',
  i18n: {
    defaultLocale: 'zh',
    locales: ['zh', 'en'],
    routing: {
      prefixDefaultLocale: false, // 中文为默认语言，不加前缀；英文用 /en 前缀
    },
  },
});
