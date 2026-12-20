import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { pushPagesMedia } from './pages_media.mjs';

test('publish only selected ROMs, once, without pushing other commits', t => {
	const root = mkdtempSync(join(tmpdir(), 'boaz-pages-'));
	t.after(() => rmSync(root, { recursive: true, force: true }));
	const pages = join(root, 'pages');
	const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
	git(root, 'init', '--quiet', '--bare', 'remote.git');
	git(root, 'clone', '--quiet', 'remote.git', 'pages');
	git(pages, 'config', 'user.name', 'Test');
	git(pages, 'config', 'user.email', 'test@example.invalid');
	writeFileSync(join(pages, 'index.html'), 'original');
	git(pages, 'add', 'index.html');
	git(pages, 'commit', '--quiet', '--message', 'root');
	git(pages, 'push', '--quiet', '--set-upstream', 'origin', 'HEAD');
	writeFileSync(join(pages, 'index.html'), 'unrelated local edit');
	git(pages, 'add', 'index.html');
	const media = join(pages, 'bmsx-media', 'example');
	mkdirSync(join(media, 'system'), { recursive: true });
	const files = [join(media, 'cart.rom'), join(media, 'system/bmsx-bios.rom')];
	for (const file of files) writeFileSync(file, 'test');
	assert.equal(pushPagesMedia(pages, files), 'pushed');
	assert.equal(pushPagesMedia(pages, files), 'unchanged');
	const remote = join(root, 'remote.git');
	assert.equal(git(remote, 'show', 'HEAD:index.html'), 'original');
	assert.equal(git(remote, 'rev-list', '--count', 'HEAD'), '2');
	assert.deepEqual(git(remote, 'ls-tree', '-r', '--name-only', 'HEAD').split('\n'), [
		'bmsx-media/example/cart.rom', 'bmsx-media/example/system/bmsx-bios.rom', 'index.html',
	]);
	git(pages, 'commit', '--quiet', '--message', 'unrelated');
	assert.throws(() => pushPagesMedia(pages, files), /unpushed commits/);
});
