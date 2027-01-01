import {personal} from './personal';
import {site} from '../site';

export function reviewYears(records:{sample:boolean;year:string}[]){
  return [...new Set([
    ...records.filter(r=>!r.sample).map(r=>r.year),
    ...personal.places.map(p=>p.when.slice(0,4)),
    ...(site.photos??[]).map(p=>p.day?.slice(0,4)??''),
    ...Object.keys(personal.annual??{})
  ].filter(year=>/^[1-9]\d{3}$/.test(year)))].sort().reverse();
}
