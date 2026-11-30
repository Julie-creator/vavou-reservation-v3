import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { extname } from 'node:path';

const types = {
  '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8',
  '.mjs':'text/javascript; charset=utf-8', '.webp':'image/webp', '.png':'image/png'
};
const assets = {};
for (const file of await readdir('public')) {
  const data = await readFile('public/' + file);
  assets[file === 'index.html' ? '/' : '/' + file] = {type:types[extname(file)],data:data.toString('base64')};
}
await mkdir('dist/server',{recursive:true});
await mkdir('dist/.openai',{recursive:true});
await writeFile('dist/server/index.js', 'const assets = ' + JSON.stringify(assets) + ';\n' + await readFile('worker/index.js','utf8'));
await writeFile('dist/.openai/hosting.json',await readFile('.openai/hosting.json'));
