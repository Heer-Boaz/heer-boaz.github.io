import { execFileSync } from 'node:child_process';
import { relative } from 'node:path';

// Never include unrelated work from the website checkout in a media push.
export function pushPagesMedia(repository, files) {
	const paths = files.map(file => relative(repository, file));
	const git = (...args) => execFileSync('git', args, { cwd: repository, encoding: 'utf8' }).trim();
	if (git('rev-list', '--count', '@{upstream}..HEAD') !== '0') {
		throw new Error(`${repository} has unpushed commits; push or remove them before publishing media.`);
	}
	git('add', '--', ...paths);
	if (!git('diff', '--cached', '--name-only', '--', ...paths)) return 'unchanged';
	git('commit', '--quiet', '--message', 'Publish BMSX cartridge and BIOS media', '--', ...paths);
	git('push', '--quiet');
	return 'pushed';
}
