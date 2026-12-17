// Add hashes from one or more released CLI tags. Only the shipped catalog
// can authorize replacements. A project can never declare its own files stock.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'

const file = 'templates/stock.json'
const stock = JSON.parse(readFileSync(file, 'utf8'))
for (const tag of process.argv.slice(2)) {
	if (!/^v\d+\.\d+\.\d+$/.test(tag)) throw Error('Expected a release tag')
	const names = execFileSync(
		'git',
		['ls-tree', '-r', '--name-only', tag, 'skills', 'templates'],
		{ encoding: 'utf8' },
	)
	for (const name of names.split('\n')) {
		// Before vaults, the CLI only generated a story guide.
		const key =
			name === 'templates/AGENTS.md' ? 'templates/story/AGENTS.md' : name
		if (
			!/^(skills\/[^/]+\/SKILL|templates\/(story|universe)\/AGENTS)\.md$/.test(
				key,
			)
		)
			continue
		const text = execFileSync('git', ['show', `${tag}:${name}`])
		const hash = createHash('sha256').update(text).digest('hex')
		stock[key] ??= {}
		stock[key][hash] ??= tag
	}
}
writeFileSync(file, `${JSON.stringify(stock, null, 2)}\n`)
