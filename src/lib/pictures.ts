import shore from '../assets/shore.png';
import lake from '../assets/lake.png';
import library from '../assets/library.png';
export const pictures: Record<string, {src: ImageMetadata; alt: string; title: string; album: string; sample?: boolean}> = {
  shore: { src:shore, alt:'白浪涌上深色礁石', title:'潮声', album:'海岸', sample:true },
  library: { src:library, alt:'窗边书页上的斜晖', title:'午后的书桌', album:'静物', sample:true },
  lake: { src:lake, alt:'柳枝下的湖面上有一叶小舟', title:'湖上早春', album:'湖山', sample:true },
};
