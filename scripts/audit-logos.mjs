// Refreshes site/assets/logos/: the GitHub avatar of every audited repository's owner, but only when
// that owner is an Organization. A personal account's avatar is a person's photo and is never used;
// the site draws a monogram tile for those. Writes site/audits/logos.json (owner -> account type, and the file when
// there is one). The site build only reads these files, so a build stays offline and reproducible.
//   GITHUB_TOKEN=$(gh auth token) npm run audit-logos
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";

const DIR = "site/audits";
const OUT = "site/assets/logos";
const MAX_BYTES = 15 * 1024;
const headers = { accept: "application/vnd.github+json", "user-agent": "leanprompt-site" };
if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

const owners = new Set();
for (const folder of readdirSync(DIR).sort()) {
  const meta = join(DIR, folder, "meta.yaml");
  if (folder.startsWith("_") || !existsSync(meta)) continue;
  const m = parse(readFileSync(meta, "utf8"));
  const hit = /^https:\/\/github\.com\/([^/]+)\/([^/]+)$/.exec(m.repo ?? "");
  if (hit && m.visibility !== "private") owners.add(hit[1]);
}

mkdirSync(OUT, { recursive: true });
const result = { checked: new Date().toISOString().slice(0, 10), owners: {} };
const keep = new Set();
for (const owner of [...owners].sort((a, b) => a.localeCompare(b))) {
  const res = await fetch(`https://api.github.com/users/${owner}`, { headers });
  if (!res.ok) throw new Error(`${owner}: GitHub answered ${res.status}`);
  const type = (await res.json()).type;
  if (type !== "Organization") {
    result.owners[owner] = { type };
    continue;
  }
  const img = await fetch(`https://github.com/${owner}.png?size=96`, { redirect: "follow", headers: { "user-agent": headers["user-agent"] } });
  if (!img.ok) throw new Error(`${owner}: avatar answered ${img.status}`);
  const ext = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" }[(img.headers.get("content-type") ?? "").split(";")[0]];
  if (!ext) throw new Error(`${owner}: avatar is ${img.headers.get("content-type")}`);
  const bytes = Buffer.from(await img.arrayBuffer());
  if (bytes.length > MAX_BYTES) throw new Error(`${owner}: avatar is ${bytes.length} bytes, over the ${MAX_BYTES} limit`);
  const file = `${owner.toLowerCase()}.${ext}`;
  writeFileSync(join(OUT, file), bytes);
  keep.add(file);
  result.owners[owner] = { type, file };
}
for (const f of readdirSync(OUT)) if (!keep.has(f)) rmSync(join(OUT, f));
writeFileSync(join(DIR, "logos.json"), JSON.stringify(result, null, 2) + "\n");
console.log(`logos: ${keep.size} organization avatars, ${owners.size - keep.size} personal accounts left as monograms`);
