import {readFileSync} from 'node:fs';
for(const name of ['sgc-chemical.html','sgc-chemical-392.html']){const html=readFileSync('dist/'+name,'utf8');if(!html.includes('Autorización de solo lectura')||html.includes('/src/chemical-entry.js'))throw Error('Puente no compilado: '+name)}
const v=JSON.parse(readFileSync('dist/version.json','utf8'));if(v.version!=='29.0.392')throw Error('Versión publicada incorrecta');
console.log('Puente ELISA y versión verificados en dist');
