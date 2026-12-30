import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const cli = fileURLToPath(new URL('../dist/main.js', import.meta.url))
function command(args, env) {
	return new Promise((resolve, reject) => {
		const child = spawn(process.execPath, [cli, ...args], {
			env,
			stdio: ['ignore', 'pipe', 'pipe'],
		})
		let stdout = '',
			stderr = ''
		child.stdout.on('data', (chunk) => {
			stdout += chunk
		})
		child.stderr.on('data', (chunk) => {
			stderr += chunk
		})
		child.on('error', reject)
		child.on('close', (code) => resolve({ code, stdout, stderr }))
	})
}
const lastError = (run) => JSON.parse(run.stderr.trim().split('\n').at(-1))
const page = (nodes) => ({
	nodes,
	pageInfo: { endCursor: null, hasNextPage: false },
})

/** Just enough of Literary Universe for lu init and lu sync. */
function world() {
	return {
		universe: {
			id: 'universe',
			title: 'Deep Sea',
			language: 'en',
			description: 'An ocean world.',
			genre: 'fantasy',
			rating: 'teen',
			license: 'cc-by',
			aiModel: null,
			version: 'uv1',
			translations: [],
		},
		story: {
			id: 'story',
			universeId: 'universe',
			title: 'The Long Night',
			language: 'en',
			description: 'A voyage.',
			genres: ['fantasy'],
			tags: [],
			rating: 'teen',
			license: 'cc-by',
			aiModel: null,
			version: 'sv1',
			translations: [],
		},
		chapter: {
			id: 'chapter',
			storyId: 'story',
			sequence: 0,
			title: 'First Light',
			language: 'en',
			hasDraft: true,
			version: 'v1',
			updatedAt: 't1',
			markdown: 'Dawn.',
		},
		entry: {
			id: 'nemo',
			universeId: 'universe',
			name: 'Nemo',
			categoryTitle: 'Characters',
			language: 'en',
			pronunciation: null,
			tags: [],
			summary: 'A captain.',
			parent: null,
			related: [],
			fields: [
				{
					id: 'f1',
					title: 'Biography',
					type: 'textarea',
					private: false,
					text: 'Born a prince.',
				},
			],
			aiModel: null,
			version: 'ev1',
			released: [],
			editions: [{ language: 'en', version: 'ev1' }],
		},
		comic: {
			id: 'comic',
			universeId: 'universe',
			title: 'Skyward',
			description: 'A tower.',
			format: 'webtoon',
			genres: ['fantasy'],
			chaptersCount: 1,
			pageCountTotal: 3,
			aiModel: null,
		},
	}
}

function answer(state, { operationName, variables }) {
	const { chapter, entry } = state
	const draft = () => ({
		...chapter,
		content: { type: 'doc', content: [{ type: 'paragraph' }] },
	})
	switch (operationName) {
		case 'LuStory':
			return variables.id === 'story' ? state.story : null
		case 'LuUniverse':
			return variables.id === 'universe' ? state.universe : null
		case 'LuStories':
			return page([state.story])
		case 'LuChapters':
			return page([chapter])
		case 'LuDraft':
			return draft()
		case 'LuSaveDraft':
			chapter.markdown = variables.input.markdown
			chapter.version = `${chapter.version}+`
			chapter.updatedAt = `${chapter.updatedAt}+`
			return { version: chapter.version, draft: draft() }
		case 'LuEncyclopediaEntries':
			return page([
				{ ...entry, editions: [{ language: 'en', version: entry.version }] },
			])
		case 'LuEncyclopediaEntry':
			return variables.id === entry.id ? entry : null
		case 'LuCreateEncyclopediaEntry':
			return {
				...entry,
				id: 'created',
				name: variables.input.name,
				categoryTitle: variables.input.categoryTitle,
				summary: variables.input.summary,
				fields: [],
				aiModel: variables.input.aiModel ?? null,
				version: 'new1',
			}
		case 'LuSeries':
			return [{ id: 'series', title: 'Reading order', storyIds: ['story'] }]
		case 'LuComics':
			return page([state.comic])
	}
	throw new Error(`Unexpected ${operationName}`)
}

async function fixture(t) {
	const root = mkdtempSync(join(tmpdir(), 'lu-cli-init-'))
	const state = world()
	const requests = []
	const server = createServer(async (req, res) => {
		let body = ''
		for await (const chunk of req) body += chunk
		// Port scanners (an IDE probing new local ports) send no body; ignore them.
		if (!body) return res.end()
		const request = JSON.parse(body)
		requests.push(request)
		res.setHeader('Content-Type', 'application/json')
		const result = answer(state, request)
		res.end(
			JSON.stringify(
				result === null
					? {
							errors: [
								{ message: 'Not found', extensions: { code: 'NOT_FOUND' } },
							],
						}
					: { data: { result } },
			),
		)
	})
	await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
	t.after(async () => {
		await new Promise((resolve) => server.close(resolve))
		rmSync(root, { recursive: true, force: true })
	})
	const env = {
		...process.env,
		LU_TOKEN: 'lu_test_fixture',
		LU_BASE_URL: `http://127.0.0.1:${server.address().port}`,
		GIT_AUTHOR_NAME: 'Test',
		GIT_AUTHOR_EMAIL: 'test@example.test',
		GIT_COMMITTER_NAME: 'Test',
		GIT_COMMITTER_EMAIL: 'test@example.test',
	}
	const folder = join(root, 'workspace')
	const read = (file) => readFileSync(join(folder, file), 'utf8')
	const write = (file, text) => {
		mkdirSync(join(folder, file, '..'), { recursive: true })
		writeFileSync(join(folder, file), text)
	}
	return {
		folder,
		read,
		write,
		state,
		requests,
		baseUrl: env.LU_BASE_URL,
		run: (args) => command(args, env),
		env,
	}
}

test('lu init story syncs into an existing folder and writes the agent workspace once', {
	timeout: 30_000,
}, async (t) => {
	const { folder, read, write, run, baseUrl } = await fixture(t)
	write(
		'.claude/settings.json',
		'{"permissions":{"allow":["Bash(lu status)"]}}',
	)
	write('.obsidian/app.json', '{}')
	write('Ideas.md', 'My own notes.\n')
	const first = await run(['init', 'story', 'story', '--directory', folder])
	assert.equal(first.code, 0, first.stderr)
	const report = JSON.parse(first.stdout)
	assert.equal(report.kind, 'story')
	assert.equal(report.title, 'The Long Night')
	// The folder held the author's files (and .obsidian/): no repository is made.
	assert.equal(report.git, 'skipped')
	assert.ok(!existsSync(join(folder, '.git')))
	assert.deepEqual(report.sync.created.sort(), [
		'01 First Light.md',
		'Story.md',
	])
	assert.deepEqual(report.written.sort(), [
		'.claude/settings.json',
		'.claude/skills/chapter-draft/SKILL.md',
		'.claude/skills/continuity-check/SKILL.md',
		'.claude/skills/encyclopedia-check/SKILL.md',
		'.claude/skills/session-handoff/SKILL.md',
		'.claude/skills/story-review/SKILL.md',
		'.claude/skills/world-rules/SKILL.md',
		'.claude/skills/writing-feedback/SKILL.md',
		'.codex/config.toml',
		'.gitignore',
		'.mcp.json',
		'AGENTS.md',
		'CLAUDE.md',
	])
	assert.deepEqual(JSON.parse(read('.lu/vault.json')), {
		version: 1,
		baseUrl,
		scope: { kind: 'story', storyId: 'story' },
	})
	assert.match(
		read('01 First Light.md'),
		/^---\nlu_kind: chapter\n[\s\S]*\n---\n\nDawn\.\n$/,
	)
	assert.equal(read('Ideas.md'), 'My own notes.\n')
	const agents = read('AGENTS.md')
	assert.match(
		agents,
		/"The Long Night"\n\(id `story`\), set up by `lu init story`/,
	)
	assert.match(agents, /ai_model: <your exact model id>/)
	// The overview notes are outside the folder; the agent learns their commands.
	assert.match(agents, /`lu story notes story` prints them/)
	assert.match(agents, /`lu story notes update story --concept/)
	assert.ok(!agents.includes('{{'))
	assert.equal(read('CLAUDE.md'), '@AGENTS.md\n')
	assert.deepEqual(JSON.parse(read('.mcp.json')), {
		mcpServers: {
			'literary-universe': {
				command: 'lu-workspace',
				args: ['mcp', '--url', baseUrl],
			},
		},
	})
	assert.deepEqual(JSON.parse(read('.claude/settings.json')), {
		permissions: { allow: ['Bash(lu status)'] },
		enabledMcpjsonServers: ['literary-universe'],
	})
	assert.equal(
		read('.codex/config.toml'),
		`[mcp_servers.literary-universe]\ncommand = "lu-workspace"\nargs = ["mcp","--url",${JSON.stringify(baseUrl)}]\n`,
	)
	assert.equal(read('.gitignore'), '.lu/lock\n')
	assert.match(
		read('.claude/skills/story-review/SKILL.md'),
		/^---\nname: story-review\n/,
	)

	writeFileSync(join(folder, 'AGENTS.md'), 'Mine.\n')
	const again = await run(['init', 'story', 'story', '--directory', folder])
	assert.equal(again.code, 0, again.stderr)
	assert.deepEqual(JSON.parse(again.stdout).written, [])
	assert.equal(JSON.parse(again.stdout).git, 'skipped')
	assert.equal(read('AGENTS.md'), 'Mine.\n')

	const other = await run([
		'init',
		'universe',
		'universe',
		'--directory',
		folder,
	])
	assert.equal(other.code, 1)
	assert.equal(lastError(other).code, 'INVALID_PROJECT')
	const missing = await run([
		'init',
		'story',
		'nothing',
		'--directory',
		join(folder, 'x'),
	])
	assert.equal(missing.code, 1)
	assert.equal(lastError(missing).code, 'NOT_FOUND')
	assert.ok(!existsSync(join(folder, 'x')))
})

test('mcp upgrade previews and replaces only stock launchers without syncing', {
	timeout: 30000,
}, async (t) => {
	const { folder, read, write, run, baseUrl, requests, env } = await fixture(t)
	const upgrade = (...flags) =>
		run(['mcp', 'upgrade', '--directory', folder, ...flags])
	assert.equal(lastError(await upgrade('--yes')).code, 'NOT_A_VAULT')
	assert.equal(
		lastError(await upgrade('--tools', 'stories', '--yes')).code,
		'BAD_USER_INPUT',
	)
	const first = await run([
		'init',
		'universe',
		'universe',
		'--directory',
		folder,
		'--url',
		`${baseUrl}/`,
	])
	assert.equal(first.code, 0, first.stderr)
	const count = requests.length
	env.LU_BASE_URL = 'https://other.invalid'
	const files = ['.mcp.json', '.codex/config.toml']
	const current = files.map(read)
	assert.ok(current.every((text) => text.includes('"lu-workspace"')))
	assert.match(read('AGENTS.md'), /lu-workspace/)
	const old = current.map((text) =>
		text.replace('"lu-workspace"', '"lu"').replaceAll('\n', '\r\n'),
	)
	for (const [i, file] of files.entries()) write(file, old[i])
	const preview = await upgrade()
	assert.equal(preview.code, 0, preview.stderr)
	assert.deepEqual(JSON.parse(preview.stdout).outdated, files)
	assert.deepEqual(files.map(read), old)
	const applied = await upgrade('--yes')
	assert.equal(applied.code, 0, applied.stderr)
	assert.deepEqual(JSON.parse(applied.stdout).updated, files)
	assert.deepEqual(
		files.map(read),
		current.map((text) => text.replaceAll('\n', '\r\n')),
	)
	assert.deepEqual(JSON.parse((await upgrade('--yes')).stdout).updated, [])

	const custom = [
		old[0].replace(baseUrl, 'https://other.invalid'),
		`${old[1]}# private settings`,
	]
	for (const [i, file] of files.entries()) write(file, custom[i])
	const skipped = await upgrade('--yes')
	assert.deepEqual(JSON.parse(skipped.stdout).customized, files)
	assert.ok(!skipped.stdout.includes('private settings'))
	assert.deepEqual(files.map(read), custom)
	rmSync(join(folder, files[0]))
	assert.deepEqual(JSON.parse((await upgrade('--yes')).stdout).updated, [])
	assert.ok(!existsSync(join(folder, files[0])))

	// A linked Codex directory must stop the upgrade before either file changes.
	write(files[0], old[0])
	rmSync(join(folder, '.codex'), { recursive: true })
	const external = join(folder, 'elsewhere')
	mkdirSync(external)
	symlinkSync(external, join(folder, '.codex'), 'junction')
	assert.equal((await upgrade('--yes')).code, 1)
	assert.equal(read(files[0]), old[0])
	assert.equal(requests.length, count)
})

test('writing skills use the workspace CLI even with a custom project guide', async (t) => {
	const { write, read, folder, run } = await fixture(t)
	write('AGENTS.md', 'My own instructions.')
	const result = await run(['init', 'story', 'story', '--directory', folder])
	assert.equal(result.code, 0, result.stderr)
	assert.equal(read('AGENTS.md'), 'My own instructions.')
	const skills = JSON.parse(result.stdout).written.filter((file) =>
		file.endsWith('/SKILL.md'),
	)
	assert.ok(skills.length)
	for (const file of skills) assert.doesNotMatch(read(file), /`lu /, file)
	assert.match(
		read('.claude/skills/writing-feedback/SKILL.md'),
		/`lu-workspace status`/,
	)
})

test('mcp upgrade checks the requested deployment and preserves the original URL spelling', {
	timeout: 30000,
}, async (t) => {
	const { folder, read, write, run, requests } = await fixture(t)
	const baseUrl = 'https://example.test/workshop'
	const url = 'https://EXAMPLE.test:443/workshop//'
	write(
		'.lu/vault.json',
		JSON.stringify({
			version: 1,
			baseUrl,
			scope: { kind: 'story', storyId: 'story' },
		}),
	)
	const args = ['mcp', '--url', url]
	const json = `${JSON.stringify({ mcpServers: { 'literary-universe': { command: 'lu', args } } }, null, 2)}\n`
	const toml = `[mcp_servers.literary-universe]\ncommand = "lu"\nargs = ${JSON.stringify(args)}\n`
	write('.mcp.json', json)
	write('.codex/config.toml', toml)
	const upgrade = (...flags) =>
		run(['mcp', 'upgrade', '--directory', folder, ...flags])
	const preview = await upgrade()
	assert.deepEqual(JSON.parse(preview.stdout).outdated, [
		'.mcp.json',
		'.codex/config.toml',
	])
	const refused = await upgrade('--url', `${baseUrl}/other`, '--yes')
	assert.equal(lastError(refused).code, 'DEPLOYMENT_MISMATCH')
	assert.equal(read('.mcp.json'), json)
	assert.equal(read('.codex/config.toml'), toml)
	const applied = await upgrade('--url', url, '--yes')
	assert.equal(applied.code, 0, applied.stderr)
	assert.equal(read('.mcp.json'), json.replace('"lu"', '"lu-workspace"'))
	assert.equal(
		read('.codex/config.toml'),
		toml.replace('"lu"', '"lu-workspace"'),
	)
	assert.deepEqual(JSON.parse((await upgrade()).stdout).customized, [])
	for (const bad of [
		'not a URL',
		'https://user@example.test/workshop',
		`${baseUrl}?key=secret`,
		`${baseUrl}#fragment`,
	]) {
		const invalid = await upgrade('--url', bad, '--yes')
		assert.equal(lastError(invalid).code, 'DEPLOYMENT_MISMATCH')
		assert.ok(!invalid.stderr.includes('secret'))
		const custom = json.replace(url, bad)
		write('.mcp.json', custom)
		const result = await upgrade('--yes')
		assert.deepEqual(JSON.parse(result.stdout).customized, ['.mcp.json'])
		assert.equal(read('.mcp.json'), custom)
	}
	assert.equal(requests.length, 0)
})

test('lu init needs the kind without a terminal and never contacts the server for it', async () => {
	const env = {
		...process.env,
		LU_TOKEN: 'lu_test_fixture',
		LU_BASE_URL: 'http://127.0.0.1:9',
	}
	for (const args of [['init'], ['init', 'story-id']]) {
		const run = await command(args, env)
		assert.equal(run.code, 1)
		const error = JSON.parse(run.stderr)
		assert.equal(error.code, 'INIT_KIND_REQUIRED')
		assert.match(error.message, /lu init story ID/)
		assert.match(error.message, /lu init universe ID/)
	}
})

test('lu init universe lays out the universe, and lu status and lu sync push edits and new notes', {
	timeout: 30_000,
}, async (t) => {
	const { folder, read, write, run, state, requests } = await fixture(t)
	write('Daily/2026-11-21.md', '# Today\n')
	write('node_modules/pkg/README.md', 'Not a note.\n')
	const init = await run([
		'init',
		'universe',
		'universe',
		'--directory',
		folder,
	])
	assert.equal(init.code, 0, init.stderr)
	const { sync } = JSON.parse(init.stdout)
	assert.deepEqual(sync.created.sort(), [
		'Comics/Skyward.md',
		'Encyclopedia/Characters/Nemo.md',
		'Series.md',
		'Stories/The Long Night/01 First Light.md',
		'Stories/The Long Night/Story.md',
		'Universe.md',
	])
	assert.match(read('AGENTS.md'), /set up by `lu init universe`/)
	assert.match(read('AGENTS.md'), /`lu universe notes \w+` prints them/)
	assert.match(read('AGENTS.md'), /Encyclopedia\/<category>\/<name>\.md/)
	assert.match(
		read('Encyclopedia/Characters/Nemo.md'),
		/A captain\.\n\n## Biography\n\nBorn a prince\.\n$/,
	)
	assert.match(read('Series.md'), /1\. \[\[The Long Night\]\]/)
	assert.equal(read('Daily/2026-11-21.md'), '# Today\n')

	const status = (args = []) =>
		run(['status', '--directory', folder, ...args]).then((result) => {
			assert.equal(result.code, 0, result.stderr)
			return JSON.parse(result.stdout)
		})
	assert.deepEqual(await status(), [])
	const chapter = 'Stories/The Long Night/01 First Light.md'
	write(
		chapter,
		read(chapter)
			.replace(
				'lu_kind: chapter',
				'lu_kind: chapter\nai_model: claude-opus-5-5',
			)
			.replace('Dawn.', 'Dawn broke.'),
	)
	write(
		'Encyclopedia/Characters/Ned Land.md',
		'---\nlu_kind: entry\nai_model: claude-opus-5-5\n---\n\nA harpooner.\n',
	)
	assert.deepEqual(await status(), [
		{
			path: 'Encyclopedia/Characters/Ned Land.md',
			kind: 'entry',
			state: 'new',
		},
		{ path: chapter, kind: 'chapter', state: 'edited' },
	])

	requests.length = 0
	const pushed = await run(['sync', '--directory', folder])
	assert.equal(pushed.code, 0, pushed.stderr)
	assert.deepEqual(JSON.parse(pushed.stdout).pushed.sort(), [
		'Encyclopedia/Characters/Ned Land.md',
		chapter,
	])
	const save = requests.find((r) => r.operationName === 'LuSaveDraft')
	assert.equal(save.variables.input.markdown, 'Dawn broke.')
	assert.equal(save.variables.input.aiModel, 'claude-opus-5-5')
	assert.equal(save.variables.input.expectedVersion, 'v1')
	const created = requests.find(
		(r) => r.operationName === 'LuCreateEncyclopediaEntry',
	)
	assert.deepEqual(created.variables.input, {
		universeId: 'universe',
		name: 'Ned Land',
		categoryTitle: 'Characters',
		tags: [],
		relatedAdd: [],
		summary: 'A harpooner.',
		fields: [],
		aiModel: 'claude-opus-5-5',
	})
	assert.deepEqual(await status(), [])

	// The chapter changes on both sides: the note stays, the copy waits beside it.
	write(chapter, read(chapter).replace('Dawn broke.', 'Dawn broke late.'))
	state.chapter.markdown = 'Night fell.'
	state.chapter.version = 'v9'
	state.chapter.updatedAt = 't9'
	const conflicted = await run(['sync', '--directory', folder])
	assert.equal(conflicted.code, 1)
	assert.equal(JSON.parse(conflicted.stdout).conflicts.length, 1)
	assert.match(
		read('Stories/The Long Night/01 First Light (Literary Universe).md'),
		/Night fell\./,
	)
	assert.match(read(chapter), /Dawn broke late\./)
	assert.deepEqual(await status(), [
		{ path: chapter, kind: 'chapter', state: 'conflict' },
	])
})

test('legacy commands refuse a vault folder and lu sync refuses other folders', {
	timeout: 30_000,
}, async (t) => {
	const { folder, run, requests } = await fixture(t)
	const init = await run(['init', 'story', 'story', '--directory', folder])
	assert.equal(init.code, 0, init.stderr)
	requests.length = 0
	for (const args of [
		['push', '--directory', folder],
		['refresh', '--directory', folder],
		['pull', 'story', '--directory', folder],
	]) {
		const result = await run(args)
		assert.equal(result.code, 1)
		const error = JSON.parse(result.stderr)
		assert.equal(error.code, 'VAULT_FOLDER')
		assert.match(error.message, /lu sync/)
	}
	assert.equal(requests.length, 0)
	const plain = join(folder, '..', 'plain')
	mkdirSync(plain)
	const sync = await run(['sync', '--directory', plain])
	assert.equal(sync.code, 1)
	assert.equal(JSON.parse(sync.stderr).code, 'NOT_A_VAULT')

	// A lu pull folder takes lu init only for its own story.
	const legacy = join(folder, '..', 'legacy')
	const pull = await run(['pull', 'story', '--directory', legacy])
	assert.equal(pull.code, 0, pull.stderr)
	const other = await run([
		'init',
		'universe',
		'universe',
		'--directory',
		legacy,
	])
	assert.equal(other.code, 1)
	assert.equal(lastError(other).code, 'INVALID_PROJECT')
	const same = await run(['init', 'story', 'story', '--directory', legacy])
	assert.equal(same.code, 0, same.stderr)
	assert.ok(existsSync(join(legacy, '01 First Light.md')))
})

test('lu init binds agent configs to --url without an inherited deployment', {
	timeout: 30_000,
}, async (t) => {
	const { folder, read, baseUrl, env } = await fixture(t)
	delete env.LU_BASE_URL
	const result = await command(
		['init', 'story', 'story', '--directory', folder, '--url', baseUrl],
		env,
	)
	assert.equal(result.code, 0, result.stderr)
	const { args } = JSON.parse(read('.mcp.json')).mcpServers['literary-universe']
	assert.deepEqual(args, ['mcp', '--url', baseUrl])
	assert.ok(read('.codex/config.toml').includes(JSON.stringify(baseUrl)))
	assert.match(read('AGENTS.md'), /append `--url`/)
	assert.match(read('AGENTS.md'), /\.mcp\.json/)
	const sync = await command(
		['sync', '--directory', folder, ...args.slice(1)],
		env,
	)
	assert.equal(sync.code, 0, sync.stderr)
	for (const command_ of [
		['init', 'story', 'story', '--directory', folder],
		['sync', '--directory', folder],
	]) {
		const wrong = await command([...command_, '--url', `${baseUrl}/other`], env)
		assert.equal(wrong.code, 1)
		assert.equal(JSON.parse(wrong.stderr).code, 'DEPLOYMENT_MISMATCH')
	}
})

const installed = (name) => `.claude/skills/${name}/SKILL.md`
const released = (name) =>
	readFileSync(
		new URL(`./fixtures/skills-v0.7/${name}.md`, import.meta.url),
		'utf8',
	)
const skills = async (project, action, ...options) => {
	const result = await project.run([
		'skills',
		action,
		'--directory',
		project.folder,
		...options,
	])
	assert.equal(result.code, 0, result.stderr)
	return JSON.parse(result.stdout)
}

test('skills diff previews a 0.7 project and update only touches released or missing guidance offline', {
	timeout: 30000,
}, async (t) => {
	const project = await fixture(t)
	const { read, write, requests, baseUrl } = project
	write(
		'.lu/vault.json',
		JSON.stringify({
			version: 1,
			baseUrl,
			scope: { kind: 'story', storyId: 'story' },
		}),
	)
	const oldGuide = released('story')
		.replaceAll('{{title}}', 'Léa & $1')
		.replaceAll('{{id}}', 'story')
	write('AGENTS.md', oldGuide)
	const continuity = installed('continuity-check')
	const oldSkill = released('continuity-check').replaceAll('\n', '\r\n')
	write(continuity, oldSkill)
	const keep = {
		[installed('story-review')]: 'My private style guide.',
		[installed('custom')]: 'My skill',
		'CLAUDE.md': 'Project brief',
		'RULES.md': 'My rules',
		'HISTORY.md': 'Still open',
		'01 Dawn.md': '---\nlu_kind: chapter\ntitle: Dawn\n---\nUnsent.',
		'Story.md': '---\nlu_kind: story\nlu_id: story\ncover: art.png\n---\n',
		'art.png': 'Changed cover',
	}
	for (const [path, text] of Object.entries(keep)) write(path, text)
	const { changes } = await skills(project, 'diff')
	const byPath = Object.fromEntries(changes.map((item) => [item.path, item]))
	assert.equal(byPath['AGENTS.md'].status, 'outdated')
	assert.equal(byPath[continuity].status, 'outdated')
	assert.match(byPath[continuity].patch, /\+## Revision impact/)
	assert.equal(byPath[installed('story-review')].status, 'customized')
	assert.equal(byPath[installed('chapter-draft')].status, 'missing')
	assert.equal(byPath[installed('session-handoff')].status, 'missing')
	assert.ok(!byPath[installed('custom')])
	const preview = await skills(project, 'update')
	assert.deepEqual(preview.updated, [])
	assert.equal(read('AGENTS.md'), oldGuide)
	assert.equal(read(continuity), oldSkill)
	assert.ok(!existsSync(join(project.folder, installed('chapter-draft'))))
	const result = await skills(project, 'update', '--yes')
	assert.ok(!JSON.stringify(result).includes('My private style guide.'))
	assert.deepEqual(
		result.updated,
		changes
			.filter((item) => item.status !== 'customized')
			.map((item) => item.path),
	)
	assert.match(read('AGENTS.md'), /^# Léa & \$1\n/)
	assert.match(read('AGENTS.md'), /lu story notes story/)
	assert.match(read('AGENTS.md'), /Review without saving/)
	assert.match(read('AGENTS.md'), /session-handoff/)
	assert.match(read(installed('chapter-draft')), /session-handoff/)
	assert.match(read(continuity), /## Revision impact\r\n/)
	assert.match(read(installed('writing-feedback')), /Local review \(default\)/)
	for (const [path, text] of Object.entries(keep))
		assert.equal(read(path), text)
	assert.deepEqual((await skills(project, 'update', '--yes')).updated, [])
	assert.equal(requests.length, 0)
})

test('skills preserve a customized universe guide and repair a missing skill without syncing', {
	timeout: 30000,
}, async (t) => {
	const project = await fixture(t)
	const { folder, read, write, run, requests } = project
	const first = await run([
		'init',
		'universe',
		'universe',
		'--directory',
		folder,
	])
	assert.equal(first.code, 0, first.stderr)
	const count = requests.length
	assert.deepEqual((await skills(project, 'diff')).changes, [])
	const custom = `${read('AGENTS.md')}\nAlways ask me first.\n`
	write('AGENTS.md', custom)
	const chapter = 'Stories/The Long Night/01 First Light.md'
	const edited = read(chapter).replace('Dawn.', 'Changed.')
	write(chapter, edited)
	const path = installed('continuity-check')
	rmSync(join(folder, path))
	assert.deepEqual((await skills(project, 'update', '--yes')).updated, [path])
	assert.equal(read(chapter), edited)
	assert.equal(read('AGENTS.md'), custom)
	assert.match(read(path), /Revision impact/)
	assert.equal(requests.length, count)
})

test('skills refuse a non-vault, unknown action and linked skill directories before writing', {
	timeout: 30000,
}, async (t) => {
	const { folder, run, write, baseUrl } = await fixture(t)
	const cmd = (action) =>
		run(['skills', action, '--yes', '--directory', folder])
	assert.equal(lastError(await cmd('update')).code, 'NOT_A_VAULT')
	assert.equal(lastError(await cmd('install')).code, 'BAD_USER_INPUT')
	assert.equal(lastError(await cmd('diff')).code, 'BAD_USER_INPUT')
	const scoped = await run([
		'skills',
		'update',
		'--yes',
		'--skill',
		'story-review',
		'--directory',
		folder,
	])
	assert.equal(lastError(scoped).code, 'BAD_USER_INPUT')
	write(
		'.lu/vault.json',
		JSON.stringify({
			version: 1,
			baseUrl,
			scope: { kind: 'universe', universeId: 'u' },
		}),
	)
	const elsewhere = join(folder, 'elsewhere')
	mkdirSync(elsewhere)
	symlinkSync(elsewhere, join(folder, '.claude'), 'junction')
	assert.equal(lastError(await cmd('update')).code, 'UNSAFE_SKILL_PATH')
	assert.ok(!existsSync(join(folder, 'AGENTS.md')))
	assert.ok(!existsSync(join(elsewhere, 'skills')))
})

test('updates recheck the file after the preview', async (t) => {
	const { skillChanges, applyChanges } = await import('../dist/skills.js')
	const { folder, write, read, baseUrl } = await fixture(t)
	const config = { version: 1, baseUrl, scope: { kind: 'story', storyId: 's' } }
	write(
		'AGENTS.md',
		released('story').replaceAll('{{title}}', 'Léa').replaceAll('{{id}}', 's'),
	)
	const changes = await skillChanges(folder, config)
	assert.equal(changes[0].status, 'outdated')
	write('AGENTS.md', 'New work')
	assert.throws(() => applyChanges(folder, changes), { code: 'SKILL_CHANGED' })
	assert.equal(read('AGENTS.md'), 'New work')
})

test('a session handoff survives a new session and stays out of sync in both layouts', {
	timeout: 30000,
}, async (t) => {
	for (const kind of ['story', 'universe']) {
		const { folder, write, read, requests, run } = await fixture(t)
		const command = async (...args) => {
			const result = await run([...args, '--directory', folder])
			assert.equal(result.code, 0, result.stderr)
			return JSON.parse(result.stdout)
		}
		await command('init', kind, kind)
		assert.match(read('AGENTS.md'), /session-handoff/)
		assert.match(read(installed('session-handoff')), /## Resume \(read only\)/)
		assert.ok(!existsSync(join(folder, 'HISTORY.md')))
		const history =
			'Older notes.\n\n2026-12-17 · The Long Night (story) · en · First Light (chapter)\nIvo paused. Check the warning. Held locally.\n'
		const rules = 'The Long Night · Ivo · en — keep the pauses.\n'
		write('HISTORY.md', history)
		write('RULES.md', rules)
		const chapter =
			kind === 'story'
				? '01 First Light.md'
				: 'Stories/The Long Night/01 First Light.md'
		write(chapter, read(chapter).replace('Dawn.', 'Ivo paused.'))
		requests.length = 0
		assert.deepEqual(await command('status'), [
			{ path: chapter, kind: 'chapter', state: 'edited' },
		])
		assert.deepEqual((await command('skills', 'update', '--yes')).updated, [])
		assert.equal(requests.length, 0)
		assert.deepEqual((await command('sync')).pushed, [chapter])
		assert.equal(JSON.stringify(requests).includes('Check the warning'), false)
		assert.equal(JSON.stringify(requests).includes('keep the pauses'), false)
		assert.equal(read('HISTORY.md'), history)
		assert.equal(read('RULES.md'), rules)
	}
})

test('generated guides keep multiline metadata out of instructions and reject unsafe IDs', {
	timeout: 30000,
}, async (t) => {
	const project = await fixture(t)
	const { folder, write, read, run, state, baseUrl } = project
	state.story.title = 'Book\n## Injected heading'
	const first = await run(['init', 'story', 'story', '--directory', folder])
	assert.equal(first.code, 0, first.stderr)
	assert.match(read('AGENTS.md'), /^# story\n/)
	assert.doesNotMatch(read('AGENTS.md'), /Injected heading/)
	rmSync(join(folder, 'AGENTS.md'))
	await skills(project, 'update', '--yes')
	assert.doesNotMatch(read('AGENTS.md'), /Injected heading/)
	write(
		'.lu/vault.json',
		JSON.stringify({
			version: 1,
			baseUrl,
			scope: { kind: 'story', storyId: 'story; command' },
		}),
	)
	const result = await run(['skills', 'update', '--yes', '--directory', folder])
	assert.equal(lastError(result).code, 'INVALID_PROJECT')
})

test('an edit late in the preview prevents earlier files from being installed', async (t) => {
	const { skillChanges, applyChanges } = await import('../dist/skills.js')
	const { folder, write, read, baseUrl } = await fixture(t)
	const config = { version: 1, baseUrl, scope: { kind: 'story', storyId: 's' } }
	write('Story.md', '# A book')
	const changes = await skillChanges(folder, config)
	const path = changes.at(-1).path
	write(path, 'Local changes')
	assert.throws(() => applyChanges(folder, changes), { code: 'SKILL_CHANGED' })
	assert.equal(read(path), 'Local changes')
	assert.equal(existsSync(join(folder, 'AGENTS.md')), false)
})

test('after migration the legacy 0.4 story guide and continuity skill are recognized', {
	timeout: 30000,
}, async (t) => {
	const project = await fixture(t)
	const { write, read, requests, baseUrl } = project
	const legacy = (name) =>
		readFileSync(
			new URL(`./fixtures/skills-v0.4/${name}.md`, import.meta.url),
			'utf8',
		)
	write(
		'.lu/vault.json',
		JSON.stringify({
			version: 1,
			baseUrl,
			scope: { kind: 'story', storyId: 'story' },
		}),
	)
	write(
		'AGENTS.md',
		legacy('story')
			.replaceAll('{{title}}', 'My story')
			.replaceAll('{{id}}', 'story'),
	)
	write(installed('continuity-check'), legacy('continuity-check'))
	const { updated } = await skills(project, 'update', '--yes')
	assert.ok(updated.includes('AGENTS.md'))
	assert.ok(updated.includes(installed('continuity-check')))
	assert.match(read('AGENTS.md'), /session-handoff/)
	assert.match(read(installed('continuity-check')), /Revision impact/)
	assert.equal(requests.length, 0)
})

test('editing the guide during staging keeps the new work and removes the temporary file', async (t) => {
	const { default: fs } = await import('node:fs')
	const { skillChanges, applyChanges } = await import('../dist/skills.js')
	const { folder, write, read, baseUrl } = await fixture(t)
	const config = { version: 1, baseUrl, scope: { kind: 'story', storyId: 's' } }
	write(
		'AGENTS.md',
		released('story').replaceAll('{{title}}', 'Léa').replaceAll('{{id}}', 's'),
	)
	const changes = await skillChanges(folder, config)
	const save = fs.writeFileSync
	try {
		fs.writeFileSync = (path, ...args) => {
			save(path, ...args)
			if (String(path).startsWith(join(folder, 'AGENTS.md.')))
				save(join(folder, 'AGENTS.md'), 'Concurrent edit')
		}
		assert.throws(() => applyChanges(folder, changes), {
			code: 'SKILL_CHANGED',
		})
	} finally {
		fs.writeFileSync = save
	}
	assert.equal(read('AGENTS.md'), 'Concurrent edit')
	assert.deepEqual(fs.readdirSync(folder), ['AGENTS.md'])
})

test('upgrading a universe guide preserves the title and all universe ID references', {
	timeout: 30000,
}, async (t) => {
	const project = await fixture(t)
	const { read, write, baseUrl } = project
	write(
		'.lu/vault.json',
		JSON.stringify({
			version: 1,
			baseUrl,
			scope: { kind: 'universe', universeId: 'u1' },
		}),
	)
	write(
		'AGENTS.md',
		released('universe')
			.replaceAll('{{title}}', 'Oceán')
			.replaceAll('{{id}}', 'u1'),
	)
	const { updated } = await skills(project, 'update', '--yes')
	assert.ok(updated.includes('AGENTS.md'))
	const guide = read('AGENTS.md')
	assert.match(guide, /^# Oceán\n/)
	assert.match(guide, /lu story create --universe u1/)
	assert.match(guide, /lu universe notes update u1/)
	assert.deepEqual((await skills(project, 'diff')).changes, [])
})

test('missing guides use a matching local title or fall back to the ID without touching draft metadata', {
	timeout: 30000,
}, async (t) => {
	const project = await fixture(t)
	const { read, write, baseUrl, folder } = project
	write(
		'.lu/vault.json',
		JSON.stringify({
			version: 1,
			baseUrl,
			scope: { kind: 'story', storyId: 's1' },
		}),
	)
	for (const [title, expected] of [
		['"Book 1: Dawn"', 'Book 1: Dawn'],
		['Book 1: Dawn', 's1'],
		['"  "', 's1'],
		['|-\n  Line 1\n  Line 2', 's1'],
	]) {
		const note = `---\nlu_kind: story\nlu_id: s1\ntitle: ${title}\n---\n`
		write('Story.md', note)
		await skills(project, 'update', '--yes')
		assert.equal(read('AGENTS.md').split('\n')[0], `# ${expected}`)
		assert.equal(read('Story.md'), note)
		assert.deepEqual((await skills(project, 'diff')).changes, [])
		rmSync(join(folder, 'AGENTS.md'))
	}
})
