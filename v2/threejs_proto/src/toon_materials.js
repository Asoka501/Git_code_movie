/**
 * 2-3 step cool-shadow Toon Ramp + Inverted-Hull outline factory for Three.js.
 * Matches Muse's v2 recommendation: avoid pure-black shadows; use cool indigo/violet shadow tones.
 */
import * as THREE from 'three';

export function createToonGradientMap(steps = 3) {
  const data = steps === 2
    ? new Uint8Array([105, 105, 128, 255, 255, 255, 255, 255])
    : new Uint8Array([
        86, 84, 122, 255,   // Cool indigo shadow
        162, 160, 194, 255, // Midtone
        255, 255, 255, 255, // Highlight
      ]);
  const tex = new THREE.DataTexture(data, steps, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

export function createToonMaterial(colorHex, gradientMap, emissiveHex = 0x000000, emissiveIntensity = 0.0) {
  return new THREE.MeshToonMaterial({
    color: colorHex,
    gradientMap,
    emissive: emissiveHex,
    emissiveIntensity,
  });
}

/** Add an inverted-hull cel outline mesh as a child of the target mesh. */
export function attachInvertedHullOutline(mesh, thickness = 1.045, outlineColor = 0x181228) {
  const outlineMat = new THREE.MeshBasicMaterial({
    color: outlineColor,
    side: THREE.BackSide,
  });
  const outline = new THREE.Mesh(mesh.geometry, outlineMat);
  outline.scale.setScalar(thickness);
  outline.name = `${mesh.name || 'mesh'}_outline`;
  mesh.add(outline);
  return outline;
}
