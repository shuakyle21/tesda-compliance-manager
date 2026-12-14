// When an OpenWiki page worker exits without submitting, OpenWiki puts the page and its manifest
// entry back but leaves the page's .claims file pointing at a version that was never saved.
// Restore that file from HEAD, only when HEAD's copy matches the page on disk.
//
// Usage (from the repo root, after `openwiki code --update`): node .github/scripts/restore-skipped-claims.mjs
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const versionOf = (claims) => JSON.parse(claims).pageVersion;
const headCopy = (path) => {
  try {
    return execFileSync('git', ['show', `HEAD:${path}`], { maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
  } catch {
    return null; // not in HEAD
  }
};

const { pages } = JSON.parse(readFileSync('openwiki/.page-manifest.json', 'utf8'));
for (const [key, entry] of Object.entries(pages)) {
  const page = key.replace(/^\//, '');
  const claims = page.replace(/^openwiki\//, 'openwiki/.claims/').replace(/\.md$/, '.json');
  const hash = existsSync(page) && `sha256:${createHash('sha256').update(readFileSync(page)).digest('hex')}`;
  if (hash === entry.pageVersion && existsSync(claims) && versionOf(readFileSync(claims, 'utf8')) === hash) continue;

  const good = headCopy(claims);
  if (hash === entry.pageVersion && good && versionOf(good) === hash) {
    writeFileSync(claims, good);
    console.log(`Restored ${claims}`);
  } else {
    console.log(`::warning::${page} does not match its manifest entry or .claims file, and HEAD has no matching copy`);
  }
}
