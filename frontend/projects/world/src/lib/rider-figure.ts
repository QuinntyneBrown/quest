import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  Group,
  Mesh,
  MeshLambertNodeMaterial,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three/webgpu';
import type { Disposables } from './disposables';
import { kneeAt } from './leg-pose';

/** As much of a look as the figure is drawn from. */
export interface FigureLook {
  readonly height: 'tall' | 'short';
  readonly build: 'muscular' | 'slim';
  /** The colour of the helmet and the bike's frame, as `#rrggbb`. */
  readonly helmet: string;
  /** The colour of the kit, as `#rrggbb`. */
  readonly kit: string;
}

// The bike, in metres: x to the rider's right, y up, z the way they ride.
const WHEEL = 0.34;
const REAR = new Vector3(0, WHEEL, -0.5);
const FRONT = new Vector3(0, WHEEL, 0.54);
const BRACKET = new Vector3(0, 0.29, -0.04);
const CRANK = 0.17;
const PEDAL_OUT = 0.11;
const UP = new Vector3(0, 1, 0);

/**
 * The rider on their bike, built from the look the rider chose: taller or shorter, heavier or
 * lighter in the limbs, the helmet and the frame in one colour and the kit in another. It is a
 * few dozen simple shapes sharing four geometries, with no skeleton: each frame the cranks are
 * turned and the legs are bent to keep the feet on the pedals, which is all that moves. Every
 * geometry and material it makes is added to `disposables`.
 */
export class RiderFigure {
  /** The whole figure, to place on the path. */
  readonly group = new Group();

  private readonly cranks = new Group();
  private readonly legs: { thigh: Mesh; shin: Mesh; side: number }[] = [];
  private readonly hip: Vector3;
  private readonly thigh: number;
  private readonly shin: number;
  private readonly limb: number;
  private readonly tube: CylinderGeometry;

  constructor(look: FigureLook, disposables: Disposables) {
    const tall = look.height === 'tall' ? 1 : 0.9;
    const heavy = look.build === 'muscular' ? 1.28 : 1;
    this.limb = 0.055 * heavy;
    this.thigh = 0.44 * tall;
    this.shin = 0.46 * tall;

    // Four shapes, each made once and scaled into every part.
    this.tube = disposables.add(new CylinderGeometry(1, 1, 1, 7));
    const ball = disposables.add(new SphereGeometry(1, 10, 8));
    const tyre = disposables.add(new TorusGeometry(WHEEL - 0.02, 0.022, 6, 18));
    const block = disposables.add(new BoxGeometry(1, 1, 1));
    const paint = (hex: string | number) =>
      disposables.add(new MeshLambertNodeMaterial({ color: new Color(hex) }));
    const frame = paint(look.helmet);
    const kit = paint(look.kit);
    const skin = paint(0xc48664);
    const dark = paint(0x15191b);
    const metal = paint(0x8d969b);

    const saddle = new Vector3(0, 0.9 * tall, -0.2);
    const bars = new Vector3(0, 0.93 * tall, 0.4);
    this.hip = new Vector3(0, saddle.y + 0.07, saddle.z + 0.02);
    const shoulder = new Vector3(0, this.hip.y + 0.4 * tall, this.hip.z + 0.36 * tall);
    const head = new Vector3(0, shoulder.y + 0.17, shoulder.z + 0.1);

    // The bike.
    for (const axle of [REAR, FRONT]) {
      const wheel = new Mesh(tyre, dark);
      wheel.position.copy(axle);
      wheel.rotation.y = Math.PI / 2;
      this.group.add(wheel);
    }
    const seatTop = new Vector3(0, saddle.y - 0.04, saddle.z);
    const headTop = new Vector3(0, bars.y - 0.06, bars.z - 0.08);
    for (const [from, to] of [
      [BRACKET, seatTop],
      [BRACKET, headTop],
      [seatTop, headTop],
      [BRACKET, REAR],
      [seatTop, REAR],
      [headTop, FRONT],
    ])
      this.group.add(this.bar(frame, from, to, 0.022));
    this.group.add(this.part(block, dark, saddle, 0.13, 0.04, 0.25));
    this.group.add(
      this.bar(metal, new Vector3(-0.2, bars.y, bars.z), new Vector3(0.2, bars.y, bars.z), 0.014),
    );

    // The cranks turn about the bottom bracket; the pedals ride on them.
    this.cranks.position.copy(BRACKET);
    for (const side of [1, -1]) {
      const arm = this.bar(
        metal,
        new Vector3(side * 0.07, 0, 0),
        new Vector3(side * 0.07, side * CRANK, 0),
        0.012,
      );
      this.cranks.add(arm);
      this.cranks.add(
        this.part(block, dark, new Vector3(side * PEDAL_OUT, side * CRANK, 0), 0.09, 0.02, 0.07),
      );
    }
    this.group.add(this.cranks);

    // The rider: body and arms stand still, bent over the bars.
    this.group.add(this.bar(kit, this.hip, shoulder, 0.13 * heavy));
    this.group.add(this.part(ball, dark, this.hip, 0.14 * heavy, 0.12, 0.15 * heavy));
    for (const side of [1, -1]) {
      const from = new Vector3(side * 0.17 * heavy, shoulder.y, shoulder.z);
      const grip = new Vector3(side * 0.19, bars.y + 0.03, bars.z);
      const elbow = from
        .clone()
        .lerp(grip, 0.5)
        .add(new Vector3(side * 0.03, -0.05, 0));
      this.group.add(this.bar(kit, from, elbow, this.limb * 0.95));
      this.group.add(this.bar(skin, elbow, grip, this.limb * 0.8));
    }
    this.group.add(this.part(ball, skin, head, 0.105, 0.115, 0.115));
    const helmet = this.part(
      ball,
      frame,
      head.clone().add(new Vector3(0, 0.035, -0.01)),
      0.125,
      0.105,
      0.15,
    );
    this.group.add(helmet);

    // The legs are placed each frame.
    for (const side of [1, -1]) {
      const thigh = new Mesh(this.tube, dark);
      const shin = new Mesh(this.tube, skin);
      this.legs.push({ thigh, shin, side });
      this.group.add(thigh, shin);
    }
    this.turn(0);
  }

  /** Turns the cranks to this many radians and keeps the feet on the pedals. */
  turn(angle: number): void {
    this.cranks.rotation.x = angle;
    for (const { thigh, shin, side } of this.legs) {
      // The right pedal leads the left by half a turn.
      const pedal = angle + (side === 1 ? 0 : Math.PI);
      const foot = {
        y: BRACKET.y + CRANK * Math.cos(pedal) + 0.03,
        z: BRACKET.z + CRANK * Math.sin(pedal),
      };
      const knee = kneeAt(this.hip, foot, this.thigh, this.shin);
      const x = side * 0.1;
      this.stretch(
        thigh,
        new Vector3(x * 0.9, this.hip.y, this.hip.z),
        new Vector3(x, knee.y, knee.z),
        this.limb * 1.5,
      );
      this.stretch(
        shin,
        new Vector3(x, knee.y, knee.z),
        new Vector3(side * PEDAL_OUT, foot.y, foot.z),
        this.limb,
      );
    }
  }

  /** A bar from one point to another. */
  private bar(material: MeshLambertNodeMaterial, from: Vector3, to: Vector3, radius: number): Mesh {
    return this.stretch(new Mesh(this.tube, material), from, to, radius);
  }

  /** Lays a mesh of the unit tube from one point to another. */
  private stretch(mesh: Mesh, from: Vector3, to: Vector3, radius: number): Mesh {
    const along = to.clone().sub(from);
    const length = along.length();
    mesh.position.copy(from).addScaledVector(along, 0.5);
    mesh.scale.set(radius, length, radius);
    mesh.quaternion.copy(new Quaternion().setFromUnitVectors(UP, along.divideScalar(length || 1)));
    return mesh;
  }

  private part(
    geometry: SphereGeometry | BoxGeometry,
    material: MeshLambertNodeMaterial,
    at: Vector3,
    x: number,
    y: number,
    z: number,
  ): Mesh {
    const mesh = new Mesh(geometry, material);
    mesh.position.copy(at);
    mesh.scale.set(x, y, z);
    return mesh;
  }
}
