import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { selectTools } from '@literary-universe/sdk/mcp'
import { WRITING_SKILLS } from '../dist/assistant.js'

const root = new URL('../', import.meta.url)
const read = (path) => readFileSync(new URL(path, root), 'utf8')
const plugin = JSON.parse(read('plugin/.claude-plugin/plugin.json'))
// Served by the hosted endpoint itself, not by the SDK.
const HOSTED = ['load-writing-skill', 'load-universe-skill', 'load-persona']
const skills = readdirSync(new URL('plugin/skills', root))

test('the plugin connects to hosted tool categories the SDK knows', () => {
	const url = new URL(plugin.mcpServers['literary-universe'].url)
	assert.equal(url.origin + url.pathname, 'https://literaryuniverse.com/mcp')
	const selection = url.searchParams.get('tools').split(',')
	assert.ok(selection.includes('assistant'))
	const tools = selectTools(selection.filter((entry) => entry !== 'assistant'))
	assert.ok(tools.includes('create-story') && tools.includes('publish-chapter'))
	const marketplace = JSON.parse(read('.claude-plugin/marketplace.json'))
	assert.equal(marketplace.plugins[0].name, plugin.name)
})

test('plugin skills upload to claude.ai and name only real tools and skills', () => {
	const known = new Set([
		...selectTools(['all']),
		...HOSTED,
		...skills,
		plugin.name,
	])
	for (const name of skills) {
		const text = read(`plugin/skills/${name}/SKILL.md`)
		const [, frontmatter, body] = text.match(
			/^---\n([\s\S]*?)\n---\n([\s\S]*)$/,
		)
		const fields = Object.fromEntries(
			frontmatter.split('\n').map((line) => {
				const at = line.indexOf(': ')
				return [line.slice(0, at), line.slice(at + 2)]
			}),
		)
		// claude.ai rejects other keys, a name unlike its folder, and long descriptions.
		assert.deepEqual(Object.keys(fields), ['name', 'description'], name)
		assert.equal(fields.name, name)
		assert.ok(fields.description.length <= 1024, name)
		for (const [, mention] of body.matchAll(/`([a-z]+(?:-[a-z]+)+)`/g))
			assert.ok(known.has(mention), `${name} mentions unknown ${mention}`)
	}
})

test('local and plugin reviews agree on the hosted tasks and local skill paths', () => {
	for (const name of ['writing-feedback', 'encyclopedia-check']) {
		const path = `skills/${name}/SKILL.md`
		const local = read(path)
		const hosted = read(`plugin/${path}`)
		assert.ok(hosted.includes(`.claude/${path}`), name)
		for (const kind of ['story', 'universe']) {
			assert.ok(
				read(`templates/${kind}/AGENTS.md`).includes(`.claude/${path}`),
				kind,
			)
		}
		for (const source of [local, hosted]) {
			for (const field of ['instructions', 'note']) {
				assert.ok(source.includes(`\`${field}\``), `${name} needs ${field}`)
			}
			if (name === 'encyclopedia-check') {
				assert.match(source, /`nextChapterOffset`/)
				assert.match(source, /`reportDiscrepancy`/)
			} else {
				for (const task of WRITING_SKILLS) {
					assert.ok(source.includes(`\`${task}\``), `missing task ${task}`)
				}
			}
		}
	}
})

test('project setup uses the workspace CLI before the local guide exists', () => {
	const setup = read('plugin/skills/setup-project/SKILL.md')
	for (const command of [
		'login',
		'init story',
		'init universe',
		'mcp upgrade',
		'mcp upgrade --yes',
		'skills diff',
		'skills update --yes',
	])
		assert.ok(setup.includes(`lu-workspace ${command}`), command)
	assert.doesNotMatch(setup, /^lu /m)
})

test('plugin skills route local sync through the workspace CLI', () => {
	for (const name of skills) {
		const text = read(`plugin/skills/${name}/SKILL.md`)
		assert.doesNotMatch(text, /\blu sync\b/, name)
		if (name === 'manuscript' || name === 'encyclopedia-edit')
			assert.match(text, /`lu-workspace sync`/, name)
	}
})
