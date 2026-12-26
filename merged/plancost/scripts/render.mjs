import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const stage = process.argv[2];
const {compare,summary,rank} = await import(pathToFileURL(resolve(stage,'model.mjs')));
const examples = JSON.parse(readFileSync(resolve(stage,'examples.json'),'utf8'));
console.log(JSON.stringify(Object.fromEntries(examples.map(e => {
  const alt=rank(e.offers,e.months).find(row=>row.index!==0);
  return [e.slug,summary(compare([e.offers[0],e.offers[alt.index]],e.months),e.months)];
}))));
