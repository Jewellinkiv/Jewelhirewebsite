import {config,articles} from './_lib/journal-data.mjs';
import {published,cards} from './_lib/journal.mjs';
export async function onRequest(context) {
 const response=await context.next();
 if(!response.headers.get('content-type')?.includes('text/html'))return response;
 const headers=new Headers(response.headers);headers.set('Cache-Control','no-store');
 const page=new Response(response.body,{status:response.status,headers});
 return new HTMLRewriter().on('[data-journal-latest]',{element(element){element.setInnerContent(cards(published(articles).slice(0,3)),{html:true});}}).transform(page);
}
