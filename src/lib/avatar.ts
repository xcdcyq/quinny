import { getImage } from 'astro:assets';
import lake from '../assets/lake.png';
import { site, url } from '../site';

// The boat is on the left of the original lake photograph.
export const defaultAvatar = (await getImage({
  src: lake, width: 360, height: 360, fit: 'cover', position: 'left', format: 'webp', quality: 88,
})).src;
export const avatar = site.avatar ? url(site.avatar) : defaultAvatar;
