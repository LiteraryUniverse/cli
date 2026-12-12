import { createHash, randomUUID } from 'node:crypto'
import { readFileSync, statSync } from 'node:fs'
import type { LiteraryUniverseClient } from '@literary-universe/sdk'
import { IMAGE_POLICY, LiteraryUniverseApiError } from '@literary-universe/sdk'
import { prepareImage } from '@literary-universe/sdk/images'
import { readBounded } from './images.js'

type CurationArgs = {
	baseUrl: string
	positionals: string[]
	values: {
		title?: string
		description?: string
		genres?: string
		genre?: string
		tags?: string
		rating?: string
		license?: string
		language?: string
		slug?: string
		universe?: string
		standalone?: boolean
		chapters?: string
		stories?: string
		series?: string
		first?: string
		after?: string
		file?: string
		field?: string
		remove?: boolean
		'ai-generated'?: boolean
		'ai-model'?: string
		'expected-version'?: string
		'operation-id'?: string
		audience?: string
		at?: string
	} & { [note: string]: string | boolean | undefined }
}
type Command = () => Promise<unknown>

function invalid(message: string): never {
	throw new LiteraryUniverseApiError('BAD_USER_INPUT', message)
}
const required = (value?: string) =>
	value ?? invalid('Missing argument; run lu --help')
const list = (value?: string) =>
	value
		?.split(',')
		.map((item) => item.trim())
		.filter(Boolean)
/** Only the options given; an absent one leaves the field as it is. */
const given = <T extends Record<string, unknown>>(fields: T) =>
	Object.fromEntries(
		Object.entries(fields).filter(([, value]) => value !== undefined),
	) as Partial<T>

function jsonFile(file: string): Record<string, unknown> {
	if (statSync(file).size > 1024 * 1024)
		throw new LiteraryUniverseApiError(
			'PAYLOAD_TOO_LARGE',
			'Input file exceeds the size limit',
		)
	const value = JSON.parse(readFileSync(file, 'utf8').replace(/^﻿/, ''))
	if (!value || typeof value !== 'object' || Array.isArray(value))
		invalid('The input file must hold a JSON object')
	return value
}

/** Every write states what it will do on stderr before it runs. */
function planned(args: CurationArgs, event: string, plan: object) {
	return async (write: () => Promise<unknown>) => {
		process.stderr.write(
			`${JSON.stringify({ event: `${event}-plan`, deployment: args.baseUrl, ...plan })}\n`,
		)
		return write()
	}
}

/** The notes of a story's overview and of a universe, as the API names them. */
export const STORY_NOTES = [
	'concept',
	'settings',
	'theme',
	'impact',
	'outcome',
	'audience',
	'audienceAgeGroup',
	'audienceSex',
	'pitch',
	'notes',
]
export const UNIVERSE_NOTES = [
	'overview',
	'foundation',
	'society',
	'conflicts',
	'keyLocations',
	'storyHooks',
	'notes',
]
/** The option of a note: `keyLocations` is `--key-locations`. */
export const noteOption = (field: string) =>
	field.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)

type Notes = Record<string, string | null> & { version: string }
/**
 * `notes <id>` prints the notes as Markdown; `notes update <id>` changes the
 * ones given as options or in a JSON file, which may be the printed notes
 * edited: its `version` is the expected version unless the option names one.
 */
function notesCommands(
	args: CurationArgs,
	noun: 'story' | 'universe',
	fields: string[],
	read: (id: string) => Promise<{ notes: Notes | null } | null>,
	write: (
		id: string,
		input: Record<string, string | null>,
		expectedVersion?: string,
	) => Promise<Notes>,
) {
	const [, , verb, target] = args.positionals
	if (verb !== 'update' || !target)
		return async () => (await read(required(verb)))?.notes ?? null
	const { version, ...file } = args.values.file
		? jsonFile(args.values.file)
		: {}
	const input = {
		...file,
		...given(
			Object.fromEntries(
				fields.map((field) => [field, args.values[noteOption(field)]]),
			),
		),
	} as Record<string, string | null>
	// A note of the other kind, such as --concept for a universe, is refused too.
	const unknown = [
		...Object.keys(input),
		...[...STORY_NOTES, ...UNIVERSE_NOTES].filter(
			(field) => args.values[noteOption(field)] !== undefined,
		),
	].filter((name, at, all) => !fields.includes(name) && all.indexOf(name) === at)
	if (unknown.length)
		invalid(`Unknown note ${unknown.join(', ')}; use ${fields.join(', ')}`)
	if (!Object.keys(input).length)
		invalid('Give at least one note to change, as an option or in --file')
	const expectedVersion =
		args.values['expected-version'] ??
		(typeof version === 'string' ? version : undefined)
	return () =>
		planned(args, `${noun}-notes-update`, {
			[`${noun}Id`]: target,
			fields: Object.keys(input),
			expectedVersion,
		})(() => write(target, input, expectedVersion))
}

function storyCommands(client: LiteraryUniverseClient, args: CurationArgs) {
	const [, verb, id] = args.positionals
	const v = args.values
	if (verb === 'creation-options') return () => client.storyCreationOptions()
	if (verb === 'notes')
		return notesCommands(
			args,
			'story',
			STORY_NOTES,
			(id) => client.storyNotes({ id }),
			(storyId, input, expectedVersion) =>
				client.updateStoryNotes({ storyId, input, expectedVersion }),
		)
	if (verb === 'create') {
		const isAIGenerated = v['ai-generated'] ?? false
		if (isAIGenerated && !v['ai-model']?.trim())
			invalid('AI-generated stories require --ai-model')
		const genres = list(required(v.genres)) ?? []
		if (!genres.length) invalid('Provide at least one --genres value')
		const input = {
			title: required(v.title),
			slug: required(v.slug),
			description: required(v.description),
			language: required(v.language),
			genres,
			rating: required(v.rating),
			license: required(v.license),
			isAIGenerated,
			...given({ aiModel: v['ai-model'], universeId: v.universe }),
		}
		return () =>
			planned(args, 'story-create', { title: input.title, slug: input.slug })(
				() => client.createStory(input),
			)
	}
	if (verb === 'update') {
		if (v.universe && v.standalone)
			invalid('Use either --universe or --standalone')
		const input = given({
			title: v.title,
			description: v.description,
			genres: list(v.genres),
			tags: list(v.tags),
			rating: v.rating,
			license: v.license,
			language: v.language,
			universeId: v.standalone ? null : v.universe,
			aiModel: v['ai-model'],
		})
		const storyId = required(id)
		const expectedVersion = v['expected-version']
		return () =>
			planned(args, 'story-update', { storyId, input, expectedVersion })(() =>
				client.updateStory({ storyId, input, expectedVersion }),
			)
	}
	if (verb === 'hide' || verb === 'show') {
		const storyId = required(id)
		const visibility = verb === 'hide' ? 'PRIVATE' : 'PUBLIC'
		return () =>
			planned(args, `story-${verb}`, { storyId })(() =>
				client.setStoryVisibility({ storyId, visibility }),
			)
	}
}

function chapterCommands(client: LiteraryUniverseClient, args: CurationArgs) {
	const [, verb, id] = args.positionals
	const target = required(id)
	if (verb === 'rename') {
		const input = {
			id: target,
			title: required(args.values.title),
			language: args.values.language,
		}
		return () =>
			planned(args, 'chapter-rename', input)(() => client.renameChapter(input))
	}
	if (verb === 'remove')
		return () =>
			planned(args, 'chapter-remove', { id: target })(() =>
				client.removeChapter({ id: target }),
			)
	if (verb === 'reorder') {
		const input = {
			storyId: target,
			chapterIds: list(required(args.values.chapters)) ?? [],
		}
		return () =>
			planned(
				args,
				'chapter-reorder',
				input,
			)(() => client.reorderChapters(input))
	}
}

function universeCommands(client: LiteraryUniverseClient, args: CurationArgs) {
	const [, verb, id] = args.positionals
	const v = args.values
	if (verb === 'create') {
		const input = {
			title: required(v.title),
			slug: required(v.slug),
			genre: required(v.genre),
			rating: required(v.rating),
			license: required(v.license),
			language: required(v.language),
			description: required(v.description),
			...given({ aiModel: v['ai-model'] }),
		}
		// The SDK never retries creation: a repeat would make a second universe.
		return () =>
			planned(
				args,
				'universe-create',
				input,
			)(() => client.createUniverse(input))
	}
	if (verb === 'notes')
		return notesCommands(
			args,
			'universe',
			UNIVERSE_NOTES,
			(id) => client.universeNotes({ id }),
			(universeId, input, expectedVersion) =>
				client.updateUniverseNotes({ universeId, input, expectedVersion }),
		)
	if (verb !== 'update') return
	const universeId = required(id)
	const input = given({
		title: v.title,
		slug: v.slug,
		description: v.description,
		genre: v.genre,
		rating: v.rating,
		license: v.license,
		language: v.language,
		aiModel: v['ai-model'],
	})
	const expectedVersion = v['expected-version']
	return () =>
		planned(args, 'universe-update', { universeId, input, expectedVersion })(
			() => client.updateUniverse({ universeId, input, expectedVersion }),
		)
}

const ENTRY_VERBS = new Set([
	'create',
	'update',
	'translate',
	'image',
	'publish',
	'unpublish',
	'delete',
])

function entryCommands(client: LiteraryUniverseClient, args: CurationArgs) {
	const [, verb, id] = args.positionals
	if (!ENTRY_VERBS.has(verb) || !id)
		return () =>
			client.encyclopediaEntry({
				id: required(verb),
				language: args.values.language,
			})
	const file = () => jsonFile(required(args.values.file))
	switch (verb) {
		case 'create': {
			const input = {
				...file(),
				...given({ aiModel: args.values['ai-model'] }),
				universeId: id,
			} as Parameters<LiteraryUniverseClient['createEncyclopediaEntry']>[0]
			return () =>
				planned(args, 'entry-create', {
					universeId: id,
					name: input.name,
				})(() => client.createEncyclopediaEntry(input))
		}
		case 'update': {
			const changes = {
				...file(),
				...given({ aiModel: args.values['ai-model'] }),
			} as Parameters<
				LiteraryUniverseClient['updateEncyclopediaEntry']
			>[0]['changes']
			const expectedVersion = args.values['expected-version']
			return () =>
				planned(args, 'entry-update', {
					id,
					fields: Object.keys(changes),
					expectedVersion,
				})(() =>
					client.updateEncyclopediaEntry({ id, changes, expectedVersion }),
				)
		}
		case 'translate': {
			const input = {
				...file(),
				...given({ expectedVersion: args.values['expected-version'] }),
				id,
				language: required(args.values.language),
			} as Parameters<LiteraryUniverseClient['translateEncyclopediaEntry']>[0]
			return () =>
				planned(args, 'entry-translate', {
					id,
					language: input.language,
					expectedVersion: input.expectedVersion,
				})(() => client.translateEncyclopediaEntry(input))
		}
		case 'image':
			return () => entryImage(client, args, id)
		case 'publish':
			return entryRelease(client, args, id)
		case 'unpublish':
			return () =>
				planned(args, 'entry-unpublish', { id })(() =>
					client.setEncyclopediaEntryPublication({ id, published: false }),
				)
		default:
			return () =>
				planned(args, 'entry-delete', { id })(() =>
					client.deleteEncyclopediaEntry({ id }),
				)
	}
}

/**
 * Sets or removes an entry's cover, or with --field one of its image fields.
 * The file is fitted to the upload limits; the same file sent again names the
 * same upload.
 */
async function entryImage(
	client: LiteraryUniverseClient,
	args: CurationArgs,
	id: string,
) {
	const { field, remove, file } = args.values
	const aiModel = args.values['ai-model']
	const expectedVersion = args.values['expected-version']
	if (remove && (file !== undefined || aiModel !== undefined))
		invalid('--remove takes no --file or --ai-model')
	// The model is the disclosure: the flag alone would save the image as human-made.
	if (args.values['ai-generated'] && !aiModel?.trim())
		invalid('AI-generated images require --ai-model')
	const change = (fileId: string | null) =>
		field === undefined
			? { coverFileId: fileId, ...given({ coverAiModel: aiModel }) }
			: { imageFields: [{ title: field, fileId, ...given({ aiModel }) }] }
	const save = (fileId: string | null) =>
		planned(args, remove ? 'entry-image-remove' : 'entry-image', {
			id,
			field: field ?? 'cover',
			fileId,
			...given({ expectedVersion }),
		})(() =>
			client.updateEncyclopediaEntry({
				id,
				changes: change(fileId),
				...given({ expectedVersion }),
			}),
		)
	if (remove) return save(null)
	const image = await prepareImage(
		readBounded(required(file), IMAGE_POLICY.maxSourceBytes),
		'encyclopedia-image',
	)
	const place = field === undefined ? 'cover' : `field ${field.trim().toLowerCase()}`
	const uploaded = (await planned(args, 'entry-image-upload', {
		id,
		field: field ?? 'cover',
		file,
		size: image.bytes.length,
	})(() =>
		client.uploadImage({
			bytes: image.bytes,
			type: image.type,
			policyVersion: image.policyVersion,
			purpose: 'encyclopedia-image',
			targetId: id,
			// The bytes as sent and their place: an upload has one place on its entry.
			operationId: createHash('sha256')
				.update([place, image.type, image.policyVersion].join('\n'))
				.update(image.bytes)
				.digest('hex'),
		}),
	)) as { fileId: string }
	return save(uploaded.fileId)
}

/** Releases one edition at the version given, or at the one it has now. */
function entryRelease(
	client: LiteraryUniverseClient,
	args: CurationArgs,
	id: string,
) {
	const v = args.values
	const audience = v.audience ?? 'readers'
	if (audience !== 'readers' && audience !== 'beta')
		invalid('Use --audience readers or beta')
	if (v.at && !(/(?:Z|[+-]\d{2}:?\d{2})$/i.test(v.at) && Date.parse(v.at)))
		invalid(
			'--at needs an ISO time with a timezone, such as 2027-01-01T12:00:00Z',
		)
	return async () => {
		let expectedVersion = v['expected-version']
		const read = !expectedVersion
		if (read) {
			const entry = await client.encyclopediaEntry({ id })
			if (!entry)
				throw new LiteraryUniverseApiError('NOT_FOUND', 'Entry not found')
			const language = v.language ?? entry.language
			expectedVersion =
				entry.editions.find((edition) => edition.language === language)
					?.version ?? invalid(`The entry has no ${language} edition`)
		}
		const input = {
			id,
			...given({ language: v.language, publishAt: v.at }),
			audience:
				audience === 'readers' ? ('READERS' as const) : ('BETA' as const),
			expectedVersion: expectedVersion as string,
			operationId: v['operation-id'] ?? randomUUID(),
		}
		return planned(args, 'entry-publish', {
			...input,
			...(read
				? {
						note: "expectedVersion is the edition's current version, read just now",
					}
				: {}),
		})(() => client.publishEncyclopediaEntry(input))
	}
}

function seriesCommands(client: LiteraryUniverseClient, args: CurationArgs) {
	const [, verb, id] = args.positionals
	if (verb !== 'save' || !id)
		return () => client.series({ universeId: required(verb) })
	const expected = Number(required(args.values['expected-version']))
	if (!Number.isInteger(expected) || expected < 0)
		invalid('--expected-version must be a whole number')
	const input = {
		universeId: id,
		seriesId: args.values.series,
		expectedVersion: expected,
		title: required(args.values.title),
		storyIds: list(required(args.values.stories)) ?? [],
	}
	return () =>
		planned(args, 'series-save', input)(() => client.saveSeries(input))
}

export function pageSize(value?: string) {
	const first = value === undefined ? undefined : Number(value)
	if (first !== undefined && (!Number.isInteger(first) || first < 1 || first > 100))
		invalid('--first must be a whole number between 1 and 100')
	return first
}

function blogCommands(client: LiteraryUniverseClient, args: CurationArgs) {
	const [, verb, id] = args.positionals
	const blogId = required(id)
	const page = { first: pageSize(args.values.first), after: args.values.after }
	if (verb === 'pages') return () => client.blogPages({ blogId, ...page })
	if (verb === 'menus') return () => client.blogMenus({ blogId })
	if (verb === 'posts') return () => client.blogPosts({ blogId, ...page })
	// For `post`, the positional is the post ID.
	if (verb === 'post') return () => client.blogPost({ id: blogId })
	if (verb !== 'mutate' && verb !== 'mutate-post')
		invalid('Use lu blog pages, menus, posts, post, mutate or mutate-post')
	const data = jsonFile(required(args.values.file))
	if (data.blogId !== undefined && data.blogId !== blogId)
		invalid('The file blogId must match the command blog ID')
	if (!Object.hasOwn(data, 'expectedVersion'))
		invalid(
			'Provide expectedVersion in the file; use null only for a new document',
		)
	if (verb === 'mutate-post') {
		const input = { ...data, blogId } as Parameters<
			LiteraryUniverseClient['mutateBlogPost']
		>[0]
		return () =>
			planned(args, 'blog-post-mutation', {
				blogId,
				action: input.action,
				postId: input.postId,
				language: input.language,
				expectedVersion: input.expectedVersion,
				publishAt: input.publishAt,
			})(() => client.mutateBlogPost(input))
	}
	const input = { ...data, blogId } as Parameters<
		LiteraryUniverseClient['mutateBlog']
	>[0]
	return () =>
		planned(args, 'blog-mutation', {
			blogId,
			action: input.action,
			operationId: input.operationId,
			expectedVersion: input.expectedVersion,
			pageId: input.pageId,
			location: input.location,
		})(() => client.mutateBlog(input))
}

/**
 * Curation commands, or undefined when the arguments are another command.
 * `lu story <id>` and `lu universe <id>` stay reads.
 */
export function curationCommand(
	client: LiteraryUniverseClient,
	args: CurationArgs,
): Command | undefined {
	const [noun, verb] = args.positionals
	if (noun === 'blogs') return () => client.blogs()
	if (noun === 'blog') return blogCommands(client, args)
	if (noun === 'story') return storyCommands(client, args)
	if (noun === 'chapter') return chapterCommands(client, args)
	if (noun === 'universe') return universeCommands(client, args)
	if (noun === 'entries')
		return () =>
			client.encyclopediaEntries({
				universeId: required(verb),
				after: args.values.after,
			})
	if (noun === 'entry') return entryCommands(client, args)
	if (noun === 'series') return seriesCommands(client, args)
}
