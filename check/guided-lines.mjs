import fs from 'node:fs';

const CONSOLE = 'https://console.xenobox.dev/';
const DOCS = 'https://docs.xenobox.dev/start.md';

async function text(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response.text();
}

function one(found, what) {
  const lines = [...new Set(found)];
  if (lines.length !== 1) throw new Error(`${what}: wanted one line, found ${JSON.stringify(lines)}`);
  return lines[0];
}

const page = await text(CONSOLE);
const scripts = [...new Set([...page.matchAll(/\/_site\/_next\/static\/[A-Za-z0-9_./~-]+\.js/g)].map(([ref]) => ref))];
const bundles = await Promise.all(scripts.map((ref) => text(new URL(ref, CONSOLE))));
const consoleLine = one(bundles.flatMap((js) => [...js.matchAll(/(["'`])(curl -fsSL https:\/\/xenobox\.dev\/[^"'`]*)\1/g)].map((m) => m[2])), CONSOLE);

const docs = await text(DOCS);
const docsShell = one([...docs.matchAll(/^curl -fsSL https:\/\/xenobox\.dev\/\S*install\.sh \| sh.*$/gm)].map(([line]) => line), `${DOCS} (macOS and Linux)`);
const docsPowershell = one([...docs.matchAll(/(?<=^|`)irm https:\/\/xenobox\.dev\/\S*install\.ps1 \| iex[^`\n]*/gm)].map(([line]) => line), `${DOCS} (Windows)`);
const commands = new Set();
for (const [, line] of docs.matchAll(/`(xenobox [^`]+)`/g)) commands.add(line);
for (const [line] of docs.matchAll(/^xenobox .+$/gm)) commands.add(line);
const names = [...new Set([...commands].map((line) => /^xenobox((?: [a-z][a-z-]*)+)/.exec(line)?.[1].trim()).filter(Boolean))].sort();
if (!names.length) throw new Error(`${DOCS} names no xenobox command`);

const lines = { console: consoleLine, docsShell, docsPowershell, commands: names.join('\n') };
console.log(lines);
if (process.env.GITHUB_OUTPUT) for (const [key, value] of Object.entries(lines)) fs.appendFileSync(process.env.GITHUB_OUTPUT, `${key}<<END_OF_LINE\n${value}\nEND_OF_LINE\n`);
