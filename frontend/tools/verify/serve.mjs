import { createServer } from 'node:http';
import { staticSite } from './static-site.mjs';
createServer(staticSite('dist/quest/browser').serve).listen(4173, 'localhost');
