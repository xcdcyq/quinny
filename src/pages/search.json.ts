import { chapters, href, notes } from '../lib/content';
export async function GET() {
  const entries = [...await notes(), ...await chapters()];
  return Response.json(entries.map(entry => {
    const category = entry.collection === 'literature' ? entry.data.book : entry.data.category;
    const tags = entry.collection === 'literature' ? [] : entry.data.tags;
    const citation = entry.collection==='research' ? [entry.data.authors,entry.data.venue] : [];
    return {
      href: href(entry),
      title: entry.data.title,
      category,
      content: [entry.data.title, category, ...citation, ...tags, entry.data.description, entry.body].join(' ').toLowerCase(),
    };
  }));
}
