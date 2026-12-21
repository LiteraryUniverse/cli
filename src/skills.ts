import { randomUUID } from 'node:crypto'
import fs, {
	lstatSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	renameSync,
	unlinkSync,
} from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { LiteraryUniverseApiError } from '@literary-universe/sdk'
import {
	sha256,
	splitNote,
	type VaultConfig,
} from '@literary-universe/sdk/vault'
import { createPatch } from 'diff'
import { parse, stringify } from 'yaml'

const assets = fileURLToPath(new URL('../', import.meta.url))
const bundled = (file: string) => readFileSync(join(assets, file), 'utf8')
type Kind = 'story' | 'universe'

export function skillFiles() {
	return readdirSync(join(assets, 'skills'))
		.sort()
		.map((name) => {
			const source = `skills/${name}/SKILL.md`
			return { source, path: `.claude/${source}`, text: bundled(source) }
		})
}

const templatePath = (kind: Kind) => `templates/${kind}/AGENTS.md`
const render = (text: string, title: string, id: string) =>
	text.replace(/{{(title|id)}}/g, (_, field) =>
		field === 'title' ? title : id,
	)

export function projectGuide(kind: Kind, title: string, id: string) {
	// IDs appear in command examples and titles in Markdown headings.
	if (typeof id !== 'string' || !/^[a-zA-Z0-9_][a-zA-Z0-9_-]*$/.test(id))
		throw new LiteraryUniverseApiError(
			'INVALID_PROJECT',
			'Invalid story or universe ID',
		)
	const safeTitle =
		!title.trim() || /[\p{Cc}\p{Zl}\p{Zp}]/u.test(title) ? id : title
	return render(bundled(templatePath(kind)), safeTitle, id)
}

// Undo only the substitutions in released guides. Require an exact round trip
// before trusting a hash, even for short IDs that also occur in ordinary text.
function originalGuide(text: string, kind: Kind, title: string, id: string) {
	let template = text
		.replace(`# ${title}\n`, '# {{title}}\n')
		.replace(
			`Literary Universe ${kind} "${title}"`,
			`Literary Universe ${kind} "{{title}}"`,
		)
	for (const [prefix, suffix] of [
		['(id `', '`'],
		['lu story create --universe ', '`'],
		[`lu ${kind} notes update `, ' '],
		[`lu ${kind} notes `, '`'],
	])
		template = template.replaceAll(
			prefix + id + suffix,
			`${prefix}{{id}}${suffix}`,
		)
	return render(template, title, id) === text ? template : undefined
}

// lstat every component, including dangling links and directory junctions.
// The only destination names come from this package.
export function local(root: string, path: string) {
	const destination = join(root, path)
	let target = root
	for (const part of path.split('/')) {
		target = join(target, part)
		const info = lstatSync(target, { throwIfNoEntry: false })
		if (!info) return undefined
		if (
			info.isSymbolicLink() ||
			(target === destination ? !info.isFile() : !info.isDirectory())
		)
			throw new LiteraryUniverseApiError(
				'UNSAFE_SKILL_PATH',
				`Expected a regular file and real directories for ${path}`,
			)
	}
	return readFileSync(target, 'utf8')
}

type Change = {
	path: string
	status: 'missing' | 'outdated' | 'customized'
	before?: string
	after: string
	stockSince?: string
}

function noteTitle(note: string, kind: Kind, id: string) {
	try {
		const { meta } = splitNote(note, { parse, stringify })
		if (
			meta.lu_kind === kind &&
			meta.lu_id === id &&
			typeof meta.title === 'string'
		)
			return meta.title
	} catch {
		// In-progress YAML should not block an offline skill update.
	}
	return id
}

export async function skillChanges(
	root: string,
	config?: VaultConfig,
): Promise<Change[]> {
	const scope = config?.scope
	if (!scope || (scope.kind !== 'story' && scope.kind !== 'universe'))
		throw new LiteraryUniverseApiError(
			'NOT_A_VAULT',
			'Choose a story or universe folder set up by lu init',
		)
	const kind = scope.kind
	const id = scope.kind === 'story' ? scope.storyId : scope.universeId
	const stock: Record<string, Record<string, string>> = JSON.parse(
		bundled('templates/stock.json'),
	)
	const changes: Change[] = []
	const guide = local(root, 'AGENTS.md')
	let title = /^# ([^\r\n]+)/.exec(guide ?? '')?.[1]
	if (!title) {
		const note = local(root, kind === 'story' ? 'Story.md' : 'Universe.md')
		title = noteTitle(note ?? '', kind, id)
	}
	const files = [
		{
			source: templatePath(kind),
			path: 'AGENTS.md',
			text: projectGuide(kind, title, id),
		},
		...skillFiles(),
	]
	for (const { source, path, text } of files) {
		const before = path === 'AGENTS.md' ? guide : local(root, path)
		const normalized = before?.replaceAll('\r\n', '\n')
		if (normalized === text) continue
		const original =
			path === 'AGENTS.md' && normalized
				? originalGuide(normalized, kind, title, id)
				: normalized
		const stockSince = original && stock[source]?.[await sha256(original)]
		const status =
			before === undefined ? 'missing' : stockSince ? 'outdated' : 'customized'
		const after = before?.includes('\r\n')
			? text.replaceAll('\n', '\r\n')
			: text
		changes.push({
			path,
			status,
			before,
			after,
			stockSince: stockSince || undefined,
		})
	}
	return changes
}

export function preview(changes: Change[], patches: boolean) {
	return changes.map(({ before, after, ...change }) => ({
		...change,
		...(patches && {
			patch: createPatch(
				change.path,
				before ?? '',
				after,
				'installed',
				'bundled',
			),
		}),
	}))
}

export function applyChanges(root: string, changes: Change[]) {
	const updated: string[] = []
	const pending = changes.filter((change) => change.status !== 'customized')
	function check({ path, before }: Change) {
		if (local(root, path) !== before)
			throw new LiteraryUniverseApiError(
				'SKILL_CHANGED',
				`${path} changed during review. Preview the changes again.`,
			)
	}
	// Check the entire preview before writing, then each destination at commit.
	for (const change of pending) check(change)
	for (const change of pending) {
		const { path, before, after } = change
		const destination = join(root, path)
		check(change)
		if (before === undefined) {
			mkdirSync(dirname(destination), { recursive: true })
			fs.writeFileSync(destination, after, { flag: 'wx' })
		} else {
			const temp = `${destination}.${randomUUID()}`
			fs.writeFileSync(temp, after, {
				flag: 'wx',
				mode: lstatSync(destination).mode,
			})
			try {
				check(change)
				renameSync(temp, destination)
			} catch (error) {
				unlinkSync(temp)
				throw error
			}
		}
		updated.push(path)
	}
	return updated
}
