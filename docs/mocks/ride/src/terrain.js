import * as T from 'three';
import { at, length } from './route.js';
const { smoothstep } = T.MathUtils;
const { sin, cos } = Math;
export const pathWidth = 2.32;
export const shore = (s) =>
  1 - smoothstep(s, 1205, 1315) + smoothstep(s, length - 185, length - 86);
export const bank = (s) =>
  Math.max(
    4.12,
    5.7 +
      1.25 * sin(s * 0.071) +
      0.52 * sin(s * 0.24) +
      3.6 * (1 - cos(s * 0.039)) +
      1.7 * sin(s * 0.012),
  );

export function terrain(scene, maps, rng, plantings) {
  // A single ground-occlusion texture keeps shadows beneath trees beyond the light frustum.
  const sheet = document.createElement('canvas');
  sheet.width = 2048;
  sheet.height = 3072;
  const c = sheet.getContext('2d');
  c.fillStyle = 'white';
  c.fillRect(0, 0, sheet.width, sheet.height);
  c.scale(2.2, 2.2);
  c.translate(320, 1200);
  function pool(x, z, r, density) {
    const g = c.createRadialGradient(x, z, 0, x, z, r);
    g.addColorStop(0, 'rgba(0,0,0,' + density + ')');
    g.addColorStop(0.42, 'rgba(0,0,0,' + density * 0.5 + ')');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(x - r, z - r, 2 * r, 2 * r);
  }
  for (const t of plantings) {
    pool(t.x, t.z, t.height * 0.62, 0.44);
    pool(t.x, t.z, t.height * 0.135, 0.81);
  }
  const shadeMap = new T.CanvasTexture(sheet);
  shadeMap.flipY = false;
  const shade = (p, r = 1.7, strength = 0.72) => pool(p.x, p.z, r, strength);

  const mats = [maps.grass, maps.sand, maps.road].map((map, i) => {
    const mat = new T.MeshStandardMaterial({
      map,
      vertexColors: true,
      roughness: 0.96,
      side: T.DoubleSide,
    });
    if (i === 2) {
      mat.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <map_fragment>',
          `
          vec4 grain=texture2D(map, vMapUv*vec2(1.0,.78));
          vec4 fine=texture2D(map, vMapUv.yx*1.83);
          diffuseColor*=.63*grain+.37*fine;
        `,
        );
      };
    }
    const surface = mat.onBeforeCompile;
    mat.customProgramCacheKey = () => (i === 2 ? 'pavement' : 'park');
    mat.onBeforeCompile = (shader) => {
      surface(shader);
      shader.uniforms.bakedAO = { value: shadeMap };
      shader.vertexShader =
        'varying vec2 groundUv;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
        #include <begin_vertex>
        groundUv=(position.xz+vec2(320.,1200.))*2.2/vec2(2048.,3072.);
      `,
        );
      shader.fragmentShader =
        'uniform sampler2D bakedAO; varying vec2 groundUv;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        diffuseColor.rgb*=texture2D(bakedAO,groundUv).r;
      `,
        );
    };
    return mat;
  });
  // Irregular seams on adjoining ribbons share the same edge vertices.
  const total = Math.round(length / 0.68);
  const grass = new T.Color('#a9c166'),
    sage = new T.Color('#83bb5c');
  const rows = [];
  for (let i = 0; i < total; i++) {
    const s = (i * length) / total,
      a = at(s),
      r = shore(s),
      y = a.p.y;
    const edge = 5.9 + (bank(s) - 5.9) * r;
    const x = pathWidth + rng() * 0.06 - 0.03,
      l = -pathWidth - rng() * 0.062 + 0.031;
    const turf = grass
      .clone()
      .lerp(sage, 0.5 + 0.5 * sin(s * 0.22))
      .multiplyScalar(1.25 + 0.29 * sin(s * 0.42) + 0.19 * sin(s * 0.037));
    const base = new T.Color('#e4e4e4').multiplyScalar(1.04 + 0.068 * sin(s * 0.17));
    const dark = base.clone().multiplyScalar(0.75);
    const e = turf.clone().multiplyScalar(0.6);
    const dirt = new T.Color('#ad9269');
    const hill = (s) => 1.6 + 1.2 * sin(s * 0.08);
    const outside = (dist, h) => [edge + dist, h * (1 - r) - r * (y + 0.3), turf];
    const side = new T.Color('#fff4de').lerp(turf, 1 - r);
    const row = [
      [-43, hill(s) * 1.6, turf],
      [-24, hill(s), turf],
      [-12, 0.19 + 0.14 * sin(0.1 * s), turf],
      [-6, 0.04, turf],
      [l - 0.52, -0.025, turf],
      [l - 0.15, -0.034, e],
      [l - 0.06, -0.044, dirt],
      [l, -0.02, dirt],
      [l + 0.04, 0, dark],
      [l + 0.16, 0, base],
      [0, 0, base],
      [x - 0.16, 0, base],
      [x - 0.04, 0, dark],
      [x, -0.02, dirt],
      [x + 0.06, -0.044, dirt],
      [x + 0.16, -0.034, e],
      [x + 0.44, -0.016, turf],
      [edge - 0.48, 0, turf],
      [edge, -0.07, e],
      [edge + 0.34, -0.18 * r, side],
      [edge + 2.65, -0.77 * y * r, side],
      [edge + 4.4, -(y + 0.15) * r, side],
      outside(9, 0.11),
      outside(17, hill(s)),
      outside(40, 2.4),
    ];
    rows.push(row.map(([x, h, c]) => [a.offset(x, h), c]));
  }
  rows.push(rows[0]);
  for (let start = 0; start < total; start += 126) {
    const end = Math.min(total, start + 126);
    for (const [from, to, material, scale] of [
      [0, 5, 0, 4.2],
      [5, 7, 1, 2.8],
      [7, 13, 2, 5.2],
      [13, 15, 1, 2.8],
      [15, 18, 0, 4.2],
      [18, 21, 1, 4],
      [21, 24, 0, 5],
    ]) {
      const pos = [],
        col = [],
        uv = [],
        idx = [],
        w = to - from + 1;
      for (let i = start; i <= end; i++)
        for (let j = from; j <= to; j++) {
          const [p, c] = rows[i][j];
          const ix = pos.length / 3;
          pos.push(p.x, p.y, p.z);
          col.push(c.r, c.g, c.b);
          if (material === 2)
            uv.push(
              ((j < 10 ? -1 : 1) * p.distanceTo(rows[i][10][0])) / scale + 0.5,
              (i * length) / total / 8.3,
            );
          else uv.push(p.x / scale, p.z / scale);
          if (j !== to && i !== end) idx.push(ix, ix + 1, ix + w, ix + 1, ix + w + 1, ix + w);
        }
      const g = new T.BufferGeometry();
      for (const [name, arr, n] of [
        ['position', pos, 3],
        ['color', col, 3],
        ['uv', uv, 2],
      ])
        g.setAttribute(name, new T.Float32BufferAttribute(arr, n));
      g.setIndex(idx);
      g.computeVertexNormals();
      const m = new T.Mesh(g, mats[material]);
      m.receiveShadow = true;
      scene.add(m);
    }
  }
  return { shade, shadeMap };
}

// Short grass tufts with darker roots. The verge is densest along the trail edge.
export function verges(scene, rng) {
  const mat = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true });
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\n normal*=faceDirection;',
    );
  };
  const groups = [];
  for (let s = 0; s < length; s += 38) {
    const pos = [],
      col = [];
    const green = new T.Color();
    for (let j = 0; j < 1050; j++) {
      const d = s + rng() * 38,
        a = at(d),
        side = rng() < 0.5 ? -1 : 1;
      const x =
        side *
        (pathWidth +
          0.095 +
          rng() ** 2 * (side > 0 ? Math.min(3, bank(d) - pathWidth - 0.45) : 4.8));
      const p = a.offset(x, Math.abs(x) < 2.7 ? -0.044 : -0.026);
      const h =
        (0.036 + 0.117 * rng() ** 2) * (0.75 + 0.39 * sin(d * 0.73) + 0.4 * Math.abs(sin(x * 3.9)));
      const prairie = d > 2440 && d < 2750 && Math.abs(x) > 3.25;
      const wild = prairie || (Math.abs(x) > 3.14 && sin(d * 0.42 + x * 0.58) > 0.48);
      const high = prairie ? h * 5.2 : wild ? h * 2.25 : h;
      green.setHSL(
        (prairie ? 0.102 : 0.171) + rng() * 0.073,
        0.44 + rng() * 0.42,
        (prairie ? 0.28 : 0.14) + rng() * 0.106,
      );
      const { r, g, b } = green;
      for (let k = 0; k < 3; k++) {
        const theta = rng() * 6.28,
          dx = 0.012 * cos(theta),
          dz = 0.012 * sin(theta);
        const tx = p.x + dx * high * 17,
          tz = p.z + dz * high * 17;
        pos.push(p.x - dx, p.y, p.z - dz, p.x + dx, p.y, p.z + dz, tx, p.y + high, tz);
        col.push(r * 0.34, g * 0.38, b * 0.24, r * 0.46, g * 0.48, b * 0.28, r * 1.49, g * 1.28, b);
        if (wild && k === 0 && rng() > 0.58) {
          pos.push(
            tx - 0.022,
            p.y + high,
            tz,
            tx + 0.022,
            p.y + high,
            tz,
            tx,
            p.y + high + 0.045,
            tz + 0.018,
          );
          col.push(1, 0.62, 0.015, 1, 0.83, 0.04, 1, 0.9, 0.15);
        }
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    const normals = new Float32Array(pos.length);
    for (let i = 1; i < pos.length; i += 3) normals[i] = 1;
    geo.setAttribute('normal', new T.BufferAttribute(normals, 3));
    const obj = new T.Mesh(geo, mat);
    obj.receiveShadow = true;
    scene.add(obj);
    groups.push([obj, at(s + 19).p]);
  }
  return (camera) => {
    for (const [m, p] of groups) m.visible = camera.distanceToSquared(p) < 66 * 66;
  };
}
