import {cp,mkdir,readFile,readdir,rm,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const root=process.cwd(), out=resolve(root,'dist');
const config=JSON.parse(await readFile('journal.config.json','utf8'));
const articles=await Promise.all((await readdir('content/blog')).filter(f=>f.endsWith('.json')).sort().map(async f=>JSON.parse(await readFile('content/blog/'+f,'utf8'))));
const legacy=JSON.parse(await readFile('content/legacy-articles.json','utf8'));
const baseSitemap=await readFile('content/base-sitemap.xml','utf8');
const slugs=new Set();
for(const a of articles){
 if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(a.slug)||slugs.has(a.slug))throw Error('Invalid or duplicate slug: '+a.slug);
 slugs.add(a.slug);
 for(const key of ['title','description','answer','body','category','publishAt'])if(typeof a[key]!=='string'||!a[key].trim())throw Error(a.slug+': missing '+key);
 if(!Number.isFinite(Date.parse(a.publishAt))||!/(Z|[+-]\d\d:\d\d)$/.test(a.publishAt))throw Error('Release must include time zone: '+a.slug);
 if(!['draft','scheduled','published'].includes(a.status))throw Error('Invalid status: '+a.slug);
 if(a.updatedAt&&(!Number.isFinite(Date.parse(a.updatedAt))||Date.parse(a.updatedAt)<Date.parse(a.publishAt)))throw Error('Invalid updatedAt: '+a.slug);
}
await mkdir('functions/_lib',{recursive:true});
await writeFile('functions/_lib/journal-data.mjs','// Generated private Worker module. Never copy into the public output.\n'+Object.entries({config,articles,legacy,baseSitemap}).map(([key,value])=>'export const '+key+' = '+JSON.stringify(value)+';').join('\n')+'\n');
if(config.key!=='jewelhire'){
 await rm(out,{recursive:true,force:true});await mkdir(out,{recursive:true});
 const dirs=config.key==='jewellink'?['assets','post','legal','features','integrations','talks','demo','linkd','ring-builder','system-demo','guided-demo','coming-soon','data','3cx-provider','games','.well-known']:['assets','legal','demo','guided-demo'];
 const files=config.key==='jewellink'?['index.html','styles.css','homepage.css','main.js','meta-pixel.js','_headers','_redirects']:['index.html','vision.html','styles.css','main.js','_headers'];
 const filter=path=>!/(^|\/)(node_modules|src|\.git|\.env[^/]*|README\.md|package(?:-lock)?\.json)(\/|$)/.test(path);
 for(const path of [...dirs,...files])await cp(resolve(root,path),resolve(out,path),{recursive:true,filter});
}
for(const file of ['journal.css','journal-icon.svg'])await cp(file,resolve(out,file));
await cp('journal-assets',resolve(out,'journal-assets'),{recursive:true});
await writeFile(resolve(out,'robots.txt'),`User-agent: *\nAllow: /\n\nSitemap: ${config.origin}/sitemap.xml\n`);
await writeFile(resolve(out,'_routes.json'),JSON.stringify({version:1,include:['/','/shows','/shows/','/blog','/blog/*','/sitemap.xml','/llms.txt','/api/*'],exclude:[]},null,2)+'\n');
// A real 404 prevents static SPA fallbacks from exposing unrelated pages at private source paths.
await writeFile(resolve(out,'404.html'),'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found</title></head><body><h1>Page not found</h1><p><a href="/blog/">Explore the journal</a></p></body></html>');
console.log(`Built ${config.name}: ${articles.length} new articles in the private Worker, ${legacy.length} preserved archive entries. Public output: dist/.`);
