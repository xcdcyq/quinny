import { getCollection, type CollectionEntry } from 'astro:content';
import { site, url } from '../site';

export type Note = CollectionEntry<'blog' | 'research'>;
export type Chapter = CollectionEntry<'literature'>;
export type Entry = Note | Chapter;

function visible({ data }: Entry) {
  return !data.draft && (!data.sample || site.showSamples);
}

export async function notes(): Promise<Note[]> {
  const [blog, research] = await Promise.all([getCollection('blog'), getCollection('research')]);
  return [...blog, ...research].filter(visible)
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export async function chapters(): Promise<Chapter[]> {
  return (await getCollection('literature')).filter(visible)
    .sort((a, b) => a.data.chapter - b.data.chapter);
}

export const href = (entry: Entry) => url(entry.collection + '/' + entry.id + '/');
export const date = (entry: Entry) => entry.data.date.toISOString().slice(0, 10);
export function minutes(entry: Entry) {
  const words = entry.body?.match(/[\p{Script=Han}]|[a-zA-Z0-9]+/gu);
  return Math.max(1, Math.ceil((words?.length || 0) / 350));
}
