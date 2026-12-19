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

/* ------------------------------------------------------------------ */
/* Blueprint helpers (millimetre units)                                */
/* ------------------------------------------------------------------ */

/** Rounded rectangle centred on the origin with individual corner radii. */
export const cornerRectShape = (
  w: number,
  h: number,
  r: number | { tl: number; tr: number; br: number; bl: number }
) => {
  const c = typeof r === "number" ? { tl: r, tr: r, br: r, bl: r } : r;
  const x = -w / 2;
  const y = -h / 2;
  const s = new THREE.Shape();
  s.moveTo(x + c.bl, y);
  s.lineTo(x + w - c.br, y);
  s.quadraticCurveTo(x + w, y, x + w, y + c.br);
  s.lineTo(x + w, y + h - c.tr);
  s.quadraticCurveTo(x + w, y + h, x + w - c.tr, y + h);
  s.lineTo(x + c.tl, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - c.tl);
  s.lineTo(x, y + c.bl);
  s.quadraticCurveTo(x, y, x + c.bl, y);
  return s;
};

/**
 * Squircle-like continuous corner: a superellipse corner reads closer to
 * modern phone outlines than a plain circular arc.
 */
export const continuousRectShape = (w: number, h: number, r: number, n = 4.2, steps = 28) => {
  const s = new THREE.Shape();
  const corners: [number, number, number][] = [
    [w / 2 - r, h / 2 - r, 0],
    [-w / 2 + r, h / 2 - r, Math.PI / 2],
    [-w / 2 + r, -h / 2 + r, Math.PI],
    [w / 2 - r, -h / 2 + r, (3 * Math.PI) / 2],
  ];
  corners.forEach(([cx, cy, a0], ci) => {
    for (let i = 0; i <= steps; i++) {
      const a = a0 + (i / steps) * (Math.PI / 2);
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const px = cx + r * Math.sign(ca) * Math.pow(Math.abs(ca), 2 / n);
      const py = cy + r * Math.sign(sa) * Math.pow(Math.abs(sa), 2 / n);
      if (ci === 0 && i === 0) s.moveTo(px, py);
      else s.lineTo(px, py);
    }
  });
  s.closePath();
  return s;
};

/**
 * Solid slab with rounded outline and rounded edges, centred on the origin,
 * thickness along z. `edge` is the edge rounding radius.
 */
export const outlineSlabGeometry = (
  outline: (w: number, h: number, r: number) => THREE.Shape,
  w: number,
  h: number,
  t: number,
  corner: number,
  edge: number,
  edgeSegments = 6
) => {
  const e = Math.min(edge, t / 2 - 0.01);
  const shape = outline(w - 2 * e, h - 2 * e, Math.max(corner - e, 0.5));
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(t - 2 * e, 0.01),
    bevelEnabled: true,
    bevelThickness: e,
    bevelSize: e,
    bevelSegments: edgeSegments,
    curveSegments: 48,
  });
  g.translate(0, 0, -(t - 2 * e) / 2);
  g.computeVertexNormals();
  return g;
};

/** Flat shape as a mesh geometry (for glass panels, screens). */
export const flatShapeGeometry = (shape: THREE.Shape) => {
  const g = new THREE.ShapeGeometry(shape, 48);
  // ShapeGeometry UVs are in shape units; normalise to 0..1 so textures fit.
  g.computeBoundingBox();
  const bb = g.boundingBox!;
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (pos.getX(i) - bb.min.x) / (bb.max.x - bb.min.x), (pos.getY(i) - bb.min.y) / (bb.max.y - bb.min.y));
  }
  uv.needsUpdate = true;
  return g;
};

/** Ring for a camera lens: a lathe profile with a soft chamfer on the outer lip. */
export const lensRingGeometry = (outer: number, inner: number, height: number) => {
  const ro = outer / 2;
  const ri = inner / 2;
  const ch = Math.min(0.45, height * 0.35);
  const pts = [
    new THREE.Vector2(ri, 0),
    new THREE.Vector2(ro - 0.2, 0),
    new THREE.Vector2(ro, 0.2),
    new THREE.Vector2(ro, height - ch),
    new THREE.Vector2(ro - ch, height),
    new THREE.Vector2(ri + 0.25, height),
    new THREE.Vector2(ri, height - 0.3),
    new THREE.Vector2(ri, 0),
  ];
  const g = new THREE.LatheGeometry(pts, 72);
  // Lathe is around Y; turn it so the ring points along -Z (out of the back).
  g.rotateX(-Math.PI / 2);
  g.computeVertexNormals();
  return g;
};

/**
 * Lens ring with rounded lips (arc profile) so highlights roll smoothly over
 * the edge instead of breaking on hard lathe corners. Points along -Z.
 */
export const roundedLensRingGeometry = (outer: number, inner: number, height: number) => {
  const ro = outer / 2;
  const ri = inner / 2;
  const lip = Math.min(0.55, height * 0.42, (ro - ri) * 0.45);
  const pts: THREE.Vector2[] = [];
  const arc = (cx: number, cy: number, r: number, a0: number, a1: number, n = 10) => {
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      pts.push(new THREE.Vector2(cx + r * Math.cos(a), cy + r * Math.sin(a)));
    }
  };
  pts.push(new THREE.Vector2(ri, -0.05));
  pts.push(new THREE.Vector2(ro - 0.15, -0.05));
  pts.push(new THREE.Vector2(ro, 0.12));
  // outer lip: from the side wall round over to the top face
  arc(ro - lip, height - lip, lip, 0, Math.PI / 2);
  // inner lip: from the top face down into the bore
  arc(ri + lip * 0.6, height - lip * 0.6, lip * 0.6, Math.PI / 2, Math.PI);
  pts.push(new THREE.Vector2(ri, 0));
  const g = new THREE.LatheGeometry(pts, 96);
  g.rotateX(-Math.PI / 2);
  g.computeVertexNormals();
  return g;
};

/** Rounded side button, lying along Y, sticking out along +X by `out`. */
export const sideButtonGeometry = (length: number, depth: number, out: number) => {
  const r = Math.min(depth / 2 - 0.01, 1.2);
  const s = cornerRectShape(depth - 0.3, length - 0.3, r);
  const bevel = 0.15;
  const g = new THREE.ExtrudeGeometry(s, {
    depth: Math.max(out - 2 * bevel, 0.05),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 4,
    curveSegments: 16,
  });
  // shape in XY (x = depth across the side, y = length), extruded along Z → turn so it extrudes along +X
  g.rotateY(Math.PI / 2);
  g.computeVertexNormals();
  return g;
};
