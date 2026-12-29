import { prunePagesMedia } from './pages_media.mjs';

const [pages, site] = process.argv.slice(2);
prunePagesMedia(pages, site);
