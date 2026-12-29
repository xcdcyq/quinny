import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';

const base = process.env.SITE_BASE || '/';

function mediaPaths() {
  function visit(node) {
    if (node.tagName === 'img' && node.properties.src?.startsWith('/media/')) {
      node.properties.src = base.replace(/\/$/, '') + node.properties.src;
      node.properties.loading = 'lazy';
    }
    node.children?.forEach(visit);
  }
  return visit;
}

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
  redirects: { '/research/arrival/': base.replace(/\/$/, '') + '/blog/arrival/' },
  devToolbar: { enabled: false },
  markdown: {
    processor: unified({
      remarkPlugins: [remarkMath],
      rehypePlugins: [[rehypeSanitize, schema], mediaPaths, [rehypeKatex, { macros: { '\\box': '\\boxed' } }]],
    }),
    shikiConfig: { themes: { light: 'github-light', dark: 'github-dark' } },
  },
});
