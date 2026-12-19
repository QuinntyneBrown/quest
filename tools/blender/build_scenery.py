"""Builds a Quest scenery in Blender and writes what the app draws.

    blender --background --factory-startup --python tools/blender/build_scenery.py -- tools/blender/sceneries/lakeside.json

It writes, under frontend/projects/quest/public/scenery/<id>/:

    <id>.glb    the scenery: glTF binary, +Y up, coloured by vertex with its lighting baked into
                the colours; no textures, no normals and no materials, so the app draws it unlit
    path.json   the looping path the rider follows, as points in the app's coordinates, and the
                sky's colour and haze
    map.json    the loop and the shoreline from above, for the ride map

`--blend <file>` also saves the Blender scene, to look the scenery over. Everything is made by this
script from the scenery file's seed: a change made by hand in Blender is lost on the next build.

The approach is Telo Ride 1's (tools/blender/build_course.py in QuinntyneBrown/ride-one): geometry
from a script, colour and light in the vertices, a few meshes joined by kind so the app draws a
handful of draw calls. It is written new for Quest, whose sceneries are places with a looping path,
not courses built from a class.
"""

import json
import math
import random
import sys
from pathlib import Path

import bpy
import numpy as np

REPO = Path(__file__).resolve().parents[2]

# The sun: from over the lake, high. Baked into the colours; the app adds no light.
SUN = np.array([-0.45, -0.35, 0.82])
SUN = SUN / np.linalg.norm(SUN)


def srgb(r, g, b):
    """A colour as it is meant to look, in the linear values glTF vertex colours hold."""
    return tuple(((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92 for c in (r, g, b))


def smoothstep(edge0, edge1, x):
    t = np.clip((x - edge0) / (edge1 - edge0), 0.0, 1.0)
    return t * t * (3 - 2 * t)


class Group:
    """Faces of one kind, gathered from every part and joined into one mesh."""

    def __init__(self, name, shade=0.34, ambient=0.74):
        self.name = name
        self.shade = shade
        self.ambient = ambient
        self.verts = []
        self.colors = []
        self.faces = []

    def add(self, verts, faces, colors):
        base = len(self.verts)
        self.verts.extend(verts)
        self.colors.extend(colors)
        self.faces.extend(tuple(base + index for index in face) for face in faces)

    def box(self, centre, size, color, yaw=0.0):
        """A box standing on `centre`'s z, its faces with their own corners so they shade flat."""
        cx, cy, cz = centre
        sx, sy, sz = size[0] / 2, size[1] / 2, size[2]
        cos, sin = math.cos(yaw), math.sin(yaw)
        corner = lambda x, y, z: (cx + x * cos - y * sin, cy + x * sin + y * cos, cz + z)
        quads = [
            [(-sx, -sy, 0), (sx, -sy, 0), (sx, -sy, sz), (-sx, -sy, sz)],
            [(sx, -sy, 0), (sx, sy, 0), (sx, sy, sz), (sx, -sy, sz)],
            [(sx, sy, 0), (-sx, sy, 0), (-sx, sy, sz), (sx, sy, sz)],
            [(-sx, sy, 0), (-sx, -sy, 0), (-sx, -sy, sz), (-sx, sy, sz)],
            [(-sx, -sy, sz), (sx, -sy, sz), (sx, sy, sz), (-sx, sy, sz)],
        ]
        for quad in quads:
            self.add([corner(*point) for point in quad], [(0, 1, 2, 3)], [color] * 4)

    def build(self, collection):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.verts, [], self.faces)
        mesh.update()
        colors = np.array(self.colors, dtype=np.float64)
        # Bake the sun: each vertex is lit by how far it faces it, over an even sky light.
        normals = np.array([vertex.normal[:] for vertex in mesh.vertices])
        light = self.ambient + self.shade * np.clip(normals @ SUN, 0.0, 1.0)
        colors = np.clip(colors * light[:, None], 0.0, 1.0)
        attribute = mesh.color_attributes.new(name="Color", type="FLOAT_COLOR", domain="POINT")
        attribute.data.foreach_set("color", np.column_stack([colors, np.ones(len(colors))]).ravel())
        mesh.color_attributes.active_color = attribute
        obj = bpy.data.objects.new(self.name, mesh)
        collection.objects.link(obj)
        return obj


class Scenery:
    def __init__(self, config):
        self.config = config
        self.random = random.Random(config["seed"])
        self.land = Group("Land")
        # Leaves are lit from both sides in the app and shaded here by height, so less by the sun.
        self.trees = Group("Trees", shade=0.22, ambient=0.82)
        self.props = Group("Props")
        self.water = Group("Water", shade=0.0, ambient=1.0)
        self.path = self.lay_path()

    # The lake is to the west: this is the shore's x at a given y.
    def shore(self, y):
        return 14 + 5 * np.sin(np.asarray(y) / 45.0) + 2.5 * np.sin(np.asarray(y) / 17.0 + 1.3)

    def lay_path(self):
        """The loop: a rounded rectangle in the park, one long side running along the shore."""
        cfg = self.config["path"]
        count = cfg["points"]
        n = cfg["squareness"]
        points = []
        for index in range(count):
            # Clockwise seen from above, so the lake is on the rider's left along the shore.
            angle = -index / count * 2 * math.pi + math.pi
            cos, sin = math.cos(angle), math.sin(angle)
            x = cfg["centre"][0] + cfg["radius"][0] * math.copysign(abs(cos) ** (2 / n), cos)
            y = cfg["centre"][1] + cfg["radius"][1] * math.copysign(abs(sin) ** (2 / n), sin)
            # A little wander, so no stretch is dead straight.
            x += 4 * math.sin(angle * 5) + 2 * math.sin(angle * 9 + 1)
            points.append((x, y))
        return np.array(points)

    def path_frames(self):
        """Each path point with the unit vector along the path and the one to its left."""
        ahead = np.roll(self.path, -1, axis=0) - np.roll(self.path, 1, axis=0)
        ahead = ahead / np.linalg.norm(ahead, axis=1)[:, None]
        left = np.column_stack([-ahead[:, 1], ahead[:, 0]])
        return ahead, left

    def to_path(self, x, y):
        """How far each (x, y) is from the path's centre line."""
        points = np.column_stack([np.ravel(x), np.ravel(y)])
        distance = np.full(len(points), np.inf)
        for start in range(0, len(self.path), 16):
            chunk = self.path[start : start + 16]
            gap = np.linalg.norm(points[:, None, :] - chunk[None, :, :], axis=2).min(axis=1)
            distance = np.minimum(distance, gap)
        return distance.reshape(np.shape(x))

    def height(self, x, y):
        """The ground's height: flat by the path, rolling in the park, rising to a rim far off."""
        cfg = self.config["land"]
        from_shore = x - self.shore(y)
        roll = 1.6 * (np.sin(x / 58.0) * np.cos(y / 71.0) + 1) + 0.8 * np.sin(x / 23.0 + y / 31.0)
        centre = np.array(self.config["path"]["centre"])
        radius = np.array(self.config["path"]["radius"])
        out = np.sqrt(((x - centre[0]) / radius[0]) ** 2 + ((y - centre[1]) / radius[1]) ** 2)
        rim = cfg["rim"] * smoothstep(1.25, 2.1, out)
        land = cfg["level"] + roll + rim
        # The path runs on the level; the ground eases to it.
        land = land + (cfg["level"] - land) * smoothstep(20.0, 7.0, self.to_path(x, y))
        # A beach comes up out of the water.
        beach = cfg["level"] * smoothstep(-1.0, 9.0, from_shore)
        return np.where(from_shore < 9.0, np.minimum(beach, land), land) - 1.2 * (from_shore < -1.0)

    def build_land(self):
        cfg = self.config["land"]
        step = cfg["cell"]
        xs = np.arange(cfg["west"], cfg["east"] + step, step)
        ys = np.arange(cfg["south"], cfg["north"] + step, step)
        gx, gy = np.meshgrid(xs, ys)
        gz = self.height(gx, gy)
        from_shore = gx - self.shore(gy)
        rng = np.random.default_rng(self.config["seed"])
        patch = 0.5 + 0.5 * np.sin(gx / 37.0) * np.sin(gy / 29.0) + rng.uniform(-0.08, 0.08, gx.shape)
        grass = np.array(srgb(0.33, 0.55, 0.24))[None, None, :] * (1 - patch[..., None]) + np.array(
            srgb(0.47, 0.66, 0.30)
        )[None, None, :] * patch[..., None]
        sand = np.array(srgb(0.80, 0.74, 0.58))
        bed = np.array(srgb(0.30, 0.46, 0.50))
        on_sand = smoothstep(8.5, 3.0, from_shore)[..., None]
        color = grass * (1 - on_sand) + sand * on_sand
        under = smoothstep(0.5, -3.0, from_shore)[..., None]
        color = color * (1 - under) + bed * under
        rows, cols = gx.shape
        verts = list(zip(gx.ravel().tolist(), gy.ravel().tolist(), gz.ravel().tolist()))
        faces = [
            (r * cols + c, r * cols + c + 1, (r + 1) * cols + c + 1, (r + 1) * cols + c)
            for r in range(rows - 1)
            for c in range(cols - 1)
        ]
        self.land.add(verts, faces, [tuple(c) for c in color.reshape(-1, 3)])

    def build_path(self):
        """The path as a ribbon: worn edges and a paler middle, a hand above the ground."""
        cfg = self.config["path"]
        _, left = self.path_frames()
        half = cfg["width"] / 2
        level = self.config["land"]["level"] + 0.07
        edge, middle = srgb(0.52, 0.50, 0.46), srgb(0.66, 0.64, 0.60)
        offsets = [(-half, edge), (-half * 0.72, middle), (half * 0.72, middle), (half, edge)]
        verts, colors, faces = [], [], []
        count = len(self.path)
        for index in range(count):
            for offset, color in offsets:
                point = self.path[index] + left[index] * offset
                verts.append((float(point[0]), float(point[1]), level))
                colors.append(color)
        for index in range(count):
            a, b = index * 4, ((index + 1) % count) * 4
            for strip in range(3):
                # Wound to face up: the offsets run from the rider's right to their left.
                faces.append((a + strip + 1, a + strip, b + strip, b + strip + 1))
        self.land.add(verts, faces, colors)

    def build_water(self):
        cfg = self.config["water"]
        east = float(np.max(self.shore(np.linspace(-400, 400, 80)))) + 4
        color = srgb(*cfg["color"])
        verts = [
            (cfg["west"], cfg["south"], 0.0),
            (east, cfg["south"], 0.0),
            (east, cfg["north"], 0.0),
            (cfg["west"], cfg["north"], 0.0),
        ]
        self.water.add(verts, [(0, 1, 2, 3)], [color] * 4)

    def ring(self, centre, radius, z, sides, turn=0.0, squash=1.0):
        return [
            (
                centre[0] + radius * math.cos(turn + i / sides * 2 * math.pi),
                centre[1] + radius * squash * math.sin(turn + i / sides * 2 * math.pi),
                z,
            )
            for i in range(sides)
        ]

    def tube(self, group, rings, colors, cap=None):
        """Rings of the same number of points, joined ring to ring; `cap` closes the top."""
        sides = len(rings[0])
        verts = [point for ring in rings for point in ring]
        vertex_colors = [color for color in colors for _ in range(sides)]
        faces = []
        for level in range(len(rings) - 1):
            for i in range(sides):
                a, b = level * sides + i, level * sides + (i + 1) % sides
                faces.append((a, b, b + sides, a + sides))
        if cap is not None:
            verts.append(cap[0])
            vertex_colors.append(cap[1])
            top = (len(rings) - 1) * sides
            faces.extend((top + i, top + (i + 1) % sides, len(verts) - 1) for i in range(sides))
        group.add(verts, faces, vertex_colors)

    def willow(self, x, y, ground, scale):
        """A weeping willow: a trunk, a dome of leaves and a skirt of them hanging nearly to the grass."""
        rnd = self.random
        bark, bark_dark = srgb(0.36, 0.28, 0.20), srgb(0.24, 0.19, 0.14)
        trunk_top = ground + 4.6 * scale
        self.tube(
            self.trees,
            [self.ring((x, y), 0.55 * scale, ground, 6), self.ring((x, y), 0.3 * scale, trunk_top, 6)],
            [bark_dark, bark],
        )
        sides = 10
        turn = rnd.uniform(0, math.pi)
        top = srgb(0.62, 0.74, 0.30)
        mid = srgb(0.48, 0.64, 0.25)
        low = srgb(0.30, 0.47, 0.19)
        reach = 5.2 * scale
        crown = ground + 8.6 * scale
        rings = [
            self.ring((x, y), reach * 0.45, crown - 0.5 * scale, sides, turn),
            self.ring((x, y), reach * 0.85, crown - 2.0 * scale, sides, turn),
            self.ring((x, y), reach, crown - 3.6 * scale, sides, turn),
        ]
        self.tube(self.trees, [rings[2], rings[1], rings[0]], [mid, top, top], cap=((x, y, crown), top))
        # The skirt: from the dome's rim straight down, each strand to its own length.
        hem = [
            (
                point[0] + (point[0] - x) * 0.04,
                point[1] + (point[1] - y) * 0.04,
                ground + rnd.uniform(1.1, 2.6) * scale,
            )
            for point in rings[2]
        ]
        self.tube(self.trees, [hem, rings[2]], [low, mid])

    def round_tree(self, x, y, ground, scale):
        rnd = self.random
        bark = srgb(0.32, 0.25, 0.18)
        self.tube(
            self.trees,
            [self.ring((x, y), 0.4 * scale, ground, 5), self.ring((x, y), 0.25 * scale, ground + 3.2 * scale, 5)],
            [srgb(0.22, 0.17, 0.12), bark],
        )
        tint = rnd.uniform(-0.05, 0.06)
        dark = srgb(0.20 + tint, 0.40 + tint, 0.17)
        light = srgb(0.36 + tint, 0.58 + tint, 0.24)
        sides, radius, centre = 8, rnd.uniform(2.6, 3.6) * scale, ground + 5.4 * scale
        turn = rnd.uniform(0, math.pi)
        rings, colors = [], []
        for level, share in enumerate((-0.75, -0.25, 0.3, 0.75)):
            rings.append(self.ring((x, y), radius * math.sqrt(1 - share * share), centre + radius * share, sides, turn))
            colors.append(dark if level < 2 else light)
        self.tube(self.trees, rings, colors, cap=((x, y, centre + radius), light))

    def rock(self, x, y, ground, size):
        rnd = self.random
        tint = rnd.uniform(-0.05, 0.05)
        grey, dark = srgb(0.60 + tint, 0.59 + tint, 0.56 + tint), srgb(0.38, 0.38, 0.37)
        squash = rnd.uniform(0.6, 1.0)
        turn = rnd.uniform(0, math.pi)
        rings = [
            self.ring((x, y), size * 1.05, ground - 0.2, 6, turn, squash),
            self.ring((x, y), size * 0.9, ground + size * 0.45, 6, turn + 0.3, squash),
            self.ring((x, y), size * 0.45, ground + size * 0.8, 6, turn + 0.5, squash),
        ]
        self.tube(self.props, rings, [dark, grey, grey], cap=((x, y, ground + size * 0.9), grey))

    def ground_at(self, x, y):
        return float(self.height(np.array([x]), np.array([y]))[0])

    def build_scenery(self):
        rnd = self.random
        ahead, left = self.path_frames()
        count = len(self.path)
        taken = []

        def free(x, y, room):
            if any((x - px) ** 2 + (y - py) ** 2 < (room + pr) ** 2 for px, py, pr in taken):
                return False
            taken.append((x, y, room))
            return True

        # Willows line the path, mostly on the lake's side where there is room for them.
        for index in range(0, count, 5):
            for side in (1, -1):
                # Fewer on the lake's side, so the water shows between them.
                if rnd.random() < (0.25 if side == -1 else 0.55):
                    continue
                out = rnd.uniform(8.5, 12.0)
                x, y = self.path[index] + left[index] * side * out + ahead[index] * rnd.uniform(-3, 3)
                if x - float(self.shore(y)) < 3.0 or not free(x, y, 3.2):
                    continue
                self.willow(float(x), float(y), self.ground_at(x, y), rnd.uniform(0.8, 1.15))

        # Rocks along the water's edge.
        for y in np.arange(self.config["land"]["south"] + 20, self.config["land"]["north"] - 20, 9.0):
            if rnd.random() < 0.35:
                continue
            x = float(self.shore(y)) + rnd.uniform(-1.5, 2.5)
            self.rock(x, float(y) + rnd.uniform(-3, 3), self.ground_at(x, y), rnd.uniform(0.7, 1.9))

        # Benches and lamps beside the path, on the side away from the lake.
        wood, iron, glow = srgb(0.46, 0.33, 0.22), srgb(0.14, 0.16, 0.17), srgb(1.0, 0.93, 0.70)
        for number, index in enumerate(range(3, count, 10)):
            base = self.path[index] - left[index] * 3.4
            yaw = math.atan2(ahead[index][1], ahead[index][0])
            ground = self.ground_at(*base)
            if number % 2 == 0:
                self.props.box((base[0], base[1], ground), (0.16, 0.16, 4.2), iron, yaw)
                self.props.box((base[0], base[1], ground + 4.2), (0.5, 0.5, 0.45), glow, yaw)
            else:
                self.props.box((base[0], base[1], ground + 0.4), (1.8, 0.5, 0.1), wood, yaw)
                back = base - left[index] * 0.25
                self.props.box((back[0], back[1], ground + 0.5), (1.8, 0.08, 0.5), wood, yaw)
                for along in (-0.75, 0.75):
                    leg = base + ahead[index] * along
                    self.props.box((leg[0], leg[1], ground), (0.08, 0.45, 0.4), iron, yaw)

        # The park's sign, by the start.
        sign = self.path[2] + left[2] * 4.2
        yaw = math.atan2(ahead[2][1], ahead[2][0])
        ground = self.ground_at(*sign)
        for along in (-1.3, 1.3):
            post = sign + ahead[2] * along
            self.props.box((post[0], post[1], ground), (0.14, 0.14, 2.3), srgb(0.30, 0.22, 0.15), yaw)
        self.props.box((sign[0], sign[1], ground + 1.3), (2.9, 0.1, 0.9), srgb(0.12, 0.33, 0.24), yaw)
        self.props.box((sign[0], sign[1], ground + 1.95), (2.9, 0.12, 0.12), srgb(0.86, 0.84, 0.74), yaw)

        # Trees across the park and beyond it, clear of the path.
        land = self.config["land"]
        placed = 0
        while placed < self.config["trees"]:
            x = rnd.uniform(land["west"] + 30, land["east"] - 10)
            y = rnd.uniform(land["south"] + 10, land["north"] - 10)
            if x - float(self.shore(y)) < 14 or float(self.to_path(np.array([x]), np.array([y]))[0]) < 13:
                continue
            if not free(x, y, 3.5):
                continue
            self.round_tree(x, y, self.ground_at(x, y), rnd.uniform(0.85, 1.5))
            placed += 1

        # Across the water: a city's skyline in the haze, and sails on the lake.
        haze = self.config["skyline"]
        for _ in range(haze["towers"]):
            x = rnd.uniform(haze["west"], haze["east"])
            y = rnd.uniform(haze["south"], haze["north"])
            tall = rnd.uniform(25, 120) * (1.6 if rnd.random() < 0.12 else 1.0)
            tint = rnd.uniform(-0.04, 0.04)
            self.props.box(
                (x, y, 0.0),
                (rnd.uniform(18, 38), rnd.uniform(18, 38), tall),
                srgb(0.60 + tint, 0.70 + tint, 0.80 + tint),
            )
        self.props.box((haze["mast"][0], haze["mast"][1], 0.0), (9, 9, 230), srgb(0.66, 0.74, 0.82))
        for boat in self.config["boats"]:
            x, y = boat
            self.props.box((x, y, 0.0), (7.5, 2.2, 0.9), srgb(0.93, 0.93, 0.90), 0.4)
            sail = srgb(0.97, 0.97, 0.95)
            self.props.add(
                [(x - 0.4, y - 0.2, 1.0), (x + 3.2, y + 1.3, 1.0), (x - 0.4, y - 0.2, 11.0)],
                [(0, 1, 2), (0, 2, 1)],
                [sail] * 3,
            )

    def build(self):
        self.build_land()
        self.build_path()
        self.build_water()
        self.build_scenery()
        collection = bpy.context.scene.collection
        return [group.build(collection) for group in (self.land, self.trees, self.props, self.water)]

    def app_point(self, x, y, z):
        """Blender is Z up and the app Y up: the same turn the glTF export makes."""
        return [round(float(x), 2), round(float(z), 2), round(float(-y), 2)]

    def write_path(self, out):
        level = self.config["land"]["level"] + 0.07
        points = [self.app_point(x, y, level) for x, y in self.path]
        # The sky's colour and the haze are the scenery's too: the app sets them, the file says them.
        data = {"points": points, "sky": self.config["sky"]}
        (out / "path.json").write_text(json.dumps(data), encoding="utf-8")

    def write_map(self, out):
        ys = np.linspace(self.config["land"]["south"], self.config["land"]["north"], 90)
        shore = [[round(float(x), 1), round(float(-y), 1)] for x, y in zip(self.shore(ys), ys)]
        loop = [[round(float(x), 1), round(float(-y), 1)] for x, y in self.path]
        land = self.config["land"]
        data = {
            "loop": loop,
            "shore": shore,
            "bounds": {
                "minX": land["west"],
                "maxX": land["east"],
                "minZ": -land["north"],
                "maxZ": -land["south"],
            },
        }
        (out / "map.json").write_text(json.dumps(data), encoding="utf-8")


def main(argv):
    config_path = Path(argv[0])
    config = json.loads(config_path.read_text(encoding="utf-8"))
    out = REPO / "frontend" / "projects" / "quest" / "public" / "scenery" / config["id"]
    blend = None
    if "--blend" in argv:
        blend = Path(argv[argv.index("--blend") + 1])
    out.mkdir(parents=True, exist_ok=True)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    scenery = Scenery(config)
    objects = scenery.build()
    for obj in objects:
        obj.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=str(out / (config["id"] + ".glb")),
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_normals=False,
        export_texcoords=False,
        export_materials="NONE",
        export_vertex_color="ACTIVE",
        export_all_vertex_colors=False,
        export_active_vertex_color_when_no_material=True,
        export_animations=False,
        export_extras=False,
    )
    scenery.write_path(out)
    scenery.write_map(out)
    if blend:
        blend.parent.mkdir(parents=True, exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=str(blend.resolve()))

    facts = {
        "id": config["id"],
        "triangles": sum(
            sum(len(polygon.vertices) - 2 for polygon in obj.data.polygons) for obj in objects
        ),
        "meshes": [obj.name for obj in objects],
        "pathPoints": len(scenery.path),
        "glbBytes": (out / (config["id"] + ".glb")).stat().st_size,
    }
    print("SCENERY " + json.dumps(facts))
    return facts


if __name__ == "__main__":
    main(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else sys.argv[1:])
