# 添加一张照片

当前画廊从 `src/lib/pictures.ts` 读取图片和说明。只使用愿意公开的照片，先检查或清除定位等 EXIF 信息。

1. 将图片放入 `src/assets/`，例如 `dawn.jpg`。
2. 在 `src/lib/pictures.ts` 顶部引入图片。

```ts
import dawn from '../assets/dawn.jpg';
```

3. 在 `pictures` 对象中加入下面一行。每张图片使用不同的英文标识。

```ts
dawn: { src: dawn, alt: '晨光下的湖面', title: '破晓', album: '湖山' },
```

文章头部的 `image: dawn` 可用同一张图作为文章配图。
