import {writeFile} from 'node:fs/promises';
import {runPipeline} from './agents.js';
import {sceneUSD} from './usd.js';
const scenario=process.argv[2]||'heat';
await writeFile('scenes/factory.usda',sceneUSD(runPipeline(scenario)));
console.log('Wrote scenes/factory.usda');
