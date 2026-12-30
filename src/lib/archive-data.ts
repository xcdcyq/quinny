import { chapters, date, href, notes, type Entry } from './content';

// Cross-section reading paths are derived from public titles and labels only.
const themes=[
  {name:'海岸与波浪',match:/Water Wave Mechanics|海岸|海啸|波浪|涌波|溃坝|漂砾|巨石/i},
  {name:'旅行与摄影',match:/旅行|摄影/},
];
function describe(item:Entry){
  const writing=item.collection==='literature';
  const category=writing?'文学':item.data.category;
  const tags=writing?[item.data.book]:item.data.tags;
  const topics=[...new Set([category,...tags].map(t=>t.trim()).filter(Boolean))];
  const labels=[item.data.title,...topics].join(' ');
  const paths=themes.filter(t=>t.match.test(labels)&&!topics.includes(t.name)).map(t=>t.name);
  const day=date(item);
  return {
    day, year:day.slice(0,4),month:day.slice(5,7),href:href(item),
    sample:item.data.sample, category, topics:[...topics,...paths], tags:topics.slice(1),
    section:item.collection,title:item.data.title,
    description:item.data.description,book:writing?item.data.book:'',
  };
}
export async function collectArchive(){
  const records=[...await notes(), ...await chapters()].map(describe)
    .sort((a,b)=>b.day.localeCompare(a.day)||a.href.localeCompare(b.href));
  const years=[...new Set(records.map(item=>item.year))];
  const counts=new Map<string,number>();
  for(const item of records){
    for(const topic of item.topics)counts.set(topic,(counts.get(topic)??0)+1);
  }
  const featured=themes.map(t=>t.name).filter(name=>counts.has(name));
  const byCount=[...counts].sort((a,b)=>b[1]-a[1]).map(([topic])=>topic);
  const topics=[...new Set([...featured,...byCount])];
  return {records,years,topics};
}
