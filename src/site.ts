export const site = {
  name: 'Quinny',
  intro: ['浙江大学学生，研究海岸工程与流体力学。', '在这里记录科研、阅读、旅行与写作。'],
  interests: ['海啸', '溃坝涌波', '海岸巨石运动'],
  focus: '关注海啸与溃坝涌波的传播，以及波浪作用下海岸巨石的运动。',
  university: '浙江大学',
  hobbies: '文学、历史、摄影、旅行和小说创作',
  email: '',
  github: '',
  showSamples: true,
};

export const sections = [
  ['', '首页'], ['blog', '博客'], ['research', '科研'],
  ['literature', '文学'], ['photography', '摄影'], ['about', '关于'],
] as const;

export function url(path = ''): string {
  return import.meta.env.BASE_URL.replace(/\/$/, '') + '/' + path.replace(/^\//, '');
}
