import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const gitIn = repository => (...args) => execFileSync('git', args, { cwd: repository, encoding: 'utf8' }).trim();

// Never include unrelated work from the website checkout in a media push.
function requirePushed(repository, git) {
	if (git('rev-list', '--count', '@{upstream}..HEAD') !== '0') {
		throw new Error(`${repository} has unpushed commits; push or remove them before publishing media.`);
	}
}

export function pushPagesMedia(repository, files) {
	const paths = files.map(file => relative(repository, file));
	const git = gitIn(repository);
	requirePushed(repository, git);
	git('add', '--', ...paths);
	if (!git('diff', '--cached', '--name-only', '--', ...paths)) return 'unchanged';
	git('commit', '--quiet', '--message', 'Publish BMSX cartridge media', '--', ...paths);
	git('push', '--quiet');
	return 'pushed';
}

/** Remove the media that no game of the published site uses any more. */
export function prunePagesMedia(repository, site) {
	const git = gitIn(repository);
	const games = JSON.parse(readFileSync(join(site, 'games.json'), 'utf8'));
	const used = new Set(Object.values(games).map(game => new URL(game.cartridge).pathname.slice(1)));
	const unused = git('ls-files', 'bmsx-media').split('\n').filter(path => !used.has(path));
	if (!unused.length) return;
	requirePushed(repository, git);
	git('rm', '--quiet', '--', ...unused);
	git('commit', '--quiet', '--message', 'Remove BMSX media the site no longer uses', '--', ...unused);
	git('push', '--quiet');
}
