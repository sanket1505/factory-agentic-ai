import {writeFileSync} from 'node:fs';
import {runPipeline} from '../src/agents.js';
const out=Object.fromEntries(['normal','heat','critical','vibration'].map(k=>[k,runPipeline(k)]));
writeFileSync('docs/demo-data.json',JSON.stringify(out,null,2));
