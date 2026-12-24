import fs from "fs";
import path from "path";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

const file = path.resolve("F:/Projects/new-Year/happy-new-year/.asset-inspect/rh-tree.glb");
const dracoPath = path.resolve(
  "F:/Projects/new-Year/happy-new-year/node_modules/three/examples/jsm/libs/draco/gltf/",
);

const manager = new THREE.LoadingManager();
const loader = new GLTFLoader(manager);
loader.setMeshoptDecoder(MeshoptDecoder);
const draco = new DRACOLoader(manager);
draco.setDecoderPath(dracoPath.replace(/\\/g, "/") + "/");
loader.setDRACOLoader(draco);

const buf = fs.readFileSync(file);
const arrayBuffer = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);

const gltf = await new Promise((resolve, reject) => {
  loader.parse(arrayBuffer, "", resolve, reject);
});

const root = gltf.scene;
root.updateMatrixWorld(true);
const rows = [];
root.traverse((obj) => {
  if (!obj.isMesh) return;
  const box = new THREE.Box3().setFromObject(obj);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
  const color = mat?.color ? `#${mat.color.getHexString()}` : "";
  const map = mat?.map?.image;
  rows.push({
    name: obj.name,
    tris: (obj.geometry.index ? obj.geometry.index.count : obj.geometry.attributes.position.count) / 3,
    center: center.toArray().map((n) => +n.toFixed(3)),
    size: size.toArray().map((n) => +n.toFixed(3)),
    mat: mat?.name,
    color,
    transparent: !!mat?.transparent,
    alphaTest: mat?.alphaTest || 0,
    metalness: mat?.metalness,
    roughness: mat?.roughness,
    emissive: mat?.emissive ? `#${mat.emissive.getHexString()}` : "",
    emissiveIntensity: mat?.emissiveIntensity,
    map: map ? `${map.width}x${map.height}` : null,
  });
});
rows.sort((a, b) => b.tris - a.tris);
console.log(JSON.stringify(rows, null, 2));
draco.dispose();
