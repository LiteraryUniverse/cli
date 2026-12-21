import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import {
	cpSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { runNpm } from './npm.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const { files, version } = JSON.parse(
	readFileSync(join(root, 'package.json'), 'utf8'),
)
function installedCli(folder, args) {
	return spawnSync(
		process.execPath,
		[join(folder, 'node_modules/@literary-universe/cli/dist/main.js'), ...args],
		{ encoding: 'utf8' },
	)
}
function packCli(folder) {
	// A child directory can resolve the project's dependencies while prepack
	// builds its own dist without rewriting modules used by parallel tests.
	const source = mkdtempSync(join(root, '.pack-'))
	try {
		for (const name of ['package.json', 'tsconfig.json', 'src', ...files]) {
			if (name === 'dist') continue
			cpSync(join(root, name), join(source, name), { recursive: true })
		}
		const pack = runNpm(['pack', '--pack-destination', folder], {
			cwd: source,
			encoding: 'utf8',
		})
		assert.equal(pack.status, 0, pack.stderr || pack.stdout)
	} finally {
		rmSync(source, { recursive: true, force: true })
	}
}
function installPackage(folder) {
	packCli(folder)
	writeFileSync(
		join(folder, 'package.json'),
		'{"name":"cli-consumer","private":true,"type":"module"}',
	)
	const archive = join(
		folder,
		readdirSync(folder).find((file) => file.endsWith('.tgz')),
	)
	installArchive(folder, archive)
}
function installArchive(folder, archive) {
	const installed = runNpm(['install', '--no-audit', '--no-fund', archive], {
		cwd: folder,
		encoding: 'utf8',
	})
	assert.equal(installed.status, 0, installed.stderr)
}
function assertHelp(folder) {
	const result = installedCli(folder, ['--help'])
	assert.equal(result.status, 0, result.stderr)
	assert.match(result.stdout, /Literary Universe CLI/)
}
function assertInstalledBin(folder) {
	const windows = process.platform === 'win32'
	const shadow = join(folder, 'legacy')
	mkdirSync(shadow)
	writeFileSync(
		join(shadow, windows ? 'lu.ps1' : 'lu'),
		windows ? 'exit 71' : '#!/bin/sh\nexit 71\n',
		{ mode: 0o755 },
	)
	const bin = join(folder, 'node_modules', '.bin')
	// npm's .cmd shim leaves its directory assignment unquoted, breaking '&' paths.
	const run = (name, args) =>
		spawnSync(
			windows ? 'powershell.exe' : name,
			windows
				? [
						'-NoLogo',
						'-NoProfile',
						'-NonInteractive',
						'-ExecutionPolicy',
						'Bypass',
						'-Command',
						`& $env:LU_TEST_BIN ${args.join(' ')}; exit $LASTEXITCODE`,
					]
				: args,
			{
				cwd: folder,
				encoding: 'utf8',
				env: {
					...process.env,
					PATH: [shadow, bin, process.env.PATH].join(delimiter),
					LU_TEST_BIN: `${name}.ps1`,
					LU_TOKEN: 'lu_test_fixture',
					LU_MCP_TOOLS: 'account',
				},
			},
		)
	const result = run(join(bin, 'lu'), ['--help'])
	assert.equal(result.status, 0, result.stderr)
	assert.match(result.stdout, /Literary Universe CLI/)
	assert.equal(run('lu', ['--help']).status, 71)
	const server = run('lu-workspace', ['mcp', '--url', 'https://example.test'])
	assert.equal(server.status, 0, server.stderr || String(server.error))
	assert.match(
		server.stderr,
		/"event":"mcp","deployment":"https:\/\/example.test"/,
	)
}
const preparationArgs = (source, output) => [
	'image',
	'prepare',
	'--file',
	source,
	'--purpose',
	'universe-cover',
	'--format',
	'webp',
	'--output',
	output,
]
const sampleImage = () =>
	sharp({
		create: { width: 10, height: 10, channels: 4, background: '#40709050' },
	})
		.png()
		.toBuffer()
async function assertPreparation(folder, bytes) {
	const source = join(folder, 'original Ω & cover.png')
	const output = join(folder, 'prepared Ω & cover.webp')
	writeFileSync(source, bytes)
	const result = installedCli(folder, preparationArgs(source, output))
	assert.equal(result.status, 0, result.stderr)
	assert.equal(JSON.parse(result.stdout).width, 10)
	assert.equal((await sharp(readFileSync(output)).metadata()).hasAlpha, true)
}
async function assertCommonJs(folder, bytes) {
	const require = createRequire(
		join(folder, 'node_modules/@literary-universe/cli/package.json'),
	)
	const { prepareImage } = require('@literary-universe/sdk/images')
	const result = await prepareImage(bytes, 'universe-cover')
	assert.equal(result.width, 10)
	assert.equal((await sharp(result.bytes).metadata()).hasAlpha, true)
}
test('packed CLI installs and runs without a sibling SDK or Meteor application', {
	timeout: 300_000,
}, async () => {
	const folder = mkdtempSync(join(tmpdir(), 'lu CLI Ω & packed-'))
	try {
		installPackage(folder)
		assertHelp(folder)
		assertInstalledBin(folder)
		for (const flag of ['-v', '--version']) {
			const result = installedCli(folder, [flag])
			assert.equal(result.status, 0, result.stderr)
			assert.equal(result.stdout, `${version}\n`)
			assert.equal(result.stderr, '')
		}
		const bytes = await sampleImage()
		await assertPreparation(folder, bytes)
		await assertCommonJs(folder, bytes)
	} finally {
		rmSync(folder, { recursive: true, force: true })
	}
})
