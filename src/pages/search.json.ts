import { chapters, date, href, notes } from '../lib/content';
import {personal} from '../lib/personal';
import {url} from '../site';
export async function GET() {
  const entries = [...await notes(), ...await chapters()];
  const posts=entries.map(entry => {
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
  });
  const books=personal.books.map(b=>({href:url('bookshelf/#book-'+b.id),group:'bookshelf',title:b.title,category:'个人书架',tags:[b.status,b.genre],date:'',content:[b.credit,b.genre,b.status,b.caption].join(' ')}));
  const places=personal.places.map(p=>({href:url('travel/#place-'+p.id),group:'travel',title:p.title,category:'旅行足迹',tags:[],date:p.when,content:[p.credit,p.caption].join(' ')}));
  return Response.json([...posts,...books,...places]);
}
