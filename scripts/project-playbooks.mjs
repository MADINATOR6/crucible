// Offline lookup: one canonical Markdown index; do not read or execute the playbooks.
import { readFileSync } from "node:fs";
import { posix } from "node:path";
import { pathToFileURL } from "node:url";
const index = new URL("../Reference/Project%20playbooks.md", import.meta.url);
const providers = new Set(["veo", "higgsfield", "generation-api"]);

export function entries(markdown) {
  const result = new Map(), targets = new Set();
  for (const line of markdown.split(/\r?\n/).filter(l => l.startsWith("| `"))) {
    const m = /^\| `([a-z][a-z0-9-]*)` \| \[([^\]]+)\]\(<([^<>]+)>\) \| [^|]+ \|$/.exec(line);
    if (!m) throw new Error("Malformed subject row in the project playbooks index.");
    const [, id, label, href] = m;
    const target = posix.normalize(posix.join("Reference", href));
    if (!/^(?:Reference\/playbooks\/[^/]+\.md|\.claude\/skills\/[a-z0-9-]+\/SKILL\.md)$/.test(target)
      || /[\\:#?%]/.test(href) || result.has(id) || targets.has(target.toLowerCase())) {
      throw new Error("Duplicate subject or invalid canonical path in the project playbooks index.");
    }
    result.set(id, { id, label, target }); targets.add(target.toLowerCase());
  }
  if (!result.size) throw new Error("Empty project playbooks index.");
  return result;
}

export function select(records, ids) {
  const chosen = [...new Set(ids)];
  if (chosen.some(id => !records.has(id))) throw new Error("Unknown subject ID. Use the original brief; check the index or clarify the intended deliverable. Names from Reference/Playbooks.md (edit-video, teaching-apps and others): node scripts/check-playbooks.mjs --cards <name>");
  if (chosen.filter(id => providers.has(id)).length > 1) throw new Error("Choose one authorised generation route per run.");
  return chosen.map(id => records.get(id));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    const chosen = select(entries(readFileSync(index, "utf8")), process.argv.slice(2));
    console.log(chosen.length ? chosen.map(({ id, target }) => id + ": " + target).join("\n")
      : "No subject selected. Use the current project brief; no playbooks loaded.");
  } catch (err) {
    console.error(err.message); process.exitCode = 2;
  }
}
