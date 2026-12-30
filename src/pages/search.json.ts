import { chapters, date, href, notes } from '../lib/content';
export async function GET() {
  const entries = [...await notes(), ...await chapters()];
  return Response.json(entries.map(entry => {
    const category = entry.collection === 'literature' ? entry.data.book : entry.data.category;
    const tags = entry.collection === 'literature' ? [] : entry.data.tags;
    const citation = entry.collection==='research' ? [entry.data.authors,entry.data.venue] : [];
    return {
      href: href(entry),
      title: entry.data.title,
      category, date:date(entry), group:entry.collection, tags,
      content: [...citation, entry.data.description, entry.body].join(' ')
        .replace(/!\[([^\]]*)\]\([^)]+\)/g,'$1').replace(/\[([^\]]+)\]\([^)]+\)/g,'$1')
        .replace(/[\s#*]+/g,' ').trim(),
    };
  }));
}
