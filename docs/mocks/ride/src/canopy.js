import * as THREE from 'three';

const up = new THREE.Vector3(0, 1, 0);
const tau = 2 * Math.PI;
const vector = (x, y, z) => new THREE.Vector3(x, y, z);
const radial = (a, r, y = 0) => vector(Math.cos(a) * r, y, Math.sin(a) * r);

function randomSource(seed) {
  let state = seed | 0;
  return (min, max) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return min + ((max - min) * state) / 4294967296;
  };
}

// Keep each tree to two indexed buffers, including the small forked limbs and roots.
class Surface {
  position = [];
  normal = [];
  uv = [];
  color = [];
  indices = [];
  point(p, n, u, v, tint) {
    this.position.push(p.x, p.y, p.z);
    this.normal.push(n.x, n.y, n.z);
    this.uv.push(u, v);
    this.color.push(tint.r, tint.g, tint.b);
  }
  quad(a, b, c, d) {
    this.indices.push(a, b, d, b, c, d);
  }
  finish() {
    const geo = new THREE.BufferGeometry();
    for (const key of ['position', 'normal', 'uv', 'color']) {
      geo.setAttribute(key, new THREE.Float32BufferAttribute(this[key], key === 'uv' ? 2 : 3));
    }
    geo.setIndex(this.indices);
    return geo;
  }
}

function treeGeometry(type, seed) {
  const rnd = randomSource(seed);
  const willow = type === 'willow';
  const oak = type === 'oak';
  const spread = rnd(0.88, 1.13) * (willow ? 1.17 : oak ? 1.05 : 0.88);
  const wood = new Surface();
  const leaves = new Surface();
  const jitter = (a) => vector(rnd(-a, a), rnd(-a, a), rnd(-a, a));
  const hue = willow
    ? new THREE.Color(1.85, 1.35, 0.6)
    : oak
      ? new THREE.Color(1.07, 1.13, 0.81)
      : new THREE.Color(1.5, 1.05, 0.58);

  // Parallel-transport the seam along a tapered, crooked limb.
  function limb(points, base, end, sides, trunk = false) {
    let axis = vector(0.4, 0, 0.9);
    let length = 0;
    const uvStart = rnd(0, 1);
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const t = i / (points.length - 1);
      const radius = end + (base - end) * Math.pow(1 - t, 1.13);
      const tangent = points[Math.min(i + 1, points.length - 1)]
        .clone()
        .sub(points[Math.max(i - 1, 0)])
        .normalize();
      const side = tangent.clone().cross(axis).normalize();
      axis = side.clone().cross(tangent).normalize();
      const tint = new THREE.Color(0.66, 0.62, 0.56).multiplyScalar(
        (0.5 + 0.5 * Math.min(1, Math.max(0, p.y))) * rnd(0.85, 1.06),
      );
      if (i) length += p.distanceTo(points[i - 1]);
      for (let j = 0; j <= sides; j++) {
        const angle = (tau * j) / sides;
        const n = axis
          .clone()
          .multiplyScalar(Math.cos(angle))
          .addScaledVector(side, Math.sin(angle));
        let r = radius * (1 + 0.08 * Math.cos(3 * angle + 0.35 * i));
        if (trunk) r *= 1 + (0.4 + 0.2 * Math.sin(5 * angle)) * Math.exp(-3 * p.y);
        const k = wood.position.length / 3;
        wood.point(p.clone().addScaledVector(n, r), n, j / sides, uvStart + length * 0.42, tint);
        if (i && j) wood.quad(k - sides - 2, k - sides - 1, k, k - 1);
      }
    }
  }

  // Broader, shared crown normals soften lighting across individual leaf sprays.
  function spray(start, dir, size, width, tintFactor) {
    const tip = start.clone().addScaledVector(dir, size);
    const across = jitter(1)
      .cross(dir)
      .normalize()
      .multiplyScalar(width * 0.5);
    const n = vector(tip.x * 0.37, (tip.y - 6.1) * 0.6, tip.z * 0.37)
      .add(jitter(1.1))
      .normalize();
    const light = Math.min(1.25, Math.max(0.32, (tip.y - 1) * 0.12));
    const color = hue.clone().multiplyScalar(light * tintFactor * rnd(0.64, 1.32));
    const base = color.clone().multiplyScalar(0.53);
    const i = leaves.position.length / 3;
    leaves.point(start.clone().sub(across), n, 0, 0, base);
    leaves.point(start.clone().add(across), n, 1, 0, base);
    leaves.point(tip.clone().add(across), n, 1, 1, color);
    leaves.point(tip.clone().sub(across), n, 0, 1, color);
    leaves.quad(i, i + 1, i + 2, i + 3);
  }

  const lean = radial(rnd(0, tau), willow ? rnd(1.0, 1.85) : rnd(0.05, 0.9));
  const trunk = [vector(0, -0.24, 0), vector(0, 0.25, 0)];
  const girth = rnd(0.34, 0.49);
  for (let i = 1; i <= 11; i++) {
    trunk.push(
      lean
        .clone()
        .multiplyScalar(i / 11)
        .addScaledVector(up, 0.8 * i)
        .add(jitter(0.13)),
    );
  }
  limb(trunk, girth, 0.06, 12, true);
  for (let i = 0; i < 7; i++) {
    const a = (i * tau) / 7 + rnd(-0.16, 0.16);
    limb(
      [vector(0, 0.72, 0), radial(a, 0.38, 0.14), radial(a + 0.1, rnd(0.72, 1.5), -0.11)],
      girth * 0.56,
      0.03,
      6,
    );
  }
  const phase = rnd(0, tau);
  for (let j = 0; j < 13; j++) {
    const level = j / 12;
    const a = phase + j * 2.4 + rnd(-0.36, 0.36);
    const origin = trunk[4 + Math.floor(8 * level)];
    const radius = (4.1 - 3.7 * level * level) * spread * rnd(0.72, 1.15);
    const rise = rnd(1.7, 3.5) - level * level * 0.86;
    const branch = [origin];
    for (let i = 1; i <= 6; i++) {
      const t = i / 6;
      const lift = rise * t + (willow ? 1.25 : 0.28) * Math.sin(t * Math.PI);
      branch.push(
        origin
          .clone()
          .add(radial(a, t * radius, lift))
          .add(jitter(0.22)),
      );
    }
    limb(branch, (0.21 - 0.13 * level) * rnd(0.66, 1.05), 0.025, 7);
    for (let i = 0; i < 7; i++) {
      const base = branch[2 + Math.floor((i * 4) / 6)];
      const angle = a + (i % 2 ? -1 : 1) * rnd(0.26, 1.65);
      const reach = radial(angle, rnd(0.88, 1.9), rnd(0.18, 1.61));
      const fork = [base];
      for (let k = 1; k < 4; k++) {
        fork.push(
          base
            .clone()
            .addScaledVector(reach, k / 3)
            .add(jitter(0.2)),
        );
      }
      limb(fork, rnd(0.035, 0.07), 0.011, 4);
      for (let k = 0; k < 4; k++) {
        const tip = fork[Math.min(k + 1, 3)];
        const outward = radial(angle + rnd(-1.5, 1.5), rnd(0.35, 1), rnd(-0.34, 0.94));
        const twig = tip.clone().add(outward);
        limb([tip, twig], 0.018, 0.006, 3);
        for (let n = 0; n < 5; n++) {
          const dir = outward.clone().add(jitter(1.25)).normalize();
          const base = tip.clone().lerp(twig, rnd(0.33, 1));
          const size = rnd(0.66, 1.34) * (oak ? 1 : 1.2);
          spray(base, dir, size, size, 1.1);
        }
        if (willow && Math.hypot(twig.x, twig.z) > 3.0) {
          const length = Math.min(twig.y - 3.4, rnd(1.3, 4.8));
          const down = vector(rnd(-0.1, 0.18), -1, rnd(-0.14, 0.12)).normalize();
          for (let n = 0; n < length - 1.15; n += 0.8) {
            const anchor = twig.clone().addScaledVector(down, n);
            spray(anchor, down, 1.52, rnd(0.35, 0.7), 1.5);
            spray(anchor, down, 1.35, rnd(0.3, 0.75), 1.4);
          }
        }
      }
    }
  }
  const bark = wood.finish(),
    crown = leaves.finish();
  crown.computeBoundingBox();
  const factor = 1 / crown.boundingBox.max.y;
  for (const geo of [bark, crown]) geo.scale(factor, factor, factor);
  return { bark, crown };
}

// The distant silhouettes are orthographic renders of the meshes above. Gradually
// trade the two over a short distance without alpha blending or a second render pass.
function softenTransition(material, distant) {
  material.customProgramCacheKey = () => (distant ? 'trees-far' : 'trees-near');
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying float farWeight;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
       #ifdef USE_INSTANCING
         mat4 treeMatrix = modelMatrix * instanceMatrix;
       #else
         mat4 treeMatrix = modelMatrix;
       #endif
       float height = length(treeMatrix[1].xyz);
       float separation = distance(treeMatrix[3].xz, cameraPosition.xz);
       farWeight = smoothstep(18.0, 32.0, separation - 1.6 * height);`,
      );
    shader.fragmentShader =
      'varying float farWeight;\n' +
      shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
       float threshold = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
       if (threshold ${distant ? '>=' : '<'} farWeight) discard;`,
      );
  };
  return material;
}

const seeds = { oak: 132, maple: 376, willow: 82 };

export async function createCanopy(scene, placements) {
  const loader = new THREE.TextureLoader();
  const maps = {};
  await Promise.all(
    ['bark.jpg', 'ash.png', 'oak.png', ...Object.keys(seeds).map((k) => k + '-far.png')].map(
      async (file) => {
        const texture = await loader.loadAsync('./trees/' + file);
        texture.colorSpace = THREE.SRGBColorSpace;
        maps[file] = texture;
      },
    ),
  );
  const bark = maps['bark.jpg'];
  bark.wrapS = bark.wrapT = THREE.RepeatWrapping;
  bark.anisotropy = 4;
  const wood = softenTransition(
    new THREE.MeshLambertMaterial({ map: bark, vertexColors: true }),
    false,
  );
  const silhouettes = new THREE.PlaneGeometry(1.35, 1.08).translate(0, 0.5, 0);
  const grove = new THREE.Group();
  grove.name = 'Waterfront trees';
  scene.add(grove);
  const batches = [];
  const resources = new Set([wood, silhouettes, ...Object.values(maps)]);

  for (const [type, seed] of Object.entries(seeds)) {
    const locations = placements.filter((p) => p.type === type);
    if (locations.length === 0) continue;
    const canopy = softenTransition(
      new THREE.MeshLambertMaterial({
        map: maps[type === 'oak' ? 'oak.png' : 'ash.png'],
        side: THREE.DoubleSide,
        vertexColors: true,
        alphaTest: type === 'oak' ? 0.34 : 0.23,
        shadowSide: THREE.DoubleSide,
      }),
      false,
    );
    const cutout = softenTransition(
      new THREE.MeshBasicMaterial({
        map: maps[type + '-far.png'],
        alphaTest: 0.37,
      }),
      true,
    );
    resources.add(canopy);
    resources.add(cutout);
    const far = new THREE.InstancedMesh(silhouettes, cutout, locations.length);
    far.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    far.frustumCulled = false;
    far.count = 0;
    grove.add(far);
    resources.add(far);
    const models = [treeGeometry(type, seed), treeGeometry(type, seed * 5 + 18)];
    for (const { bark, crown } of models) {
      resources.add(bark);
      resources.add(crown);
    }

    // Share mesh buffers across all placements. Individual near-tree bounds
    // let the renderer cull branches behind the rider and outside the sun camera.
    const trees = locations.map(({ x, y, z, height, seed: id }, i) => {
      const rnd = randomSource(Math.imul((id ?? i) + 1, 1597334677));
      const model = models[rnd(0, 1) < 0.5 ? 0 : 1];
      const width = height * rnd(0.85, 1.16);
      const tree = new THREE.Group();
      tree.position.set(x, y, z);
      tree.rotation.y = rnd(0, tau);
      tree.scale.set(width, height, width);
      if (type === 'willow') {
        tree.position.y += 0.22;
        tree.scale.y = Math.max(height, 13);
      }
      tree.visible = false;
      tree.matrixAutoUpdate = false;
      tree.updateMatrix();
      tree.add(new THREE.Mesh(model.bark, wood), new THREE.Mesh(model.crown, canopy));
      for (const mesh of tree.children) {
        mesh.castShadow = mesh.receiveShadow = true;
        mesh.matrixAutoUpdate = false;
      }
      grove.add(tree);
      return { tree, x, z, width, height, near: 18 + 1.6 * height };
    });
    batches.push({ trees, far });
  }

  const proxy = new THREE.Object3D();
  return {
    update(cameraPosition) {
      for (const { trees, far } of batches) {
        let count = 0;
        for (const { tree, x, z, width, height, near } of trees) {
          const dx = cameraPosition.x - x,
            dz = cameraPosition.z - z;
          const distance2 = dx * dx + dz * dz;
          tree.visible = distance2 < (near + 14) ** 2;
          if (distance2 >= near ** 2 && distance2 < 310 ** 2) {
            proxy.position.copy(tree.position);
            proxy.rotation.y = Math.atan2(dx, dz);
            proxy.scale.set(width, height, width);
            proxy.updateMatrix();
            far.setMatrixAt(count++, proxy.matrix);
          }
        }
        far.count = count;
        far.visible = count > 0;
        if (count) {
          far.instanceMatrix.clearUpdateRanges();
          far.instanceMatrix.addUpdateRange(0, count * 16);
          far.instanceMatrix.needsUpdate = true;
        }
      }
    },
    dispose() {
      grove.removeFromParent();
      for (const resource of resources) resource.dispose();
    },
  };
}
