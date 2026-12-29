import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';

const base = process.env.SITE_BASE || '/';

// Astro runs Shiki before rehype. Preserve only its color and scrolling styles.
const codeStyle = ['style', /^(?:(?:(?:background-color|color|--shiki-dark(?:-bg)?):#[a-f\d]{3,8}|overflow-x:\s*auto);?\s*)+$/i];
const codeClass = /^(?:astro-code(?:-themes)?|github-(?:light|dark))(?: (?:astro-code(?:-themes)?|github-(?:light|dark)))*$/;
const schema = {
  ...defaultSchema,
  attributes: {
    ...defaultSchema.attributes,
    pre: [['className',codeClass],['class',codeClass],codeStyle,'dataLanguage',['tabIndex',0,'0'],['tabindex','0']],
    span: [['className','line'],['class','line'],codeStyle],
  },
};

export default defineConfig({
  site: process.env.SITE_ORIGIN || 'http://localhost:4321',
  base,
  output: 'static',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  markdown: {
    processor: unified({
      remarkPlugins: [remarkMath],
      rehypePlugins: [[rehypeSanitize, schema], rehypeKatex],
    }),
    shikiConfig: { themes: { light: 'github-light', dark: 'github-dark' } },
  },
});
