// Frees every geometry, material, texture and shadow map below `root`.
// Three.js does not garbage-collect GPU resources, so this must be explicit.
export function disposeObject(root) {
  const resources = new Set();

  root.traverse((object) => {
    if (object.geometry) resources.add(object.geometry);
    if (object.isLight) resources.add(object);

    const materials = [object.material, object.customDepthMaterial].flat().filter(Boolean);
    for (const material of materials) {
      resources.add(material);
      for (const value of Object.values(material)) {
        if (value?.isTexture) resources.add(value);
      }
    }
  });

  for (const resource of resources) resource.dispose();
  root.removeFromParent();
}
