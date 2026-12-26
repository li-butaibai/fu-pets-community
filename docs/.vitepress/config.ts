import { defineConfig } from 'vitepress'

export default defineConfig({
  title: 'Fu Pets AI Docs',
  description: 'Frontend architecture & component documentation',
  lang: 'zh-CN',
  themeConfig: {
    nav: [{ text: '指南', link: '/' }],
    sidebar: [
      { text: '介绍', link: '/' },
      { text: 'BaseTable', link: '/components/base-table' },
    ],
  },
})
