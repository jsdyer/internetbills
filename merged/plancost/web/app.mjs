import {mountCalculator} from './calculator.mjs';
const examples=await fetch(new URL('./examples.json',import.meta.url)).then(r=>{if(!r.ok) throw new Error('Examples unavailable'); return r.json();});
const starting=examples.find(e=>e.slug===document.body.dataset.example)??examples[0];
mountCalculator(document, starting, true);
