import * as THREE from 'three';

// In metres, +Y up. The bike points down -Z with its rear axle at z=+0.51.
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
const up = V(0, 1, 0);
const sides = [-1, 1];
const carbon = '#21242b',
  rubber = '#101115',
  alloy = '#949597';
const pearl = '#fffdf6',
  bib = '#171a22',
  graphite = '#30343b';
const shade = (c, f) => new THREE.Color(c).multiplyScalar(f);

function child(parent, name, position) {
  const g = new THREE.Group();
  g.name = name;
  if (position) g.position.copy(position);
  parent.add(g);
  return g;
}

// Bake every rigid part into a single indexed mesh. A whole wheel, including
// individually laced spokes, costs one draw call regardless of spoke count.
class Part {
  constructor(group) {
    this.group = group;
    this.xyz = [];
    this.rgb = [];
    this.idx = [];
  }

  add(geometry, color) {
    const k = this.xyz.length / 3;
    const points = geometry.attributes.position;
    const c = new THREE.Color(color);
    for (let i = 0; i < points.count; i++) {
      this.xyz.push(points.getX(i), points.getY(i), points.getZ(i));
      this.rgb.push(c.r, c.g, c.b);
      if (!geometry.index) this.idx.push(k + i);
    }
    if (geometry.index) {
      for (const index of geometry.index.array) this.idx.push(k + index);
    }
    geometry.dispose();
  }

  ball(center, radii, color, angle = 0, segments = 14) {
    const sphere = new THREE.SphereGeometry(1, segments, Math.max(6, Math.round(segments * 0.6)));
    this.add(
      sphere
        .scale(...radii)
        .rotateX(angle)
        .translate(...center),
      color,
    );
  }

  tube(a, b, radius, color, endRadius = radius, segments = 10) {
    const axis = V().subVectors(b, a);
    const geometry = new THREE.CylinderGeometry(endRadius, radius, axis.length(), segments);
    geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, axis.normalize()));
    this.add(geometry.translate(...V().lerpVectors(a, b, 0.5)), color);
  }

  bend(points, radius, color, steps = 18) {
    this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), steps, radius, 7), color);
  }

  hoop(center, radius, thickness, color, arc = TAU, offset = 0, steps = 52) {
    const t = new THREE.TorusGeometry(radius, thickness, 8, steps, arc);
    this.add(
      t
        .rotateY(Math.PI / 2)
        .rotateX(offset)
        .translate(...center),
      color,
    );
  }

  // Rings are [distance, half width, half depth, dorsal offset, tint].
  // The optional projection shapes details such as the scapulae and seams.
  loft(rings, color, transform = (p) => p, count = 20) {
    const k = this.xyz.length / 3;
    rings.forEach(([y, w, d = w, z = 0, tint = 1], j) => {
      const c = shade(color, tint);
      for (let i = 0; i < count; i++) {
        const a = (TAU * i) / count;
        const p = transform(V(w * Math.sin(a), y, z + d * Math.cos(a)), a, j);
        this.xyz.push(...p);
        this.rgb.push(c.r, c.g, c.b);
        if (j === 0) continue;
        const u = k + (j - 1) * count + i,
          v = u + (i === count - 1 ? 1 - count : 1);
        this.idx.push(u, v, u + count, v, v + count, u + count);
      }
    });
    const top = k + (rings.length - 1) * count;
    for (let i = 2; i < count; i++) {
      this.idx.push(k, k + i, k + i - 1, top, top + i - 1, top + i);
    }
  }

  build(roughness = 0.68, metalness = 0.04) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.xyz, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.rgb, 3));
    geometry.setIndex(this.idx);
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness,
        metalness,
      }),
    );
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.name = this.group.name + ' mesh';
    this.group.add(mesh);
    return this.group;
  }
}

function makeWheel(bike, z) {
  const rear = z > 0;
  const wheel = new Part(child(bike, rear ? 'Rear wheel' : 'Front wheel', V(0, 0.34, z)));
  wheel.hoop(V(), 0.325, 0.015, rubber, TAU, 0, 76);
  wheel.hoop(V(), 0.312, 0.013, '#443932', TAU, 0, 76);
  wheel.hoop(V(), 0.278, 0.009, carbon);
  for (const s of sides) {
    // Deep carbon rims, tan sidewalls and hub flanges.
    const wall = new THREE.RingGeometry(0.276, 0.314, 68);
    wheel.add(wall.rotateY((s * Math.PI) / 2).translate(0.011 * s, 0, 0), carbon);
    wheel.hoop(V(0.011 * s), 0.317, 0.0036, '#ac8254');
    wheel.hoop(V(0.011 * s), 0.31, 0.0013, '#636767');
    wheel.tube(V(s * 0.023), V(s * 0.028), 0.023, graphite);
    for (let i = 0; i < 3; i++) {
      wheel.hoop(V(0.011 * s), 0.293, 0.0032, '#707579', 0.28, (i * TAU) / 3, 7);
    }
  }
  const n = rear ? 24 : 20;
  for (let i = 0; i < n; i++) {
    const a = (TAU * i) / n;
    const b = a + (i % 4 < 2 ? 0.46 : -0.46);
    wheel.tube(
      V(i % 2 ? 0.026 : -0.026, 0.019 * Math.cos(b), 0.019 * Math.sin(b)),
      V(0, 0.277 * Math.cos(a), 0.277 * Math.sin(a)),
      0.0009,
      '#585858',
      0.0008,
      5,
    );
  }
  wheel.tube(V(-0.053), V(0.053), 0.015, carbon);
  wheel.tube(V(0, 0.266), V(0, 0.231), 0.0026, graphite);
  wheel.hoop(V(-0.036), 0.07, 0.0053, alloy);
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6;
    wheel.tube(
      V(-0.036, 0.018 * Math.cos(a), 0.018 * Math.sin(a)),
      V(-0.036, 0.068 * Math.cos(a + 0.42), 0.068 * Math.sin(a + 0.42)),
      0.004,
      alloy,
    );
    if (rear) wheel.hoop(V(0.028 + i * 0.005), 0.072 - i * 0.009, 0.0025, alloy, TAU, 0, 28);
  }
  if (rear) wheel.tube(V(0.028), V(0.054), 0.069, '#585957', 0.021);
  return wheel.build(0.44, 0.18);
}

const bracket = V(0, 0.272, 0.112);
function makeFrame(bike, accent) {
  const frame = new Part(bike);
  const top = V(0, 0.749, 0.245),
    head = V(0, 0.795, -0.337);
  const paint = '#272d32';
  frame.tube(bracket, top, 0.024, paint, 0.019);
  frame.tube(top, head, 0.018, paint, 0.023);
  frame.tube(bracket, V(0, 0.66, -0.385), 0.034, paint, 0.028);
  frame.tube(V(0, 0.646, -0.386), head, 0.031, paint, 0.024);
  frame.tube(V(-0.048, 0.272, 0.112), V(0.048, 0.272, 0.112), 0.033, graphite);
  frame.tube(V(0, 0.585, -0.305), V(0, 0.644, -0.366), 0.03, accent, 0.029);
  frame.tube(V(0, 0.75, 0.245), V(0, 0.96, 0.306), 0.014, carbon);
  frame.tube(V(0, 0.75, 0.245), V(0, 0.768, 0.25), 0.018, graphite);
  frame.ball(V(0, 0.976, 0.313), [0.073, 0.022, 0.081], rubber);
  frame.ball(V(0, 0.974, 0.225), [0.034, 0.018, 0.085], rubber);
  frame.ball(V(0, 0.925, 0.321), [0.021, 0.033, 0.016], rubber);
  frame.ball(V(0, 0.925, 0.331), [0.016, 0.026, 0.012], '#ff3022');
  frame.ball(V(0, 0.928, 0.341), [0.01, 0.016, 0.004], '#ffafa0');
  for (const s of sides) {
    const rear = V(s * 0.063, 0.34, 0.51);
    frame.tube(V(s * 0.027, 0.272, 0.112), rear, 0.014, paint, 0.009);
    frame.tube(rear, V(s * 0.04, 0.582, 0.297), 0.01, paint, 0.009);
    frame.tube(V(s * 0.04, 0.582, 0.297), V(s * 0.012, 0.666, 0.222), 0.009, paint, 0.011);
    frame.tube(V(s * 0.055, 0.34, -0.51), V(s * 0.034, 0.634, -0.39), 0.011, paint, 0.018);
    frame.tube(V(s * 0.034, 0.634, -0.39), V(s * 0.012, 0.697, -0.372), 0.018, paint, 0.019);
    frame.ball(rear, [0.009, 0.012, 0.012], alloy);
    frame.tube(V(0, 0.957, 0.303), V(s * 0.035, 0.967, 0.364), 0.003, alloy);
  }
  // Rear derailleur and chain.
  frame.tube(V(0.063, 0.34, 0.51), V(0.063, 0.278, 0.539), 0.011, graphite);
  frame.tube(V(0.063, 0.278, 0.539), V(0.063, 0.219, 0.49), 0.009, graphite);
  frame.hoop(V(0.054, 0.219, 0.49), 0.017, 0.004, carbon, TAU, 0, 16);
  frame.tube(V(0.05, 0.377, 0.112), V(0.043, 0.389, 0.51), 0.0034, alloy);
  frame.tube(V(0.05, 0.167, 0.112), V(0.05, 0.2, 0.49), 0.0032, alloy);
  // Bottle and cage.
  frame.tube(V(0, 0.396, 0.075), V(0, 0.551, -0.102), 0.036, pearl, 0.035, 18);
  frame.tube(V(0, 0.52, -0.067), V(0, 0.54, -0.091), 0.036, accent);
  frame.tube(V(0, 0.552, -0.101), V(0, 0.569, -0.126), 0.035, carbon, 0.012);
  for (const s of sides) {
    frame.bend(
      [
        V(0.01 * s, 0.345, 0.079),
        V(0.013 * s, 0.368, 0.084),
        V(0.036 * s, 0.408, 0.051),
        V(0.039 * s, 0.448, 0.014),
        V(0.031 * s, 0.482, -0.043),
        V(0.009 * s, 0.469, -0.077),
      ],
      0.004,
      carbon,
    );
    frame.tube(V(0.009 * s, 0.469, -0.077), V(0.009 * s, 0.345, 0.079), 0.006, graphite);
  }
  // Integrated cockpit, brake hoods and drops.
  frame.tube(head, V(0, 0.862, -0.317), 0.019, graphite);
  frame.tube(V(0, 0.856, -0.317), V(0, 0.865, -0.443), 0.019, graphite);
  frame.tube(V(-0.17, 0.865, -0.443), V(0.17, 0.865, -0.443), 0.017, carbon);
  for (const s of sides) {
    frame.bend(
      [
        V(s * 0.147, 0.865, -0.443),
        V(s * 0.191, 0.863, -0.459),
        V(s * 0.198, 0.853, -0.529),
        V(s * 0.203, 0.806, -0.564),
        V(s * 0.212, 0.761, -0.549),
        V(s * 0.218, 0.732, -0.475),
        V(s * 0.22, 0.729, -0.427),
      ],
      0.014,
      rubber,
      26,
    );
    frame.tube(V(s * 0.2, 0.845, -0.526), V(s * 0.201, 0.908, -0.589), 0.023, rubber, 0.016);
    frame.bend(
      [V(s * 0.2, 0.87, -0.59), V(s * 0.207, 0.817, -0.608), V(s * 0.206, 0.767, -0.594)],
      0.008,
      graphite,
    );
    frame.tube(V(s * 0.22, 0.729, -0.427), V(s * 0.22, 0.729, -0.433), 0.015, alloy);
  }
  frame.build(0.37, 0.23);
  const crank = new Part(child(bike, 'Cranks', bracket));
  crank.hoop(V(0.05), 0.1, 0.006, alloy);
  crank.hoop(V(0.05), 0.091, 0.008, graphite);
  for (let i = 0; i < 5; i++) {
    const a = (TAU * i) / 5;
    crank.tube(V(0.05), V(0.05, 0.091 * Math.cos(a), 0.091 * Math.sin(a)), 0.012, graphite);
  }
  for (const s of sides) {
    crank.tube(V(s * 0.055), V(s * 0.073, s * 0.172), 0.016, carbon, 0.011);
    crank.tube(V(s * 0.073, s * 0.172), V(s * 0.113, s * 0.172), 0.008, alloy);
  }
  return crank.build(0.38, 0.25);
}

function makeShoe(parent, s, accent) {
  const foot = new Part(child(parent, 'Road shoe'));
  const forward = (p) => p.applyAxisAngle(V(1), -Math.PI / 2);
  foot.loft(
    [
      [-0.199, 0.019, 0.025, 0.048],
      [-0.184, 0.033, 0.043, 0.058],
      [-0.143, 0.037, 0.044, 0.06],
      [-0.106, 0.037, 0.033, 0.057],
      [-0.065, 0.041, 0.033, 0.052],
      [-0.02, 0.049, 0.029, 0.041],
      [0.029, 0.048, 0.026, 0.038],
      [0.062, 0.039, 0.021, 0.037],
      [0.08, 0.022, 0.015, 0.037],
      [0.084, 0.011, 0.009, 0.036],
    ],
    pearl,
    forward,
    16,
  );
  foot.loft(
    [
      [-0.198, 0.023, 0.008, 0.019],
      [-0.168, 0.033, 0.01, 0.018],
      [-0.102, 0.035, 0.008, 0.026],
      [-0.014, 0.049, 0.009, 0.01],
      [0.038, 0.047, 0.009, 0.012],
      [0.081, 0.021, 0.007, 0.025],
    ],
    carbon,
    forward,
    14,
  );
  foot.ball(V(0, 0.008, 0), [0.038, 0.011, 0.033], rubber);
  foot.ball(V(0, 0.06, 0.198), [0.016, 0.016, 0.004], graphite);
  foot.ball(V(0, 0.059, 0.202), [0.011, 0.004, 0.002], accent);
  for (const z of [0.025, 0.068]) {
    foot.ball(V(s * 0.035, 0.061 + z * 0.26, z), [0.01, 0.009, 0.011], graphite);
    foot.tube(
      V(-s * 0.023, 0.065 + z * 0.36, z),
      V(s * 0.031, 0.064 + z * 0.29, z),
      0.004,
      '#bfc1c0',
    );
  }
  return foot.build(0.4);
}

function makeLeg(parent, s, skin, accent) {
  const hip = V(0.089 * s, 1.074, 0.277);
  const thigh = new Part(child(parent, 'Thigh', hip));
  // The local +Y axis runs down the leg, +Z faces the kneecap.
  thigh.loft(
    [
      [-0.08, 0.038, 0.039, -0.016],
      [-0.05, 0.076, 0.085, -0.017],
      [0.006, 0.092, 0.105, -0.008],
      [0.062, 0.093, 0.103, -0.004],
      [0.135, 0.087, 0.098, 0.005],
      [0.212, 0.081, 0.09, 0.01],
      [0.264, 0.076, 0.08, 0.012],
      [0.313, 0.069, 0.075, 0.011],
    ],
    bib,
  );
  thigh.loft(
    [
      [0.282, 0.075, 0.081, 0.011],
      [0.314, 0.071, 0.077, 0.011],
    ],
    '#282d35',
  );
  thigh.loft(
    [
      [0.301, 0.073, 0.079, 0.011],
      [0.305, 0.073, 0.079, 0.011],
    ],
    '#66696b',
  );
  thigh.loft(
    [
      [0.304, 0.069, 0.075, 0.011, 0.57],
      [0.318, 0.07, 0.074, 0.012, 0.83],
      [0.35, 0.068, 0.069, 0.013],
      [0.382, 0.061, 0.064, 0.01],
      [0.411, 0.054, 0.058, 0.005],
      [0.446, 0.053, 0.056, 0.005],
      [0.474, 0.045, 0.044, 0.006],
      [0.494, 0.029, 0.025],
      [0.5, 0.011, 0.013],
    ],
    skin,
    (p) => {
      p.x -= s * Math.exp(-(((p.y - 0.369) / 0.032) ** 2)) * 0.006;
      return p;
    },
  );
  const shin = new Part(child(parent, 'Calf'));
  shin.loft(
    [
      [-0.041, 0.026, 0.027],
      [-0.02, 0.042, 0.044],
      [0.012, 0.05, 0.054],
      [0.053, 0.05, 0.056, -0.003],
      [0.1, 0.055, 0.059, -0.012],
      [0.145, 0.054, 0.06, -0.016],
      [0.196, 0.048, 0.054, -0.015],
      [0.25, 0.04, 0.044, -0.013],
    ],
    skin,
    (p) => {
      p.x -= s * 0.006 * Math.exp(-(((p.y - 0.148) / 0.074) ** 2));
      return p;
    },
  );
  shin.loft(
    [
      [0.232, 0.045, 0.05, -0.012],
      [0.251, 0.042, 0.047, -0.011],
      [0.283, 0.037, 0.04, -0.01],
      [0.357, 0.028, 0.033, -0.004],
      [0.398, 0.026, 0.029],
      [0.432, 0.031, 0.034],
      [0.456, 0.032, 0.034],
      [0.468, 0.027, 0.026],
    ],
    pearl,
  );
  for (const i of [0, 1]) {
    shin.loft(
      [
        [0.24 + 0.012 * i, 0.045, 0.05, -0.012],
        [0.246 + 0.012 * i, 0.044, 0.049, -0.012],
      ],
      carbon,
    );
  }
  const femur = thigh.build(),
    tibia = shin.build(),
    foot = makeShoe(parent, s, accent);
  // Each knee tracks midway between the hip and the wider pedal stance.
  const flare = 0.005;
  femur.rotation.z = -s * Math.asin(flare / 0.447);
  tibia.rotation.z = -s * Math.asin(flare / 0.444);
  const thighLength = Math.sqrt(0.447 ** 2 - flare ** 2);
  const shinLength = Math.sqrt(0.444 ** 2 - flare ** 2);
  return (angle) => {
    const c = Math.cos(angle) * s,
      a = Math.sin(angle) * s;
    const pitch = -0.175 + 0.121 * c - 0.092 * a;
    foot.position.set(0.099 * s, bracket.y + 0.172 * c, bracket.z - 0.172 * a);
    foot.rotation.x = pitch;
    const dy = foot.position.y + 0.09 * Math.cos(pitch) - 0.134 * Math.sin(pitch) - hip.y;
    const dz = foot.position.z + 0.09 * Math.sin(pitch) + 0.134 * Math.cos(pitch) - hip.z;
    // Two-bone IK. The fixed-length femur and tibia follow a closed
    // pedal circle while ankle pitch varies through the power stroke.
    const d = Math.hypot(dy, dz);
    const along = (thighLength ** 2 - shinLength ** 2 + d * d) / (2 * d);
    const lift = Math.sqrt(Math.max(0, thighLength ** 2 - along ** 2));
    const kneeY = (dy * along - dz * lift) / d;
    const kneeZ = (dz * along + dy * lift) / d;
    femur.rotation.x = Math.atan2(kneeZ, kneeY);
    tibia.position.set(0.094 * s, hip.y + kneeY, hip.z + kneeZ);
    tibia.rotation.x = Math.atan2(dz - kneeZ, dy - kneeY);
  };
}

function makeHead(parent, skin) {
  const head = new Part(child(parent, 'Helmet and head'));
  head.tube(V(0, 1.425, -0.208), V(0, 1.5, -0.327), 0.061, skin, 0.057, 20);
  head.loft(
    [
      [1.398, 0.014, 0.024, -0.425, 0.64],
      [1.405, 0.029, 0.041, -0.413, 0.78],
      [1.415, 0.043, 0.057, -0.399, 0.92],
      [1.435, 0.061, 0.067, -0.394],
      [1.462, 0.071, 0.083, -0.38],
      [1.485, 0.079, 0.092, -0.374],
      [1.515, 0.083, 0.096, -0.37],
      [1.552, 0.086, 0.102, -0.366],
      [1.58, 0.075, 0.081, -0.362],
    ],
    skin,
    (p) => {
      if (p.z < -0.419) p.z -= 0.008 * (p.x / 0.063) ** 2;
      return p;
    },
    26,
  );
  head.ball(V(0, 1.438, -0.46), [0.023, 0.004, 0.004], shade(skin, 0.38), -0.18, 16);
  head.ball(V(0, 1.434, -0.46), [0.019, 0.003, 0.0045], '#aa624b', -0.18, 16);
  head.ball(V(0, 1.442, -0.461), [0.018, 0.003, 0.003], '#a45b43', -0.18, 16);
  head.loft(
    [
      [1.461, 0.005, 0.006, -0.464],
      [1.465, 0.014, 0.015, -0.465],
      [1.47, 0.015, 0.016, -0.466],
      [1.479, 0.011, 0.015, -0.465],
      [1.5, 0.009, 0.009, -0.461],
    ],
    skin,
  );
  head.ball(V(0, 1.531, -0.344), [0.089, 0.085, 0.097], '#39291f', -0.07, 22);
  for (const s of sides) {
    head.ball(V(s * 0.084, 1.493, -0.36), [0.014, 0.025, 0.018], skin, -0.29);
    head.ball(V(s * 0.088, 1.494, -0.36), [0.011, 0.016, 0.011], shade(skin, 0.65));
    head.bend(
      [
        V(s * 0.081, 1.551, -0.292),
        V(s * 0.081, 1.473, -0.334),
        V(s * 0.067, 1.435, -0.372),
        V(0, 1.4, -0.392),
      ],
      0.0055,
      carbon,
    );
    head.tube(V(s * 0.086, 1.544, -0.405), V(s * 0.069, 1.435, -0.372), 0.005, carbon);
    head.tube(V(s * 0.089, 1.515, -0.345), V(s * 0.075, 1.505, -0.448), 0.006, rubber);
  }
  head.ball(V(0, 1.506, -0.443), [0.087, 0.035, 0.041], '#172632', 0.16, 18);
  head.ball(V(0, 1.515, -0.447), [0.082, 0.015, 0.039], '#264656', 0.16, 18);

  const center = V(0, 1.561, -0.369);
  const shell = (p) => p.applyAxisAngle(V(1), -Math.PI / 2 + 0.11).add(center);
  head.loft(
    [
      [-0.144, 0.022, 0.017, -0.01],
      [-0.13, 0.062, 0.043, -0.006],
      [-0.093, 0.092, 0.07],
      [-0.037, 0.105, 0.084, 0.005],
      [0.03, 0.102, 0.082, 0.009],
      [0.087, 0.089, 0.062, 0.007],
      [0.122, 0.066, 0.035, 0.006],
      [0.137, 0.027, 0.014],
    ],
    pearl,
    shell,
    32,
  );
  // Fluted intake ports sweep back over the skull and wrap onto the tail.
  for (const s of sides) {
    for (const x of [0.25, 0.63, 0.89]) {
      const thickness = x === 0.89 ? 0.007 : 0.009;
      const ports = [
        [-0.142, 0.022, 0.016, -0.01, 0.001],
        [-0.134, 0.054, 0.038, -0.006, 0.008],
        [-0.093, 0.092, 0.069, 0, thickness],
        [-0.037, 0.105, 0.084, 0.005, thickness],
        [0.03, 0.102, 0.082, 0.009, thickness * 0.8],
        [0.087, 0.089, 0.062, 0.007, thickness],
        [0.122, 0.066, 0.035, 0.006, thickness * 0.8],
        [0.131, 0.042, 0.023, 0.003, 0.001],
      ];
      head.loft(
        ports.map(([y, , d, o, r]) => [y, r, r * 0.78, o + d * Math.sqrt(1 - x * x) - 0.002]),
        rubber,
        (p, _, i) => {
          p.x += s * x * ports[i][1];
          return shell(p);
        },
        10,
      );
    }
    head.ball(V(s * 0.044, 1.531, -0.244), [0.026, 0.008, 0.012], rubber, 0.18);
  }
  head.ball(V(0, 1.509, -0.266), [0.059, 0.009, 0.012], graphite, -0.11);
  return head.build(0.43);
}

function makeArm(body, s, skin, color) {
  const shoulder = V(0.174 * s, 1.387, -0.17);
  const elbow = V(0.238 * s, 1.098, -0.275);
  const wrist = V(0.203 * s, 0.921, -0.496);
  const project = (a, b) => {
    const q = new THREE.Quaternion().setFromUnitVectors(up, V().subVectors(b, a).normalize());
    return (p) => p.applyQuaternion(q).add(a);
  };
  const upper = project(shoulder, elbow);
  body.loft(
    [
      [-0.078, 0.01, 0.012, 0, 0.86],
      [-0.066, 0.034],
      [-0.049, 0.054],
      [-0.026, 0.068],
      [0.01, 0.075],
      [0.063, 0.069],
      [0.111, 0.062],
      [0.168, 0.058],
      [0.206, 0.057],
      [0.221, 0.055],
    ],
    color,
    upper,
  );
  body.loft(
    [
      [0.19, 0.059],
      [0.223, 0.056],
    ],
    shade(color, 0.67),
    upper,
  );
  body.loft(
    [
      [0.206, 0.0585],
      [0.212, 0.058],
    ],
    pearl,
    upper,
  );
  body.loft(
    [
      [0.22, 0.053, 0.053, 0, 0.63],
      [0.233, 0.054, 0.053, 0, 0.87],
      [0.268, 0.047],
      [0.299, 0.04],
      [0.319, 0.039],
      [0.339, 0.031],
      [0.351, 0.015],
    ],
    skin,
    upper,
  );
  body.loft(
    [
      [-0.03, 0.02],
      [-0.015, 0.032],
      [0.012, 0.04],
      [0.052, 0.046],
      [0.085, 0.045],
      [0.137, 0.039],
      [0.186, 0.031],
      [0.239, 0.024],
      [0.29, 0.025],
    ],
    skin,
    project(elbow, wrist),
  );
  body.ball(wrist, [0.028, 0.028, 0.028], graphite);
  body.ball(V(0.201 * s, 0.889, -0.538), [0.037, 0.031, 0.066], carbon, -0.6, 18);
  body.ball(V(0.18 * s, 0.88, -0.551), [0.018, 0.019, 0.037], graphite, -0.52);
  for (let j = 0; j < 4; j++) {
    body.ball(V(0.222 * s, 0.842 + j * 0.009, -0.538 - j * 0.012), [0.011, 0.02, 0.009], skin, 0.2);
  }
}

// Project the wordmark onto the jersey in cloth coordinates so the print
// follows the back's curvature when viewed from either side.
function wordmark(parent, fit) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const context = canvas.getContext('2d');
  context.fillStyle = 'white';
  context.font = 'italic 900 171px Arial, sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'alphabetic';
  context.fillText('Telo', 246, 156);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const decal = new THREE.PlaneGeometry(0.287, 0.108, 24, 10);
  const points = decal.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const y = points.getY(i) + 0.463;
    const a = points.getX(i) / 0.198;
    const pos = fit(y, a, 0.0015);
    points.setXYZ(i, ...pos);
  }
  decal.computeVertexNormals();
  const print = new THREE.Mesh(
    decal,
    new THREE.MeshStandardMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      roughness: 0.78,
    }),
  );
  print.receiveShadow = true;
  parent.add(print);
}

function makeBody(parent, skin, color) {
  const pivot = V(0, 1.042, 0.279);
  const sway = child(parent, 'Upper body', pivot);
  const upper = child(sway, 'Kit', pivot.clone().negate());
  const body = new Part(upper);
  body.loft(
    [
      [0.966, 0.082, 0.074, 0.307],
      [0.986, 0.132, 0.108, 0.3],
      [1.024, 0.162, 0.125, 0.295],
      [1.076, 0.174, 0.125, 0.282],
      [1.13, 0.165, 0.117, 0.256],
      [1.168, 0.158, 0.098, 0.225],
      [1.199, 0.138, 0.074, 0.204],
    ],
    bib,
    (p) => {
      p.z -= 0.01 * Math.exp(-((p.x / 0.03) ** 2));
      return p;
    },
    28,
  );
  const torso = [
    [0.065, 0.161, 0.118, -0.006, 0.54],
    [0.109, 0.161, 0.13, 0.001, 0.83],
    [0.161, 0.156, 0.132, 0.003],
    [0.216, 0.148, 0.128, 0.007],
    [0.255, 0.149, 0.128, 0.01],
    [0.3, 0.161, 0.131, 0.011],
    [0.35, 0.176, 0.136, 0.011],
    [0.416, 0.193, 0.143, 0.012],
    [0.474, 0.205, 0.15, 0.006],
    [0.537, 0.216, 0.139, 0.003],
    [0.58, 0.21, 0.122, 0.001],
    [0.625, 0.177, 0.095, -0.005],
    [0.65, 0.11, 0.076, -0.006],
    [0.662, 0.064, 0.062, -0.01],
  ];
  const axis = V(1);
  const shape = (p) => {
    if (p.z > 0) {
      const u = p.x / 0.18;
      p.z += Math.min(p.z / 0.1, 1) * (0.021 * u ** 2 - 0.005 * Math.exp(-((u / 0.17) ** 2)));
    }
    return p.applyAxisAngle(axis, -0.928).add(pivot);
  };
  const fit = (y, a, lift = 0) => {
    const i = torso.findIndex((t) => t[0] >= y);
    const low = torso[i - 1],
      high = torso[i];
    const f = (y - low[0]) / (high[0] - low[0]);
    const lerp = (j) => THREE.MathUtils.lerp(low[j], high[j], f);
    return shape(V(lerp(1) * Math.sin(a), y, lerp(3) + (lerp(2) + lift) * Math.cos(a)));
  };
  body.loft(torso, color, shape, 48);
  body.loft(
    [
      [0.595, 0.117, 0.086],
      [0.67, 0.085, 0.079],
      [0.684, 0.082, 0.076],
    ],
    shade(color, 0.69),
    shape,
    28,
  );
  wordmark(upper, fit);

  // Three sewn rear pockets, with an elastic lip and reflective trim.
  const row = (y, lift) => Array.from({ length: 21 }, (_, i) => fit(y, (i - 10) * 0.104, lift));
  body.bend(row(0.14, 0.003), 0.004, shade(color, 0.57), 26);
  body.bend(row(0.288, 0.003), 0.005, shade(color, 0.55), 26);
  body.bend(row(0.295, 0.004), 0.0026, shade(color, 1.15), 26);
  for (const s of sides) {
    for (const a of [0.36, 1.03]) {
      body.bend(
        [0.14, 0.161, 0.216, 0.255, 0.288].map((y) => fit(y, s * a, 0.001)),
        0.002,
        shade(color, 0.67),
      );
    }
    body.bend(
      [0.48, 0.56, 0.64, 0.72, 0.8, 0.88].map((a) => fit(0.18, s * a, 0.003)),
      0.004,
      pearl,
    );
    makeArm(body, s, skin, color);
  }
  body.build(0.8, 0);
  makeHead(upper, skin);
  return sway;
}

function contactShadows(parent) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(0,0,0,.76)');
  gradient.addColorStop(0.34, 'rgba(0,0,0,.34)');
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  const material = new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(canvas),
    transparent: true,
    depthWrite: false,
  });
  for (const s of sides) {
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.17, 0.55).rotateX(-Math.PI / 2),
      material,
    );
    shadow.position.set(0, 0.0045, s * 0.51);
    parent.add(shadow);
  }
}

/**
 * Angles are absolute, increasing forward in radians. One wheel revolution
 * covers 2π × 0.34 m. The caller owns course steering and grade at the root.
 */
export function createRider({ color = '#f45b27', skin = '#c48664' } = {}) {
  const group = new THREE.Group();
  group.name = 'Telo rider';
  contactShadows(group);
  const bike = child(group, 'Bicycle');
  const crank = makeFrame(bike, color);
  const front = makeWheel(bike, -0.51),
    rear = makeWheel(bike, 0.51);
  const left = makeLeg(bike, -1, skin, color),
    right = makeLeg(bike, 1, skin, color);
  const torso = makeBody(bike, skin, color);
  function update(crankAngle, wheelAngle, timeSeconds = 0) {
    crank.rotation.x = -crankAngle;
    front.rotation.x = rear.rotation.x = -wheelAngle;
    bike.rotation.z = -0.012 * Math.sin(crankAngle);
    torso.rotation.z = 0.018 * Math.sin(crankAngle - 0.35);
    torso.rotation.x = 0.003 * Math.sin(2 * crankAngle) + 0.004 * Math.sin(timeSeconds * 2.5);
    torso.rotation.y = 0.009 * Math.cos(crankAngle);
    left(crankAngle);
    right(crankAngle);
  }
  function dispose() {
    group.removeFromParent();
    const materials = new Set();
    group.traverse((object) => {
      if (!object.isMesh) return;
      object.geometry.dispose();
      materials.add(object.material);
    });
    for (const material of materials) {
      material.map?.dispose();
      material.dispose();
    }
  }
  update(0, 0);
  return { group, update, dispose };
}
