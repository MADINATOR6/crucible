import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { entries, select } from "./project-playbooks.mjs";
const root = new URL("../", import.meta.url);
const page = new URL("Reference/Project%20playbooks.md", root);
const source = readFileSync(page, "utf8"), rows = entries(source);
const cli = fileURLToPath(new URL("scripts/project-playbooks.mjs", root));
const run = (...ids) => spawnSync(process.execPath, [cli, ...ids], { encoding: "utf8" });

test("stable IDs are unique and every declared module has one real file", () => {
  const ids = ["property","web","game","business","showpiece","scroll-film","blender","video-edit","animation-2d","veo","higgsfield","generation-api"];
  for (const id of ids) assert.ok(rows.has(id), id);
  for (const {target} of rows.values()) assert.equal(statSync(new URL(target, root)).isFile(), true, target);
  const property = source.split("\n").find(l => l.startsWith("| `property`"));
  assert.throws(() => entries(source+"\n"+property), /Duplicate/);
  assert.throws(() => entries(source+"\n"+property.replace("`property`","`other`")), /Duplicate/);
});
test("property website selects two links only, 3D is explicit; browser game stays separate", () => {
  const demo=run("property","web","property"); assert.equal(demo.status,0);
  assert.deepEqual(demo.stdout.trim().split(/\r?\n/),["property: Reference/playbooks/Real estate.md","web: Reference/playbooks/Websites.md"]);
  assert.doesNotMatch(demo.stdout,/Browser games|Business workflows|blender|veo|\*\*Use for/i);
  assert.deepEqual(select(rows,["property","web","blender"]).map(x=>x.id),["property","web","blender"]);
  const game=run("game"); assert.equal(game.status,0); assert.equal(game.stdout.trim(),"game: Reference/playbooks/Browser games.md");
});
test("unknown and competing providers fail closed; no subjects produces only a fallback", () => {
  assert.equal(run().status,0); assert.match(run().stdout,/no playbooks loaded/);
  for(const ids of [["property","not-registered"],["../private"],["veo","higgsfield"]]) {
    const r=run(...ids); assert.equal(r.status,2); assert.equal(r.stdout,"");
  }
  // A name of the main index is not known here: the answer says where it is.
  assert.match(run("edit-video").stderr,/check-playbooks\.mjs --cards/);
});
test("index and four new modules have no broken links; both entry points reference it",() => {
  for(const file of ["Reference/Project playbooks.md",...["property","web","game","business"].map(id=>rows.get(id).target)]) {
    const here=new URL(file,root);
    for(const m of readFileSync(here,"utf8").matchAll(/\]\(<([^>]+)>\)/g)) {
      const dest=new URL(m[1],here); assert.ok(existsSync(dest), file+" => "+m[1]);
    }
  }
  for(const f of ["Start Here.md","Reference/Project context handoff.md"]) {
    const file=new URL(f,root), txt=readFileSync(file,"utf8");
    assert.ok([...txt.matchAll(/\]\(<([^>]+)>\)/g)].some(m=>new URL(m[1],file).href===page.href), f);
  }
});
