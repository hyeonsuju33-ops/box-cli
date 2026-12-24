import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

const version = '9.8.7';
const shipped = [
  'box-darwin-arm64',
  'box-darwin-x86_64',
  'box-linux-arm64',
  'box-linux-x86_64',
  'box-windows-arm64.exe',
  'box-windows-x86_64.exe',
];
const notShipped = ['box-guest-darwin-arm64', 'xenobox-linux-x86_64'];
const sha256 = (data) => createHash('sha256').update(data).digest('hex');

function prepare(t, changeRelease = () => {}) {
  const root = mkdtempSync(join(tmpdir(), 'box-npm-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const release = join(root, 'release');
  const npm = join(root, 'npm');
  mkdirSync(release);
  cpSync(join(import.meta.dirname, '..'), npm, { recursive: true });
  const sums = [...shipped, ...notShipped].map((name) => {
    const program = `#!/bin/sh\necho "xenobox ${version}"\n: ${name}\n`;
    writeFileSync(join(release, name), program);
    return `${sha256(program)}  ${name}\n`;
  });
  writeFileSync(join(release, 'SHA256SUMS'), sums.join(''));
  changeRelease(release);
  const run = spawnSync('sh', [join(npm, 'prepare.sh'), version, release], { encoding: 'utf8' });
  return { root, npm, run };
}

test('the packed SHA256SUMS lists exactly the binaries in the package', (t) => {
  const { root, npm, run } = prepare(t);
  assert.equal(run.status, 0, run.stderr);
  execFileSync('npm', ['pack', '--pack-destination', root], { cwd: npm, stdio: 'pipe' });
  execFileSync('tar', ['-xzf', join(root, `xenoci-box-${version}.tgz`), '-C', root]);
  const vendor = join(root, 'package/vendor');
  const binaries = readdirSync(vendor).filter((name) => name !== 'SHA256SUMS').sort();
  const listed = readFileSync(join(vendor, 'SHA256SUMS'), 'utf8').trimEnd().split('\n').map((line) => line.split(/ [ *]/)).sort((a, b) => (a[1] < b[1] ? -1 : 1));
  assert.deepEqual(binaries, shipped);
  assert.deepEqual(listed, binaries.map((name) => [sha256(readFileSync(join(vendor, name))), name]));
});

test('a binary that does not match its checksum is not packaged', (t) => {
  const { npm, run } = prepare(t, (release) => writeFileSync(join(release, 'box-windows-arm64.exe'), 'changed'));
  assert.notEqual(run.status, 0);
  assert.ok(!readdirSync(npm).includes('vendor'));
});

test('a binary without a checksum is not packaged', (t) => {
  const { npm, run } = prepare(t, (release) => {
    const sums = join(release, 'SHA256SUMS');
    writeFileSync(sums, readFileSync(sums, 'utf8').replace(/.*box-darwin-arm64\n/, ''));
  });
  assert.notEqual(run.status, 0);
  assert.ok(!readdirSync(npm).includes('vendor'));
});
