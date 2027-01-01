import { cp } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';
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
    if(node.tagName==='a' && /^\/(?:quinny\/)?(?:blog|research)\//.test(node.properties.href??'')){
      node.properties.href=base.replace(/\/$/,'')+node.properties.href.replace(/^\/quinny\//,'/');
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
  integrations: [{
    name: 'pdf-reader-assets',
    hooks: {
      'astro:build:done': async ({dir}) => {
        const root=dirname(createRequire(import.meta.url).resolve('pdfjs-dist/package.json'));
        await Promise.all(['cmaps','standard_fonts','wasm'].map(folder=>
          cp(join(root,folder),new URL('pdf-assets/'+folder+'/',dir),{recursive:true})
        ));
      }
    }
  }],
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  markdown: {
    processor: unified({
      remarkPlugins: [remarkMath],
      rehypePlugins: [[rehypeSanitize, schema], mediaPaths, [rehypeKatex, { macros: { '\\box': '\\boxed' } }]],
    }),
    shikiConfig: { themes: { light: 'github-light', dark: 'github-dark' } },
  },
});
