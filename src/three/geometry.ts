import * as THREE from "three";

/** Rounded rectangle centred on the origin. */
export const roundedRectShape = (width: number, height: number, radius: number): THREE.Shape => {
  const r = Math.min(radius, width / 2, height / 2);
  const x = -width / 2;
  const y = -height / 2;
  const s = new THREE.Shape();
  s.moveTo(x + r, y);
  s.lineTo(x + width - r, y);
  s.quadraticCurveTo(x + width, y, x + width, y + r);
  s.lineTo(x + width, y + height - r);
  s.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  s.lineTo(x + r, y + height);
  s.quadraticCurveTo(x, y + height, x, y + height - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
};

/**
 * Smooth rounded slab: a rounded rectangle extruded with a soft bevel on both
 * faces. Outer dimensions equal width × height × depth. Reused by phones,
 * tablets and laptop lids/bases.
 */
export const roundedSlabGeometry = (
  width: number,
  height: number,
  depth: number,
  radius: number,
  bevel = Math.min(depth * 0.42, 0.045),
): THREE.ExtrudeGeometry => {
  const shape = roundedRectShape(width - bevel * 2, height - bevel * 2, Math.max(0.001, radius - bevel));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.001, depth - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 8,
    curveSegments: 32,
  });
  geo.translate(0, 0, -(depth - bevel * 2) / 2);
  geo.computeVertexNormals();
  return geo;
};

/** Flat rounded rectangle with UVs remapped to 0..1 (ShapeGeometry uses raw coords). */
export const roundedPlaneGeometry = (width: number, height: number, radius: number): THREE.ShapeGeometry => {
  const geo = new THREE.ShapeGeometry(roundedRectShape(width, height, radius), 32);
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) / width + 0.5, uv.getY(i) / height + 0.5);
  }
  uv.needsUpdate = true;
  return geo;
};
