import { config, articles, legacy } from '../_lib/journal-data.mjs';
import { renderJournal } from '../_lib/journal.mjs';
export function onRequest({request}) { return renderJournal(request,config,articles,legacy); }
