// Merges the many small boxes of a model into one mesh, so the graphics card gets one
// order ("draw this table") instead of ten. Fewer orders is the cheapest speed-up on phones.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Marks a part that moves by itself, so it is never glued to the rest of its model. */
export function keepSeparate(object) {
  object.userData.separate = true;
  return object;
}

/** Call once, after the model is complete and before anything looks up its materials. */
export function bake(root) {
  const parts = new Map(); // settings -> meshes that can share one material
  const roots = []; // parts below that stand on their own
  root.updateWorldMatrix(true, true);

  const visit = (node) => {
    for (const child of node.children) {
      if (child.userData.separate || child.userData.interactive) {
        roots.push(child);
        continue;
      }
      if (child.isMesh && isPlain(child.material)) {
        const { side, flatShading, map } = child.material;
        const key = [child.castShadow, child.receiveShadow, side, flatShading, map?.uuid].join();
        parts.set(key, [...(parts.get(key) ?? []), child]);
      }
      visit(child);
    }
  };
  visit(root);

  const toRoot = root.matrixWorld.clone().invert();
  for (const meshes of parts.values()) {
    if (meshes.length < 2) continue;
    const { side, flatShading, map } = meshes[0].material; // smooth parts (flatShading off) stay smooth
    const merged = new THREE.Mesh(
      mergeGeometries(meshes.map((mesh) => colouredCopy(mesh, toRoot))),
      new THREE.MeshLambertMaterial({ vertexColors: true, flatShading, side, map }),
    );
    merged.castShadow = meshes[0].castShadow;
    merged.receiveShadow = meshes[0].receiveShadow;
    for (const mesh of meshes) {
      // Keep children such as a texture on top of a box; only the mesh itself is replaced.
      for (const child of [...mesh.children]) root.attach(child);
      mesh.removeFromParent();
    }
    root.add(merged);
  }
  roots.forEach(bake);
}

// Glowing, see-through and textured materials need their own settings and stay as they are.
// A texture made for many parts at once, such as the wall plaster, is the exception.
function isPlain(material) {
  return material.isMeshLambertMaterial && (!material.map || material.map.userData.shared) && !material.transparent && material.emissive.getHex() === 0;
}

// Each part's colour moves from its material into its corners ("vertex colours").
function colouredCopy(mesh, toRoot) {
  const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
  for (const name of Object.keys(geometry.attributes)) {
    if (name === 'uv' && mesh.material.map) continue;
    if (name !== 'position' && name !== 'normal') geometry.deleteAttribute(name);
  }
  geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(toRoot, mesh.matrixWorld));
  const { r, g, b } = mesh.material.color;
  const colours = new Float32Array(geometry.attributes.position.count * 3);
  for (let i = 0; i < colours.length; i += 3) colours.set([r, g, b], i);
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  return geometry;
}
