import profile from './profile.json';

export type Photo = {id:string;title:string;album:string;alt:string;day?:string};
export type Profile = Omit<typeof profile, 'nickname'> & { nickname?: string; photos?:Photo[]; omitted?: {background?:string[];feature?:string[]} };
export const site: Profile = profile;
export const nickname = site.nickname?.trim() || site.name;

export const sections = [
  ['', '首页'], ['blog', '博客'], ['research', '科研'],
  ['literature', '文学'], ['bookshelf','书架'], ['photography', '摄影'],
  ['travel','足迹'], ['archive', '归档'], ['about', '关于'],
] as const;

export function url(path = ''): string {
  return import.meta.env.BASE_URL.replace(/\/$/, '') + '/' + path.replace(/^\//, '');
}
