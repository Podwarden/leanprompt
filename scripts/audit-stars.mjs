// Refreshes site/audits/stars.json: the GitHub star count of every public audited repository, read from
// the GitHub API, with the date it was read. The site build only reads this file (it never calls GitHub),
// so a build stays reproducible; run this before publishing when the counts should be current.
//   node scripts/audit-stars.mjs            (anonymous: 60 requests an hour is enough for the audits)
//   GITHUB_TOKEN=... node scripts/audit-stars.mjs
import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";

const DIR = "site/audits";
const out = { checked: new Date().toISOString().slice(0, 10), repos: {} };
const headers = { accept: "application/vnd.github+json", "user-agent": "leanprompt-site" };
if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
for (const folder of readdirSync(DIR).sort()) {
  const meta = join(DIR, folder, "meta.yaml");
  if (folder.startsWith("_") || !existsSync(meta)) continue;
  const m = parse(readFileSync(meta, "utf8"));
  const hit = /^https:\/\/github\.com\/([^/]+)\/([^/]+)$/.exec(m.repo ?? "");
  if (!hit || m.visibility === "private") continue;
  const res = await fetch(`https://api.github.com/repos/${hit[1]}/${hit[2]}`, { headers });
  if (!res.ok) throw new Error(`${hit[1]}/${hit[2]}: GitHub answered ${res.status}`);
  const j = await res.json();
  out.repos[`${hit[1]}/${hit[2]}`] = j.stargazers_count;
}
writeFileSync(join(DIR, "stars.json"), JSON.stringify(out, null, 2) + "\n");
console.log(`stars.json: ${Object.keys(out.repos).length} repositories, checked ${out.checked}`);
