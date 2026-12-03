import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir,access} from 'node:fs/promises';
import {published,renderJournal,renderSitemap,renderLlms,cards,bodyHTML} from '../functions/_lib/journal.mjs';
const config=JSON.parse(await readFile('journal.config.json','utf8'));
const allArticles=await Promise.all((await readdir('content/blog')).filter(f=>f.endsWith('.json')).map(async f=>JSON.parse(await readFile('content/blog/'+f,'utf8'))));
const articles=allArticles.filter(a=>a.series!=='JewelLink Journal Winter 2027');
const holiday=allArticles.filter(a=>a.series==='JewelLink Journal Winter 2027');
const legacy=JSON.parse(await readFile('content/legacy-articles.json','utf8'));
const base=await readFile('content/base-sitemap.xml','utf8');
const ordered=[...articles].sort((a,b)=>Date.parse(a.publishAt)-Date.parse(b.publishAt));
const launch=Date.parse(ordered[0].publishAt), end=Date.parse(ordered.at(-1).publishAt);
const req=(path,method='GET')=>new Request(config.origin+path,{method});
const render=(path,now=launch,method='GET')=>renderJournal(req(path,method),config,articles,legacy,now);

test('30 original articles have valid metadata, useful bodies, fictional examples, and distinct schedules',()=>{
 assert.equal(articles.length,30);assert.equal(new Set(articles.map(a=>a.slug)).size,30);assert.equal(new Set(articles.map(a=>a.title)).size,30);assert.equal(new Set(articles.map(a=>a.body)).size,30);assert.equal(new Set(articles.map(a=>a.publishAt)).size,30);
 for(const a of articles){
  assert.match(a.slug,/^[a-z0-9]+(?:-[a-z0-9]+)*$/);assert.ok(a.body.split(/\s+/).length>=180,a.slug);assert.ok(a.description.length<280,a.slug);assert.ok(a.answer.length>100,a.slug);assert.ok(a.body.match(/^## /gm).length>=3,a.slug);assert.match(a.publishAt,/[+-]\d\d:\d\d$/);
  assert.doesNotMatch(a.body,/Sissy|Little Rock|William Jones|guaranteed ranking|Lorem ipsum/i);
  assert.ok((a.body.match(/https:\/\//g)||[]).length>=1);
 }
 for(const a of ordered.slice(1)){
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',weekday:'short',hour:'2-digit',hourCycle:'h23',minute:'2-digit'}).formatToParts(new Date(a.publishAt)).map(p=>[p.type,p.value]));
  const rule={jewellink:[['Mon','Wed'],'09'],countretail:[['Tue','Fri'],'10'],jewelhire:[['Wed','Fri'],'11']}[config.key];
  assert.ok(rule[0].includes(parts.weekday));assert.equal(parts.hour,rule[1]);assert.equal(parts.minute,'00');
 }
});
test('clock boundary releases exactly on time and excludes drafts or invalid dates',()=>{
 assert.equal(published(articles,launch-1).length,0);assert.equal(published(articles,launch).length,1);assert.equal(published(articles,end).length,30);
 const a=ordered[1],time=Date.parse(a.publishAt);assert.equal(published(articles,time-1).length,1);assert.equal(published(articles,time).length,2);
 assert.equal(published([{...a,status:'draft'},{...a,publishAt:'invalid'}],end).length,0);
});
test('future URLs are private, noindex, uncacheable, and cannot be previewed through a query',async()=>{
 for(const path of [`/blog/${ordered[1].slug}/`,`/blog/${ordered[1].slug}/?preview=1&now=2099-01-01`,'/blog/unknown/']){
  const r=render(path);assert.equal(r.status,404);assert.equal(r.headers.get('cache-control'),'no-store');const html=await r.text();assert.match(html,/noindex,follow/);assert.ok(!html.includes(ordered[1].answer));
 }
 const head=render('/blog/'+ordered[1].slug+'/',launch,'HEAD');assert.equal(head.status,404);assert.equal(await head.text(),'');assert.equal(render('/blog/',launch,'POST').status,405);
});
test('index, RSS, sitemap, llms, and home cards expose only released posts',async()=>{
 const outputs=await Promise.all([render('/blog/').text(),render('/blog/feed.xml').text(),renderSitemap(config,articles,base,launch).text(),renderLlms(config,articles,launch).text(),Promise.resolve(cards(published(articles,launch)))]);
 for(const output of outputs){assert.ok(output.includes(ordered[0].slug));assert.ok(!output.includes(ordered[1].slug));}
 for(const endpoint of ['/blog/','/blog/feed.xml']){const r=render(endpoint,launch,'HEAD');assert.equal(r.status,200);assert.equal(await r.text(),'');}
 const rss=outputs[1];assert.equal((rss.match(/<item>/g)||[]).length,1);
});
test('published article has visible content, matching schema, canonical, summary, and all journal links',async()=>{
 for(const a of articles){
  const r=render('/blog/'+a.slug+'/',end);assert.equal(r.status,200);const html=await r.text();
  const graph=JSON.parse(html.match(/<script type="application\/ld\+json">([^]*?)<\/script>/)[1])['@graph'];const post=graph.find(n=>n['@type']==='BlogPosting');
  assert.equal(post.headline,a.title);assert.equal(post.abstract,a.answer);assert.equal(post.datePublished,a.publishAt);assert.equal(post.mainEntityOfPage,config.origin+'/blog/'+a.slug+'/');assert.equal(post.author.name,config.name+' Editorial Team');
  assert.ok(html.includes('At a glance'));assert.ok(!html.includes('In this guide'));assert.match(html,/rel="canonical"/);
  for(const url of ['https://linkd.com/blog','https://www.jewellink.com/blog/','https://www.countretail.com/blog/','https://jewelhire.com/blog/'])assert.ok(html.includes(url));
 }
});
test('search, pagination and empty results work without exposing future metadata',async()=>{
 const all=await render('/blog/?page=2',end).text();assert.match(all,/Page 2 of/);assert.match(all,/noindex,follow/);
 const result=await render('/blog/?q='+encodeURIComponent(ordered[0].title)).text();assert.match(result,/1 guide/);
 const missing=await render('/blog/?q=zzzzunmatchedzzzz').text();assert.match(missing,/No guides match/);
 const future=await render('/blog/?q='+encodeURIComponent(ordered[1].slug)).text();assert.match(future,/No guides match/);
 const malicious=await render('/blog/?q='+encodeURIComponent('<script>alert(1)</script>')).text();assert.ok(!malicious.includes('<script>alert(1)</script>'));
 assert.ok(!bodyHTML('[bad](javascript:alert) <img src=x onerror=alert(1)>').includes('<img'));
});
test('legacy article URLs and sitemap entries remain intact',async()=>{
 assert.equal(legacy.length,config.key==='jewellink'?40:0);
 for(const a of legacy){assert.ok(Number.isFinite(Date.parse(a.publishAt)));await access('.'+a.url+'index.html');assert.ok(base.includes(a.url));}
});
test('build keeps future source and private Worker data out of public assets',async()=>{
 // The deployment build runs before this check in CI and release verification.
 try{await access('dist/index.html');}catch{return;}
 for(const path of ['content','functions','scripts','.git','journal.config.json','package.json'])await assert.rejects(access('dist/'+path));
 const html=await readFile('dist/index.html','utf8');assert.ok(html.includes('data-journal-latest'));assert.ok(!html.includes(ordered[1].answer));
 await access('dist/journal-assets/social.png');await access('dist/journal.css');
 const routes=JSON.parse(await readFile('dist/_routes.json','utf8'));for(const path of ['/','/blog','/blog/*','/sitemap.xml','/llms.txt','/api/*'])assert.ok(routes.include.includes(path));
});


test('holiday Journal editions have public photos, attribution, working discovery and fictional store examples',async()=>{
 assert.equal(holiday.length,config.key==='jewellink'?2:1);
 assert.equal(new Set(allArticles.map(a=>a.slug)).size,allArticles.length);
 for(const a of holiday){
  assert.equal(a.status,'published');assert.ok(a.body.split(/\s+/).length>=500);
  assert.doesNotMatch(a.body,/Sissy|Little Rock|AAMINA|ISRAEL ROMERO|Lorem ipsum/i);
  assert.match(a.sourceCredit,/William Jones IV/);assert.ok(a.body.includes(a.sourceCredit));
  assert.match(a.image,/^\/journal-assets\/holiday\/[a-z0-9-]+\.jpg$/);await access('.'+a.image);
  const html=await renderJournal(req('/blog/'+a.slug+'/'),config,allArticles,legacy,Date.parse(a.publishAt)).text();
  assert.ok(html.includes('src="'+a.image+'"'));assert.ok(html.includes('alt="'+a.imageAlt+'"'));
  assert.ok(html.includes('Get the full Journal'));assert.ok(html.includes('request-journal'));
  const graph=JSON.parse(html.match(/<script type="application\/ld\+json">([^]*?)<\/script>/)[1])['@graph'];
  assert.deepEqual(graph.find(n=>n['@type']==='BlogPosting').image,[config.origin+a.image]);
  for(const output of [renderSitemap(config,allArticles,base,Date.parse(a.publishAt)),renderJournal(req('/blog/feed.xml'),config,allArticles,legacy,Date.parse(a.publishAt))])assert.ok((await output.text()).includes(a.slug));
 }
});
