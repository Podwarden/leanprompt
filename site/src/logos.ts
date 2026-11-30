// The "Audited open-source projects" strip: each audited public project's name and logo.
//
// A logo is the GitHub avatar of the repository's OWNER, and only when that owner is an Organization
// (site/audits/logos.json, written by scripts/audit-logos.mjs, which also saves the images under
// site/assets/logos/). A personal account's avatar is a person's photo, so those owners get a
// monogram tile drawn from the repository name instead. Private audits are never listed.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { AUDITS_DIR, starsOf, formatStars, type Audit, type Stars } from "./audits.js";
import { escapeHtml as e } from "./markdown.js";
import { url } from "./paths.js";

export interface Logos {
  checked: string;
  owners: Record<string, { type: string; file?: string }>;
}

export function loadLogos(root: string): Logos | undefined {
  const file = join(root, AUDITS_DIR, "logos.json");
  if (!existsSync(file)) return undefined;
  const j = JSON.parse(readFileSync(file, "utf8")) as Partial<Logos>;
  if (typeof j.checked !== "string" || typeof j.owners !== "object" || j.owners === null) throw new Error(`${AUDITS_DIR}/logos.json: needs checked and owners`);
  return j as Logos;
}

/** The logo file of an audit's owner, or undefined (personal account, unknown owner, private audit). */
export function logoOf(a: Audit, logos: Logos | undefined): string | undefined {
  if (a.meta.visibility === "private") return undefined;
  const o = logos?.owners[a.meta.owner];
  return o?.type === "Organization" ? o.file : undefined;
}

/** Audits that appear in the strip: public, not the demo; most stars first, then by name. */
export function listed(audits: Audit[], stars: Stars | undefined): Audit[] {
  return audits
    .filter((a) => a.meta.visibility === "public" && a.meta.status !== "demo")
    .sort((a, b) => (starsOf(b, stars) ?? 0) - (starsOf(a, stars) ?? 0) || a.slug.localeCompare(b.slug));
}

export const LOGOS_NOTE = "We audited these public repositories. Listing does not mean they endorse leanprompt.";

/** The strip: a heading-less list (the caller supplies the heading), each tile a link to the audit page. */
export function logoStrip(audits: Audit[], stars: Stars | undefined, logos: Logos | undefined, asset: (name: string) => string, limit?: number): string {
  const all = listed(audits, stars);
  const shown = limit ? all.slice(0, limit) : all;
  const tiles = shown
    .map((a) => {
      const m = a.meta;
      const file = logoOf(a, logos);
      const mark = file
        ? `<img class="lt-logo" src="${asset(`logos/${file}`)}" width="44" height="44" alt="" loading="lazy" decoding="async">`
        : `<span class="lt-mono" aria-hidden="true">${e((m.name.match(/[A-Za-z0-9]/)?.[0] ?? "?").toUpperCase())}</span>`;
      const n = starsOf(a, stars);
      return `<li><a class="lt" href="${url(`audits/${a.slug}`)}">${mark}<span class="lt-text"><span class="lt-name"><span class="lt-owner">${e(m.owner)}/</span>${e(m.name)}</span>${n === undefined ? "" : `<span class="lt-stars"><span aria-hidden="true">★</span> ${formatStars(n)}<span class="vh"> GitHub stars</span></span>`}</span></a></li>`;
    })
    .join("\n");
  return `<ul class="logo-strip">\n${tiles}\n</ul>`;
}
