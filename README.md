# Quinny 个人博客

[访问网站](https://xcdcyq.github.io/quinny/) · [发布记录](https://github.com/xcdcyq/quinny/actions) · [网站配置](src/site.ts)

这是一个用 Astro 和 Markdown 构建的静态博客。登录 GitHub 就能在网页里更新，不用登录博客，也不用每次都在电脑上运行命令。仓库是公开的，提交前请确认正文、配图和文件名都可以公开。

## 在网页上发布一篇博客

1. 打开 [普通文章模板的原文](https://raw.githubusercontent.com/xcdcyq/quinny/main/templates/blog.md)，复制全部文字，包括两行 `---`。
2. 登录 GitHub，打开 [新建博客文章](https://github.com/xcdcyq/quinny/new/main/src/content/blog)。也可以进入 [博客目录](src/content/blog)，选 **Add file → Create new file**。
3. 输入新的文件名，例如 `my-first-post.md`。建议用小写英文、数字和短横线。粘贴模板，改标题、摘要、日期、分类、标签和正文。日期格式为 `年-月-日`，例如 `2026-12-28`，不支持定时发布。
4. 选 **Commit changes…**，确认提交到 `main`，再点 **Commit changes**。提交即公开，GitHub 会自动构建和部署。
5. 查看 [Actions](https://github.com/xcdcyq/quinny/actions/workflows/pages.yml)。等最新的 **Publish Quinny** 变成绿色，刷新首页。示例文件名对应的网址为 `https://xcdcyq.github.io/quinny/blog/my-first-post/`。

```markdown
---
title: "第一篇随笔"
description: "写下一段关于海岸的观察。"
date: 2026-12-28
category: 随笔
tags: [海岸, 生活]
---

这里是第一段正文。

## 小标题

段落之间空一行。
```

文章按日期从新到旧排列。至少两个二级标题会生成文章目录。需要在首页精选栏显示时，在头部增添 `featured: 4` 等正整数，数字越小越靠前。文章发布后保留原文件名可以保持链接不变。

## 修改已有内容

打开下表对应文件，点右上角铅笔 **Edit this file**，修改后提交到 `main`。GitHub 网页改动后若还要在本地写作，先运行 `git pull --ff-only` 同步。

| 想改什么 | 在哪里改 |
| --- | --- |
| 名字、首页介绍、研究兴趣、邮箱和 GitHub 链接 | [src/site.ts](src/site.ts) 中的 `name`、`intro`、`interests`、`focus`、`email`、`github`。留空的联系方式不显示 |
| 隐藏全部示例文章、章节和画廊样图 | 把 [src/site.ts](src/site.ts) 的 `showSamples: true` 改为 `showSamples: false`。建议先写好自己的内容。自己写的文章不要加 `sample: true` |
| 编辑已有随笔 | 在 [博客目录](src/content/blog) 打开对应的 `.md` 文件 |
| 发表科研笔记 | 复制 [科研模板](templates/research.md)，在 [科研目录](src/content/research) 新建 `.md` 文件。支持 KaTeX、Python、MATLAB 和表格 |
| 发表已决定公开的小说章节 | 复制 [章节模板](templates/chapter.md)，在 [文学目录](src/content/literature) 新建 `.md`。同一作品使用相同的 `book`，`chapter` 从 1 递增 |
| 新增画廊图片 | [照片与图注模板](templates/photo.md) |
| 调整关于页面和研究方向说明 | [关于](src/pages/about.astro) 和 [科研](src/pages/research/index.astro) |
| 更换首页插画或印章 | [插画](src/assets/coast.png) 与 [首页](src/pages/index.astro) 中的 `svg.seal` |

## 给文章插图或添加 PDF

在 [博客目录](src/content/blog) 选择 **Add file → Upload files**，将愿意公开的图片上传到与文章相同的目录。在 Markdown 正文中写 `![照片说明](./beach.jpg)`。科研笔记同理。Astro 会处理本地图片。不要用电脑上的绝对路径，文件名大小写要一致。

公开的 PDF 可上传到 [public](public) 目录，再在文内写 `[阅读 PDF](/quinny/paper.pdf)`。请确认版权和文件内的个人信息。

## 草稿与隐私

请将未发表的手稿和素材留在本机的 `private/` 或 `drafts/` 目录。也可使用 `*.draft.md` 文件名。它们已加入 Git 忽略规则，不能通过 GitHub 网页上传私人草稿。普通 Markdown 头部的 `draft: true` 会排除站内页面和搜索结果，但不能阻止源文件进入公开的 Git 历史。不要把私人文件放在 `public/`。

## 本地预览与更新

在已安装 Node.js 24 和 pnpm 11 的电脑上，打开项目目录。首次运行或依赖有变化时执行安装命令。开发服务器默认在 [本地地址](http://127.0.0.1:4321/) 启动。

```powershell
git pull --ff-only
pnpm.cmd install --frozen-lockfile
pnpm.cmd dev --host 127.0.0.1 --port 4321
```

在本地新建并检查文章后，可以只提交这篇文章。把文件名换成自己的，有配图时单独添加对应图片。

```powershell
pnpm.cmd check
pnpm.cmd build
git add -- src/content/blog/my-first-post.md
git diff --cached --stat
git commit -m "Publish a new post"
git push origin main
```

工作流在 GitHub 上构建 `dist/` 并部署到 Pages，不用提交 `dist/`、`node_modules/`。本机有 Chrome 时，构建后可用 `pnpm.cmd test` 对示例内容做回归测试。该测试依赖原始样稿和条目数量，真实文章替换样稿后要相应更新测试。若发布失败，打开 Actions 里标红的步骤，先检查文章头部、日期格式、图片路径和文件名。

首页的“泉”字印章为手绘 SVG，字形参考[《异体字字典》泉字条](https://dict.variants.moe.edu.tw/dictView.jsp?educode=A02183)及[篆文图例](https://commons.wikimedia.org/wiki/File:%E6%B3%89-seal.svg)。
