const fs = require("fs");
const buf = fs.readFileSync(
  "F:/Projects/new-Year/happy-new-year/.asset-inspect/rh-tree.glb",
);
const magic = buf.toString("utf8", 0, 4);
const version = buf.readUInt32LE(4);
const length = buf.readUInt32LE(8);
console.log({ magic, version, length, file: buf.length });
let offset = 12;
const jsonLen = buf.readUInt32LE(offset);
const jsonType = buf.toString("utf8", offset + 4, offset + 8);
const json = JSON.parse(buf.toString("utf8", offset + 8, offset + 8 + jsonLen));
console.log("chunk", jsonType, jsonLen);
const nodes = (json.nodes || []).map((n, i) => ({
  i,
  name: n.name,
  mesh: n.mesh,
  children: n.children?.length || 0,
  skin: n.skin,
}));
console.log("extensionsUsed", json.extensionsUsed);
console.log("extensionsRequired", json.extensionsRequired);
console.log("nodes", nodes.length);
console.log(JSON.stringify(nodes, null, 2));
console.log("meshes", (json.meshes || []).length);
console.log(
  (json.meshes || []).map((m, i) => ({
    i,
    name: m.name,
    prims: m.primitives?.map((p) => ({
      mat: p.material,
      mode: p.mode,
    })),
  })),
);
console.log("materials", (json.materials || []).map((m) => m.name));
console.log("skins", json.skins?.length || 0);
console.log("animations", json.animations?.length || 0);
let tris = 0;
for (const mesh of json.meshes || []) {
  for (const p of mesh.primitives || []) {
    const acc = json.accessors[p.indices];
    if (acc) tris += (acc.count || 0) / 3;
  }
}
console.log("approxTris", tris);
console.log("images", json.images?.length, "textures", json.textures?.length);
