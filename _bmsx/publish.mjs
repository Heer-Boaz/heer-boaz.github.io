import { copyFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { buildBrowserSite } from 'bmsx-player';
import { pushPagesMedia } from './pages_media.mjs';

const [site, previous, selection, pages] = process.argv.slice(2);
// Without cartridges, only the emulator is replaced.
const roms = selection ? selection.split(',') : [];
if (roms.some(rom => !/(^|\/)[a-z0-9_-]+\.rom$/.test(rom))) {
	throw new Error('Expected comma-separated exported Release cart ROMs named [a-z0-9_-].rom.');
}

const { files, urls } = await buildBrowserSite(site, roms, {
	title: 'Games van Boaz', previous,
	media: {
		directory: join(pages ?? dirname(site), 'bmsx-media'),
		base: new URL('https://heer-boaz.github.io/bmsx-media/'),
	},	// Where the players of the site find each other: signal/, published by deploy_signal.sh.
	netplay: {
		signal: 'wss://boaz-bmsx-signal.azurewebsites.net',
		iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
	},

});
await copyFile(join(import.meta.dirname, 'staticwebapp.config.json'), join(site, 'staticwebapp.config.json'));

if (!pages) {
	console.log('Dry run: assembled https://bmsx.boazpatel.com/ without publishing.');
	for (const url of urls) console.log(url);
	process.exit(0);
}

if (files.length) console.log('GitHub Pages:', pushPagesMedia(pages, files));
// A successful push does not mean Pages serves the new paths yet.
const deadline = Date.now() + 300_000;
await Promise.all(urls.map(async url => {
	for (;;) {
		const response = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(15000) });
		if (response.ok) return;
		if (response.status !== 404 || Date.now() >= deadline) throw new Error(`${url}: HTTP ${response.status}`);
		await delay(5000);
	}
}));
