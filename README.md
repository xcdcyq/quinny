# Quinny 个人博客

[访问网站](https://xcdcyq.github.io/quinny/) · [发布记录](https://github.com/xcdcyq/quinny/actions) · [网站配置](src/profile.json)

博客由 Astro 和 Markdown 构建，访客直接阅读。站主可以在网页里编辑，也可以照旧在 GitHub 修改文件。仓库是公开的，发布前请确认文字、图片和联系方式都可以公开。

## 先在本机体验

打开 [站主书房](http://127.0.0.1:4322/admin/)，点击 **使用本机 GitHub 登录**。预览服务通过本机 GitHub CLI 只读核对站主的账号编号，不向浏览器传递 CLI 的令牌。此方式信任当前电脑已登录的 GitHub 账号，请勿在多人共用的电脑上保持服务运行。

1. **首页与资料** 可以上传头像、填写昵称、选择首页背景和切换底色。头像会居中裁切，显示在首页昵称左侧和关于页。未上传时使用西湖小舟图。昵称留空会沿用网站名称，导航栏始终显示海浪标志和站名。展开“关于我与研究方向”可修改介绍和公开联系方式。
2. **文章管理** 可以按栏目查找和编辑内容。新建文章选“学习笔记”会归入博客，选“论文”会列在科研页的“论文”下。正文工具栏可插入小标题、引用、列表、链接与公式。阅读页的“编辑文章”或“编辑章节”也能进入对应文稿。
3. 点击 **保存到本地**，确认后等候几秒，点击 **查看效果**。临时正文不自动保存，长文建议用 **下载文稿** 保留一份 Markdown 草稿。

本地体验副本保存在 `review/studio-4322/`，已被 Git 忽略。刷新后修改仍在，不会自动同步到项目源文件或公开仓库。请勿把整个副本上传。若需保留试写的文章，请下载文稿。重新启动时在项目根目录运行 `pnpm.cmd studio`，需要 Node.js 24、本机已安装的依赖及已登录 xcdcyq 的 GitHub CLI。普通 `pnpm.cmd dev` 仅供前台开发。更换端口启动可以创建新的预览副本。

## 深色模式和图片库

站主书房右上角的月亮或太阳可以切换深浅模式，和前台共用当前浏览器的选择。首页预览区的「预览浅色」或「预览深色」只切换小窗，不改变整个后台的主题。

- **首页背景**。在「首页与资料」点「上传背景图」，调整取景位置并保存。旧背景保留在图片库中。也可以选择「留白」或「恢复灯塔」并保存。
- **文章代表图**。在文章编辑页选择缩略图或点「上传代表图」，可填写图片说明。保存文章后，列表、详情和首页精选会使用这张图片。点「移除配图」再保存只解除本篇文章的关联。上传到私密文章的代表图随文章存入私有仓库。
- **批量添加**。在「图片库」选择首页背景、公开文章代表图或私密文章代表图，再点「添加图片」。上传前确认图片用途。支持 JPG、PNG、WebP，单张上限 12 MB。浏览器会按原比例缩小到长边不超过 1920 像素并转为 WebP。
- **删除或恢复**。在图片库中删除已上传图片前，先更换正在使用它的背景或文章代表图并保存。删除会移除仓库当前版本中的文件，Git 历史仍会保留。内置图片可以移出候选列表，点「恢复内置图片」即可找回。摄影页和原有文章不受影响。

## 首页的动态灯塔

在站主书房的「首页与资料」中选择「动态灯塔」就能预览。鼠标在首页任意位置移动时，光束都会朝向指针。停在导航、头像或文章上也会保持指向。首次移动鼠标前，灯塔会自动扫海。手机上轻触海岸可以暂时引导灯光。切换深色模式可以看到同一座灯塔的夜景。照片、自定义背景和留白都不播放动画。

右下角显示当前模式，点击可切换「追随鼠标」和「自动扫海」。自动扫海时光束沿海面来回移动，不受鼠标影响。浏览器会记住选择。启用系统的「减少动态效果」后，画面默认静止。滚动离开画面或切到别的标签页时会暂停绘制。禁用 JavaScript 时仍会显示原版海岸插画。

日景和夜景原画分别放在 `src/assets/headland-day.png` 和 `src/assets/headland-night.png`，比例均为 2∶1。它们和动画共用同一套坐标。更换原画时，请同步检查 `src/components/Seascape.astro` 的遮罩、`src/lib/sea/sky.ts` 的灯室位置和 `src/lib/sea/surf.ts` 的海岸轮廓。交互、动画时钟和模式切换逻辑在 `src/lib/sea/scene.ts`。

## 正式版的站主登录

此版本部署后，在站点右上角点人像图标或页脚“站主管理”。仅在确认浏览器地址是 `https://xcdcyq.github.io/quinny/admin/` 时输入令牌。本地预览不需要它。

1. 在 [GitHub 专用令牌设置](https://github.com/settings/personal-access-tokens/new) 创建短期 Fine-grained token。资源所有者选 xcdcyq，仓库使用 **Only select repositories**，选择 **quinny** 和 **quinny-private**。如果以前只授权了公开仓库，可在原令牌设置中添加私有仓库。仓库权限选 **Contents → Read and write**。请勿添加其他仓库或管理权限。[GitHub 官方说明](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens)
2. 在正式站点的登录框输入专用令牌。网页核对账号编号和仓库信息，操作权限由 GitHub 验证。令牌只在当前页面内存使用，刷新或退出后需重新登录。不要把令牌放入文章、仓库、网址或聊天记录。
3. **保存并发布** 会提交到公开的 main 分支并触发 GitHub Actions。提交后请查看构建状态，构建成功才会更新访问页面。图片会重新编码为 WebP。更换头像或恢复背景不会抹去旧版文件的 Git 历史。
4. 如果出现版本冲突，先下载文稿、记下设置，再刷新重新登录，核对最新版本。未完成或私人的文章请只保存在本机。需要撤销令牌时，前往 [GitHub 设置](https://github.com/settings/personal-access-tokens)。

## 文章可见性和删除

正式站登录后，进入「文章管理」。列表可以按「公开」和「仅自己可见」筛选。若只授权了公开仓库，页面会提示私有仓库未连接。私密文章只能在已连接的正式站书房管理，本地体验不会登录私有仓库。

- **新建私密文章**。在编辑页选择「仅自己可见」，再点击「保存私密文章」。正文和本次上传的插图或 PDF 写入私有仓库 `xcdcyq/quinny-private`。公开站点构建、站内搜索和 RSS 都不读取这个仓库。请保持该仓库私有，不开启 Pages，不添加协作者。
- **修改可见性**。保存时先写入目标仓库，再移除原仓库中的文章。若提示目标同名，不会覆盖。若第二步中断，请刷新并核对两个副本，确认新副本可读后再删除旧副本。公开页面随 GitHub Actions 成功部署后更新。转为公开时，正文、文中引用的上传附件及标题都会公开。
- **删除文章**。在编辑页底部点「删除文章」，核对标题和所在仓库，确认后删除 Markdown 文件。建议先点「下载文稿」另存一份。
- **公开历史**。转为私密或删除不能撤回公开过的内容。仓库历史、已有图片和 PDF 仍会保留，外部缓存也可能留有副本。敏感内容从第一版就应选「仅自己可见」。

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

## 公式排版

行内用单个美元符号包围公式，独立公式用两行 `$$` 包围。使用 `\boxed{...}` 加框，也兼容 `\box{...}`。长公式在手机上可左右滑动。升级 KaTeX 时，确保编辑器、页面样式和 rehype-katex 使用同一版本。

## 修改已有内容

打开下表对应文件，点右上角铅笔 **Edit this file**，修改后提交到 `main`。GitHub 网页改动后若还要在本地写作，先运行 `git pull --ff-only` 同步。

| 想改什么 | 在哪里改 |
| --- | --- |
| 名字、首页介绍、研究兴趣、邮箱和 GitHub 链接 | [src/profile.json](src/profile.json) 中的 `name`、`intro`、`interests`、`focus`、`email`、`github`。留空的联系方式不显示 |
| 隐藏全部示例文章、章节和画廊样图 | 在管理页取消勾选“显示示例文章、章节和摄影样图”，或把 [src/profile.json](src/profile.json) 中的 `"showSamples": true` 改为 `"showSamples": false`。建议先写好自己的内容。 |
| 编辑已有随笔 | 在 [博客目录](src/content/blog) 打开对应的 `.md` 文件 |
| 写学习笔记 | 复制 [学习笔记模板](templates/study.md)，在 [博客目录](src/content/blog) 新建 `.md` 文件，保留分类“学习笔记”。支持 KaTeX、Python、MATLAB 和表格 |
| 添加论文 | 复制 [论文模板](templates/research.md)，在 [论文目录](src/content/research) 新建 `.md` 文件，填入真实题名、发表日期、引文和公开链接。科研页按日期倒序展示 |
| 发表已决定公开的小说章节 | 复制 [章节模板](templates/chapter.md)，在 [文学目录](src/content/literature) 新建 `.md`。同一作品使用相同的 `book`，`chapter` 从 1 递增 |
| 新增画廊图片 | [照片与图注模板](templates/photo.md) |
| 调整关于页面和研究方向说明 | [关于](src/pages/about.astro) 和 [科研](src/pages/research/index.astro) |
| 更换首页插画或印章 | [插画](src/assets/coast.png) 与 [印章](src/components/Seal.astro) |

## 置顶和整理笔记

编辑博客时勾选 **置顶到首页和博客列表** 并保存。也可以在文章顶部的 YAML 中加入 `pinned: true`。多篇置顶文章按日期从新到旧排列。取消勾选就恢复日期排序。精选排序与置顶各自独立。

读书笔记在博客下，使用分类 `读书笔记`。科研页面把分类为 `文献学习日志` 的记录单独展示，和论文分开。

## 给文章插图或添加 PDF

在编辑器正文中定位光标，点 **插图** 多选文件，或直接粘贴、拖入图片。支持单张不超过 12 MB 的 JPG、PNG、WebP。编辑器会转成 WebP，长边最多 1920 像素。修改方括号中的替代文字并保留圆括号中的路径。保存文章时会同时上传仍在引用的新图。保存前删掉插图语法即可撤回该图。下载草稿只保留 Markdown，请另存原图。

在站主书房点击“新建文章”，栏目选择“论文”。填写题名、日期、摘要、作者、期刊或会议，原文链接可使用完整 DOI 网址。正文可以留空。可直接上传不超过 10 MB 的公开 PDF，文件和文章一起提交。也可以只填写 PDF 直链。外站禁止跨域读取时，读者可以点“打开原文件”。更换文件不会清除旧版本或 Git 历史。

用 Markdown 写论文时，参考[论文模板](templates/research.md)。本地 PDF 放在 `public/media/`，用英文、数字或短横线命名，在头部填 `pdf: "media/paper.pdf"`。

在 [博客目录](src/content/blog) 选择 **Add file → Upload files**，将愿意公开的图片上传到与文章相同的目录。在 Markdown 正文中写 `![照片说明](./beach.jpg)`。学习笔记和论文同理。Astro 会处理本地图片。不要用电脑上的绝对路径，文件名大小写要一致。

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
