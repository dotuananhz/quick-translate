// Helper of .github/workflows/release.yml.
//   node scripts/release.mjs check v1.0.1
//   node scripts/release.mjs collect v1.0.1 <artifacts> <output>
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const fail = (message) => {
    console.error(`Error: ${message}`);
    process.exit(1);
};

const [command, tag, input, output] = process.argv.slice(2);
if (!/^v\d+\.\d+\.\d+(-[0-9A-Za-z.]+)?$/.test(tag ?? '')) fail(`"${tag}" is not a tag such as v1.0.1`);
const version = tag.slice(1);

// The section of this version in CHANGELOG.md.
function releaseNotes() {
    const sections = readFileSync('CHANGELOG.md', 'utf8').replaceAll('\r\n', '\n').split(/^## /m).slice(1);
    const section = sections.find((text) => text.split(/[\s(]/, 1)[0] === version);
    return section?.slice(section.indexOf('\n') + 1).trim();
}

function check() {
    const { version: current } = JSON.parse(readFileSync('package.json', 'utf8'));
    if (current !== version) fail(`the tag is ${tag}, but package.json says ${current}`);
    if (!releaseNotes()) fail(`CHANGELOG.md has no section "## ${version}"`);
    const { pubkey } = JSON.parse(readFileSync('src-tauri/tauri.conf.json', 'utf8')).plugins.updater;
    if (!pubkey) fail('plugins.updater.pubkey in src-tauri/tauri.conf.json is empty, see README.md');
}

// Updater platforms served by a signed file. The plain name is for apps that do not know how they were installed.
const PLATFORMS = {
    'x86_64-pc-windows-msvc': { '.exe': ['windows-x86_64-nsis', 'windows-x86_64'], '.msi': ['windows-x86_64-msi'] },
    'x86_64-unknown-linux-gnu': {
        '.AppImage': ['linux-x86_64-appimage', 'linux-x86_64'],
        '.deb': ['linux-x86_64-deb'],
        '.rpm': ['linux-x86_64-rpm'],
    },
    'aarch64-apple-darwin': { '.app.tar.gz': ['darwin-aarch64-app', 'darwin-aarch64'] },
    'x86_64-apple-darwin': { '.app.tar.gz': ['darwin-x86_64-app', 'darwin-x86_64'] },
};

// Puts the installers of all targets and latest.json, which the updater reads, into one folder.
function collect() {
    const base = `https://github.com/${process.env.GITHUB_REPOSITORY}/releases/download/${tag}`;
    const notes = releaseNotes();
    const platforms = {};
    mkdirSync(output, { recursive: true });
    for (const [target, types] of Object.entries(PLATFORMS)) {
        const folder = join(input, target);
        const files = readdirSync(folder, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile());
        for (const { name, parentPath } of files) {
            if (name.endsWith('.sig')) continue;
            // No spaces in links. The file name of the macOS update lacks the version and the architecture.
            const published = name.endsWith('.app.tar.gz')
                ? `quick-translate_${version}_${target.split('-', 1)[0]}.app.tar.gz`
                : name.replace('Quick Translate', 'quick-translate');
            copyFileSync(join(parentPath, name), join(output, published));
            const type = Object.keys(types).find((extension) => name.endsWith(extension));
            if (!type || !files.some((file) => file.name === `${name}.sig`)) continue;
            const signature = readFileSync(join(parentPath, `${name}.sig`), 'utf8').trim();
            for (const platform of types[type]) platforms[platform] = { signature, url: `${base}/${published}` };
        }
        const missing = Object.values(types)
            .map((names) => names.at(-1))
            .filter((name) => name.split('-').length === 2 && !platforms[name]);
        if (missing.length > 0) fail(`no signed update for ${missing.join(', ')}`);
    }
    const manifest = { version, notes, pub_date: new Date().toISOString(), platforms };
    writeFileSync(join(output, 'latest.json'), JSON.stringify(manifest, null, 2) + '\n');
    writeFileSync('notes.md', `${notes}\n`);
    console.log(readdirSync(output).join('\n'));
    console.log(Object.keys(platforms).join(', '));
}

if (command === 'check') check();
else if (command === 'collect') collect();
else fail(`unknown command "${command}"`);
