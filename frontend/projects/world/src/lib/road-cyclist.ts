import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  AnimationMixer,
  AnimationUtils,
  CanvasTexture,
  Color,
  Group,
  type Material,
  Mesh,
  MeshStandardNodeMaterial,
  MeshBasicNodeMaterial,
  PlaneGeometry,
  type SkinnedMesh,
  SRGBColorSpace,
} from 'three/webgpu';
import type { Disposables } from './disposables';
import type { FigureLook } from './rider-figure';
import { bracket, drivetrain, helmet, roadBike } from './road-bike';

/** The back is centred at three quarters of the torso UV island, which occupies 70% of the tile. */
function jersey(look: FigureLook, resources: Disposables) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const pen = canvas.getContext('2d')!;
  pen.fillStyle = look.kit;
  pen.fillRect(0, 0, 512, 512);
  pen.fillStyle = 'rgba(0,0,0,.22)';
  for (const x of [0, 163, 342]) pen.fillRect(x, 130, 18, 382);
  pen.fillRect(199, 360, 140, 120);
  pen.fillStyle = look.helmet;
  pen.fillRect(0, 486, 512, 17);
  pen.fillRect(358, 450, 154, 16);
  pen.fillStyle = new Color(look.kit).getHSL({ h: 0, s: 0, l: 0 }).l > 0.5 ? '#111618' : '#fff';
  pen.font = 'italic 900 44px Arial';
  pen.textAlign = 'center';
  pen.fillText('Quest', 269, 166, 146);
  pen.fillRect(0, 480, 512, 4);
  pen.fillRect(358, 443, 154, 4);
  for (let x = 202; x < 341; x += 46) pen.fillRect(x, 365, 42, 3);
  const texture = resources.add(new CanvasTexture(canvas));
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function contact(resources: Disposables) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(128, 256);
  for (const [x, y, w, h] of [
    [0.5, 0.5, 0.32, 0.45],
    [0.5, 0.25, 0.07, 0.17],
    [0.5, 0.75, 0.07, 0.17],
    [0.28, 0.55, 0.24, 0.32],
  ]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w, h);
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    gradient.addColorStop(0, 'rgba(10,13,20,.6)');
    gradient.addColorStop(1, 'rgba(10,13,20,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  const material = resources.add(
    new MeshBasicNodeMaterial({
      map: resources.add(new CanvasTexture(canvas)),
      transparent: true,
      depthWrite: false,
    }),
  );
  const shadow = new Mesh(resources.add(new PlaneGeometry(1.45, 2.1)), material);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.023;
  return shadow;
}

/** A single rider owns the loaded skeleton. No cloned scene, extra clock or per-frame geometry. */
export async function roadCyclist(look: FigureLook, resources: Disposables) {
  const file = await new GLTFLoader().loadAsync('/riders/rider.glb');
  const body = file.scene;
  const head = body.getObjectByName('head');
  const clip = file.animations[0];
  const plain = resources.add(
    new MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.77 }),
  );
  const kit = resources.add(
    new MeshStandardNodeMaterial({ map: jersey(look, resources), roughness: 0.69 }),
  );
  // The three marker bits in rider.py distinguish skin, trim, shorts, hair, gloves and socks.
  const ink = [0xc28160, 0x38404e, 0x101823, 0x2a1914, 0xcf8d68, 0x17191c, 0xeef0ee, 0xffffff].map(
    (n) => new Color(n),
  );
  body.traverse((object) => {
    const mesh = object as SkinnedMesh;
    if (!mesh.isSkinnedMesh) return;
    resources.add(mesh.geometry);
    resources.add(mesh.skeleton);
    const old = mesh.material as Material;
    const jersey = old.name === 'kit';
    old.dispose();
    mesh.material = jersey ? kit : plain;
    mesh.frustumCulled = false;
    if (jersey) return;
    const marks = mesh.geometry.getAttribute('color');
    for (let i = 0; i < marks.count; i++) {
      const colour =
        ink[
          (marks.getX(i) > 0.5 ? 4 : 0) +
            (marks.getY(i) > 0.5 ? 2 : 0) +
            (marks.getZ(i) > 0.5 ? 1 : 0)
        ];
      marks.setXYZ(i, colour.r, colour.g, colour.b);
    }
  });
  if (!head || !clip || !body.getObjectByName('body')) throw new Error('Missing cyclist');
  body.getObjectByName('body-coarse')?.removeFromParent();
  const tint = new Color(look.helmet).getHex();
  const group = new Group(),
    rig = new Group();
  group.add(rig, contact(resources));
  rig.add(body, roadBike(tint, resources));
  const hat = helmet(tint, resources);
  body.updateMatrixWorld(true);
  head.attach(hat);
  const { arms, feet } = drivetrain(resources);
  arms.position.copy(bracket);
  rig.add(arms, ...feet);
  const size = look.height === 'tall' ? 1 : 0.925;
  rig.scale.set(size * (look.build === 'muscular' ? 1.11 : 0.95), size, size);
  const mixer = new AnimationMixer(body);
  const seated = mixer.clipAction(AnimationUtils.subclip(clip, 'seated', 0, 30.5, 30)).play();
  resources.add({
    dispose() {
      mixer.stopAllAction();
      mixer.uncacheRoot(body);
    },
  });
  return {
    group,
    turn(forward: number, still: boolean) {
      const angle = -forward;
      seated.time = (((angle / (2 * Math.PI)) % 1) + 1) % 1;
      mixer.update(0);
      rig.rotation.z = still ? 0 : 0.014 * Math.sin(angle);
      arms.rotation.x = angle;
      for (let i = 0; i < 2; i++) {
        const a = angle + i * Math.PI,
          foot = feet[i];
        foot.position.set(
          (i ? 1 : -1) * 0.115,
          bracket.y - 0.1725 * Math.cos(a) + 0.012,
          bracket.z - 0.1725 * Math.sin(a),
        );
        foot.rotation.x = -0.22 - 0.2 * Math.cos(a - 0.5);
      }
    },
  };
}
