import { config, articles, baseSitemap } from './_lib/journal-data.mjs';
import { renderSitemap } from './_lib/journal.mjs';
export function onRequest({request}) {
 if(!['GET','HEAD'].includes(request.method)) return new Response('Method not allowed',{status:405,headers:{Allow:'GET, HEAD'}});
 const response=renderSitemap(config,articles, baseSitemap);
 return request.method==='HEAD'?new Response(null,{status:response.status,headers:response.headers}):response;
}
