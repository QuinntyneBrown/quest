"""Builds a Quest scenery in Blender and writes what the app draws.

    blender --background --factory-startup --python tools/blender/build_scenery.py -- tools/blender/sceneries/lakeside.json

It writes, under frontend/projects/quest/public/scenery/<id>/:

    <id>.glb    the scenery: glTF binary, +Y up, coloured by vertex with its lighting baked into
                the colours; no textures, no normals and no materials, so the app draws it unlit
    path.json   the looping path the rider follows, as points in the app's coordinates, and the
                sky's colour and haze
    map.json    the loop (and a shoreline, where there is one) from above, for the ride map

`--blend <file>` also saves the Blender scene, to look the scenery over. Everything is made by this
script from the scenery file's seed: a change made by hand in Blender is lost on the next build.

A scenery file names its `theme`, which is the class below that lays its land and what stands on
it: `lakeside`, `alpine`, `coast`, `canyon`, `forest` or `city`. What they share (the looping path, the grid of land eased to
the path, the groups, the baked light, the files written) is `Scenery`.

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


def srgb(r, g, b):
    """A colour as it is meant to look, in the linear values glTF vertex colours hold."""
    return tuple(
        ((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92
        for c in (min(max(r, 0.0), 1.0), min(max(g, 0.0), 1.0), min(max(b, 0.0), 1.0))
    )


def smoothstep(edge0, edge1, x):
    t = np.clip((x - edge0) / (edge1 - edge0), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def blend(a, b, share):
    """Colours `a` and `b` mixed by `share` of `b`, for a grid of points."""
    return np.asarray(a)[None, None, :] * (1 - share[..., None]) + np.asarray(b)[None, None, :] * share[
        ..., None
    ]


class Group:
    """Faces of one kind, gathered from every part and joined into one mesh."""

    def __init__(self, name, light, shade=None, ambient=None):
        self.name = name
        self.sun = np.array(light["sun"], dtype=np.float64)
        self.sun = self.sun / np.linalg.norm(self.sun)
        self.tint = np.array(light["tint"], dtype=np.float64)
        self.shade = light["shade"] if shade is None else shade
        self.ambient = light["ambient"] if ambient is None else ambient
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
        if not self.verts:
            return None
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.verts, [], self.faces)
        mesh.update()
        colors = np.array(self.colors, dtype=np.float64)
        # Bake the sun: each vertex is lit by how far it faces it, over an even sky light, and
        # takes the colour of the hour.
        normals = np.array([vertex.normal[:] for vertex in mesh.vertices])
        light = self.ambient + self.shade * np.clip(normals @ self.sun, 0.0, 1.0)
        colors = np.clip(colors * light[:, None] * self.tint[None, :], 0.0, 1.0)
        attribute = mesh.color_attributes.new(name="Color", type="FLOAT_COLOR", domain="POINT")
        attribute.data.foreach_set("color", np.column_stack([colors, np.ones(len(colors))]).ravel())
        mesh.color_attributes.active_color = attribute
        obj = bpy.data.objects.new(self.name, mesh)
        collection.objects.link(obj)
        return obj


class Scenery:
    """What every scenery shares. A theme lays the land and what stands on it."""

    def __init__(self, config):
        self.config = config
        self.random = random.Random(config["seed"])
        light = config["light"]
        self.road = Group("Road", light)
        self.land = Group("Land", light)
        # Leaves are lit from both sides in the app and shaded here by height, so less by the sun.
        self.trees = Group("Trees", light, shade=light["shade"] * 0.65, ambient=light["ambient"] + 0.08)
        self.props = Group("Props", light)
        self.water = Group("Water", {**light, "tint": [1, 1, 1]}, shade=0.0, ambient=1.0)
        # What gives light of its own (a lamp, a lit window) keeps its colour whatever the hour.
        self.glow = Group("Glow", {**light, "tint": [1, 1, 1]}, shade=0.0, ambient=1.0)
        self.path = self.lay_path()
        self.path_z = self.lay_heights()
        self.taken = []

    # ---- the path -------------------------------------------------------------------------

    def lay_path(self):
        """The loop: a rounded rectangle, ridden anticlockwise seen from above.

        Water, where a scenery has it, lies to the west, and the ride starts on the west side
        heading south: the water is on the rider's right, clear of the cockpit's panels, which
        stand on the left of the screen.
        """
        cfg = self.config["path"]
        count = cfg["points"]
        n = cfg["squareness"]
        wander = cfg.get("wander", [4, 2])
        points = []
        for index in range(count):
            angle = index / count * 2 * math.pi + math.pi
            cos, sin = math.cos(angle), math.sin(angle)
            x = cfg["centre"][0] + cfg["radius"][0] * math.copysign(abs(cos) ** (2 / n), cos)
            y = cfg["centre"][1] + cfg["radius"][1] * math.copysign(abs(sin) ** (2 / n), sin)
            # A little wander, so no stretch is dead straight.
            x += wander[0] * math.sin(angle * 5) + wander[1] * math.sin(angle * 9 + 1)
            points.append((x, y))
        return np.array(points)

    def lay_heights(self):
        """The path's height at each point: the land's own, smoothed so the path has no steps."""
        raw = np.asarray(self.base_height(self.path[:, 0], self.path[:, 1]), dtype=np.float64)
        reach = self.config["path"].get("smooth", 0)
        if reach == 0:
            return raw + np.zeros(len(self.path))
        smooth = np.zeros(len(self.path))
        for shift in range(-reach, reach + 1):
            smooth += np.roll(raw, shift)
        return smooth / (2 * reach + 1)

    def path_frames(self):
        """Each path point with the unit vector along the path and the one to its left."""
        ahead = np.roll(self.path, -1, axis=0) - np.roll(self.path, 1, axis=0)
        ahead = ahead / np.linalg.norm(ahead, axis=1)[:, None]
        left = np.column_stack([-ahead[:, 1], ahead[:, 0]])
        return ahead, left

    def near_path(self, x, y):
        """How far each (x, y) is from the path's centre line, and the path's height there."""
        points = np.column_stack([np.ravel(x), np.ravel(y)]).astype(np.float64)
        distance = np.full(len(points), np.inf)
        nearest = np.zeros(len(points), dtype=np.int64)
        for start in range(0, len(self.path), 16):
            chunk = self.path[start : start + 16]
            gaps = np.linalg.norm(points[:, None, :] - chunk[None, :, :], axis=2)
            best = gaps.argmin(axis=1)
            gap = gaps[np.arange(len(points)), best]
            closer = gap < distance
            distance = np.where(closer, gap, distance)
            nearest = np.where(closer, start + best, nearest)
        return distance.reshape(np.shape(x)), self.path_z[nearest].reshape(np.shape(x))

    def to_path(self, x, y):
        return self.near_path(x, y)[0]

    # ---- the land -------------------------------------------------------------------------

    def base_height(self, x, y):
        """The land's height before it is eased to the path. Each theme says."""
        raise NotImplementedError

    def finish_height(self, x, y, height):
        """A theme's last word on the height, after the land has been eased to the path."""
        return height

    def height(self, x, y):
        x = np.asarray(x, dtype=np.float64)
        y = np.asarray(y, dtype=np.float64)
        land = self.base_height(x, y)
        distance, level = self.near_path(x, y)
        # The path runs on its own height; the ground eases to it.
        land = land + (level - land) * smoothstep(20.0, 7.0, distance)
        return self.finish_height(x, y, land)

    def land_colors(self, gx, gy, gz, slope, rng):
        raise NotImplementedError

    def build_land(self):
        cfg = self.config["land"]
        step = cfg["cell"]
        xs = np.arange(cfg["west"], cfg["east"] + step, step)
        ys = np.arange(cfg["south"], cfg["north"] + step, step)
        gx, gy = np.meshgrid(xs, ys)
        gz = self.height(gx, gy)
        dzdy, dzdx = np.gradient(gz, step)
        slope = np.hypot(dzdx, dzdy)
        color = self.land_colors(gx, gy, gz, slope, np.random.default_rng(self.config["seed"]))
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
        edge = srgb(*cfg.get("edge", [0.52, 0.50, 0.46]))
        middle = srgb(*cfg.get("middle", [0.66, 0.64, 0.60]))
        offsets = [(-half, edge), (-half * 0.72, middle), (half * 0.72, middle), (half, edge)]
        verts, colors, faces = [], [], []
        count = len(self.path)
        for index in range(count):
            for offset, color in offsets:
                point = self.path[index] + left[index] * offset
                verts.append((float(point[0]), float(point[1]), float(self.path_z[index]) + 0.07))
                colors.append(color)
        for index in range(count):
            a, b = index * 4, ((index + 1) % count) * 4
            for strip in range(3):
                # Wound to face up: the offsets run from the rider's right to their left.
                faces.append((a + strip + 1, a + strip, b + strip, b + strip + 1))
        self.road.add(verts, faces, colors)

    def verge(self):
        """Short fans catch the light where the grass meets the path."""
        theme = self.config["theme"]
        if theme in ("city", "canyon"):
            return
        rng = random.Random(self.config["seed"] + 36)
        base, tip = srgb(.16, .22, .08), srgb(.66, .73, .29)
        if theme == "coast":
            tip = srgb(.92, .76, .46)
        _, left = self.path_frames()
        for index, point in enumerate(self.path):
            after = (index + 1) % len(self.path)
            for side in (-1, 1):
                for _ in range(9):
                    t = rng.random()
                    offset = self.config["path"]["width"] / 2 + rng.uniform(.04, 1.8)
                    x, y = point * (1-t) + self.path[after] * t + left[index] * offset * side
                    z = self.path_z[index] * (1-t) + self.path_z[after] * t - .04
                    for blade in (-1, 0, 1):
                        h = rng.uniform(.15, .39)
                        self.trees.add([(x-.047, y-.028, z), (x+.047, y+.028, z),
                                        (x+blade*h*.66, y+rng.uniform(-.14,.14), z+h)],
                                       [(0, 1, 2)], [base, base, tip])

    def build_water(self):
        cfg = self.config.get("water")
        if not cfg:
            return
        color = srgb(*cfg["color"])
        verts = [
            (cfg["west"], cfg["south"], 0.0),
            (cfg["east"], cfg["south"], 0.0),
            (cfg["east"], cfg["north"], 0.0),
            (cfg["west"], cfg["north"], 0.0),
        ]
        self.water.add(verts, [(0, 1, 2, 3)], [color] * 4)

    # ---- parts ----------------------------------------------------------------------------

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
        self.tube(
            self.trees,
            [self.ring((x, y), 0.55 * scale, ground, 6), self.ring((x, y), 0.3 * scale, ground + 4.6 * scale, 6)],
            [bark_dark, bark],
        )
        sides = 10
        turn = rnd.uniform(0, math.pi)
        top, mid, low = srgb(0.62, 0.74, 0.30), srgb(0.48, 0.64, 0.25), srgb(0.30, 0.47, 0.19)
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
        # Break the outline with layered sprays and trailing leaflets.
        rng = random.Random(int(x * 173 + y * 83))
        for branch in range(12):
            angle = turn + branch * math.pi / 6
            dx, dy = math.cos(angle), math.sin(angle)
            bx, by = x + reach*.68*dx, y + reach*.68*dy
            z = ground + rng.uniform(4.5, 6.2)*scale
            self.tube(self.trees, [self.ring((x, y), .22*scale, ground + 2*scale, 5),
                                   self.ring((bx, by), .09*scale, z, 5)], [bark_dark, bark])
            self.bush(bx, by, z-scale, 2.4*scale, low, top)
        for i in range(180):
            angle = i * 2.4
            dx, dy = math.cos(angle), math.sin(angle)
            length = reach * rng.uniform(.67, 1.13)
            bx, by = x + dx*length, y + dy*length
            z = ground + scale*rng.uniform(4.8, 6.3)
            drop = rng.uniform(1.1, 4.2)*scale
            w = rng.uniform(.12, .48)*scale
            self.trees.add([(bx-dx-dy*w, by-dy+dx*w, z), (bx-dx+dy*w, by-dy-dx*w, z),
                            (bx+dy*w, by-dx*w, z-drop*.4), (bx-dy*w, by+dx*w, z-drop*.4),
                            (bx, by, z-drop)], [(0,1,2,3),(3,2,4)], [top, mid, mid, low, low])

    def round_tree(self, x, y, ground, scale):
        rnd = self.random
        self.tube(
            self.trees,
            [self.ring((x, y), 0.4 * scale, ground, 5), self.ring((x, y), 0.25 * scale, ground + 3.2 * scale, 5)],
            [srgb(0.22, 0.17, 0.12), srgb(0.32, 0.25, 0.18)],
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

    def conifer(self, x, y, ground, scale):
        """A fir: a short trunk and three skirts of needles, each narrower than the one below."""
        rnd = self.random
        self.tube(
            self.trees,
            [self.ring((x, y), 0.35 * scale, ground - 0.3, 5), self.ring((x, y), 0.25 * scale, ground + 2.0 * scale, 5)],
            [srgb(0.20, 0.15, 0.11), srgb(0.28, 0.21, 0.15)],
        )
        tint = rnd.uniform(-0.04, 0.04)
        dark, light = srgb(0.10 + tint, 0.27 + tint, 0.17), srgb(0.20 + tint, 0.42 + tint, 0.24)
        turn = rnd.uniform(0, math.pi)
        for tier, (base, width, top) in enumerate(((1.4, 2.6, 5.2), (3.8, 2.0, 7.4), (6.0, 1.4, 9.6))):
            self.tube(
                self.trees,
                [self.ring((x, y), width * scale, ground + base * scale, 7, turn + tier * 0.4)],
                [dark],
                cap=((x, y, ground + top * scale), light),
            )

    def bush(self, x, y, ground, size, low, top):
        """A low, round bush, darker underneath and its own colour on top."""
        turn = self.random.uniform(0, math.pi)
        rings = [
            self.ring((x, y), size * 0.9, ground - 0.1, 7, turn),
            self.ring((x, y), size * 1.1, ground + size * 0.4, 7, turn + 0.2),
            self.ring((x, y), size * 0.7, ground + size * 0.85, 7, turn + 0.4),
        ]
        self.tube(self.trees, rings, [low, low, top], cap=((x, y, ground + size), top))

    def rock(self, x, y, ground, size, color=(0.60, 0.59, 0.56)):
        rnd = self.random
        tint = rnd.uniform(-0.05, 0.05)
        grey = srgb(color[0] + tint, color[1] + tint, color[2] + tint)
        dark = srgb(color[0] * 0.62, color[1] * 0.62, color[2] * 0.64)
        squash = rnd.uniform(0.6, 1.0)
        turn = rnd.uniform(0, math.pi)
        rings = [
            self.ring((x, y), size * 1.05, ground - 0.3, 6, turn, squash),
            self.ring((x, y), size * 0.9, ground + size * 0.45, 6, turn + 0.3, squash),
            self.ring((x, y), size * 0.45, ground + size * 0.8, 6, turn + 0.5, squash),
        ]
        self.tube(self.props, rings, [dark, grey, grey], cap=((x, y, ground + size * 0.9), grey))

    def ground_at(self, x, y):
        return float(self.height(np.array([x]), np.array([y]))[0])

    def free(self, x, y, room):
        """Whether a place is clear of what has been put down already, and takes it if so."""
        if any((x - px) ** 2 + (y - py) ** 2 < (room + pr) ** 2 for px, py, pr in self.taken):
            return False
        self.taken.append((x, y, room))
        return True

    def scatter(self, count, room, away, place, allowed=None):
        """Puts `count` things about the land, `away` clear of the path, where `allowed` says."""
        land = self.config["land"]
        rnd = self.random
        placed = tries = 0
        while placed < count and tries < count * 60:
            tries += 1
            x = rnd.uniform(land["west"] + 10, land["east"] - 10)
            y = rnd.uniform(land["south"] + 10, land["north"] - 10)
            if float(self.to_path(np.array([x]), np.array([y]))[0]) < away:
                continue
            ground = self.ground_at(x, y)
            if allowed and not allowed(x, y, ground):
                continue
            if not self.free(x, y, room):
                continue
            place(x, y, ground)
            placed += 1

    def build_scenery(self):
        raise NotImplementedError

    # ---- the files ------------------------------------------------------------------------

    def build(self):
        self.build_land()
        self.build_path()
        self.build_water()
        self.build_scenery()
        self.verge()
        collection = bpy.context.scene.collection
        groups = (self.land, self.road, self.trees, self.props, self.glow, self.water)
        built = [group.build(collection) for group in groups]
        return [obj for obj in built if obj is not None]

    def app_point(self, x, y, z):
        """Blender is Z up and the app Y up: the same turn the glTF export makes."""
        return [round(float(x), 2), round(float(z), 2), round(float(-y), 2)]

    def write_path(self, out):
        points = [self.app_point(x, y, z + 0.07) for (x, y), z in zip(self.path, self.path_z)]
        # The sky's colour and the haze are the scenery's too: the app sets them, the file says them.
        data = {"points": points, "sky": self.config["sky"]}
        (out / "path.json").write_text(json.dumps(data), encoding="utf-8")

    def shoreline(self):
        """The water's edge from above, for the map; none where the scenery has no water."""
        return []

    def write_map(self, out):
        loop = [[round(float(x), 1), round(float(-y), 1)] for x, y in self.path]
        land = self.config["land"]
        data = {
            "loop": loop,
            "shore": self.shoreline(),
            "bounds": {
                "minX": land["west"],
                "maxX": land["east"],
                "minZ": -land["north"],
                "maxZ": -land["south"],
            },
        }
        (out / "map.json").write_text(json.dumps(data), encoding="utf-8")


class Shore:
    """For a scenery with water to the west: where the water's edge is."""

    # Which way the water is from the path, as a multiple of `left`: -1 is the rider's right.
    WATER = -1

    def shore(self, y):
        cfg = self.config["shore"]
        y = np.asarray(y, dtype=np.float64)
        return cfg["x"] + cfg["sway"][0] * np.sin(y / 45.0) + cfg["sway"][1] * np.sin(y / 17.0 + 1.3)

    def shoreline(self):
        ys = np.linspace(self.config["land"]["south"], self.config["land"]["north"], 90)
        return [[round(float(x), 1), round(float(-y), 1)] for x, y in zip(self.shore(ys), ys)]


class Lakeside(Shore, Scenery):
    """A park beside a lake: willows along the path, a skyline across the water."""

    def base_height(self, x, y):
        cfg = self.config["land"]
        roll = 1.6 * (np.sin(x / 58.0) * np.cos(y / 71.0) + 1) + 0.8 * np.sin(x / 23.0 + y / 31.0)
        centre = np.array(self.config["path"]["centre"])
        radius = np.array(self.config["path"]["radius"])
        out = np.sqrt(((x - centre[0]) / radius[0]) ** 2 + ((y - centre[1]) / radius[1]) ** 2)
        return cfg["level"] + roll + cfg["rim"] * smoothstep(1.25, 2.1, out)

    def lay_heights(self):
        return np.full(len(self.path), float(self.config["land"]["level"]))

    def finish_height(self, x, y, height):
        level = self.config["land"]["level"]
        from_shore = x - self.shore(y)
        # A beach comes up out of the water.
        beach = level * smoothstep(-1.0, 9.0, from_shore)
        return np.where(from_shore < 9.0, np.minimum(beach, height), height) - 1.2 * (from_shore < -1.0)

    def land_colors(self, gx, gy, gz, slope, rng):
        from_shore = gx - self.shore(gy)
        patch = 0.5 + 0.5 * np.sin(gx / 37.0) * np.sin(gy / 29.0) + rng.uniform(-0.08, 0.08, gx.shape)
        color = blend(srgb(0.33, 0.55, 0.24), srgb(0.47, 0.66, 0.30), np.clip(patch, 0, 1))
        on_sand = smoothstep(8.5, 3.0, from_shore)[..., None]
        color = color * (1 - on_sand) + np.array(srgb(0.80, 0.74, 0.58)) * on_sand
        under = smoothstep(0.5, -3.0, from_shore)[..., None]
        return color * (1 - under) + np.array(srgb(0.30, 0.46, 0.50)) * under

    def build_scenery(self):
        rnd = self.random
        ahead, left = self.path_frames()
        count = len(self.path)

        # Willows line the path, fewer on the lake's side, so the water shows between them.
        for index in range(0, count, 5):
            for side in (1, -1):
                if rnd.random() < (0.55 if side == self.WATER else 0.25):
                    continue
                out = rnd.uniform(7.6, 10.0)
                x, y = self.path[index] + left[index] * side * out + ahead[index] * rnd.uniform(-3, 3)
                if x - float(self.shore(y)) < 3.0 or not self.free(x, y, 3.2):
                    continue
                self.willow(float(x), float(y), self.ground_at(x, y), rnd.uniform(0.8, 1.15))

        for index in (0, 1, count - 1):
            x, y = self.path[index] + left[index] * (8.4 if index != 1 else -8.4)
            self.willow(float(x), float(y), self.ground_at(x, y), 1.04)

        # Rocks along the water's edge.
        for y in np.arange(self.config["land"]["south"] + 20, self.config["land"]["north"] - 20, 9.0):
            if rnd.random() < 0.35:
                continue
            x = float(self.shore(y)) + rnd.uniform(-1.5, 2.5)
            self.rock(x, float(y) + rnd.uniform(-3, 3), self.ground_at(x, y), rnd.uniform(0.7, 1.9))

        # Benches and lamps beside the path, on the side away from the lake.
        wood, iron, glow = srgb(0.46, 0.33, 0.22), srgb(0.14, 0.16, 0.17), srgb(1.0, 0.93, 0.70)
        for number, index in enumerate(range(3, count, 10)):
            base = self.path[index] - left[index] * self.WATER * 3.4
            yaw = math.atan2(ahead[index][1], ahead[index][0])
            ground = self.ground_at(*base)
            if number % 2 == 0:
                self.props.box((base[0], base[1], ground), (0.16, 0.16, 4.2), iron, yaw)
                self.props.box((base[0], base[1], ground + 4.2), (0.5, 0.5, 0.45), glow, yaw)
            else:
                self.props.box((base[0], base[1], ground + 0.4), (1.8, 0.5, 0.1), wood, yaw)
                back = base - left[index] * self.WATER * 0.25
                self.props.box((back[0], back[1], ground + 0.5), (1.8, 0.08, 0.5), wood, yaw)
                for along in (-0.75, 0.75):
                    leg = base + ahead[index] * along
                    self.props.box((leg[0], leg[1], ground), (0.08, 0.45, 0.4), iron, yaw)

        # The park's sign, by the start.
        sign = self.path[2] - left[2] * self.WATER * 4.2
        yaw = math.atan2(ahead[2][1], ahead[2][0])
        ground = self.ground_at(*sign)
        for along in (-1.3, 1.3):
            post = sign + ahead[2] * along
            self.props.box((post[0], post[1], ground), (0.14, 0.14, 2.3), srgb(0.30, 0.22, 0.15), yaw)
        self.props.box((sign[0], sign[1], ground + 1.3), (2.9, 0.1, 0.9), srgb(0.12, 0.33, 0.24), yaw)
        self.props.box((sign[0], sign[1], ground + 1.95), (2.9, 0.12, 0.12), srgb(0.86, 0.84, 0.74), yaw)

        # Trees across the park and beyond it, clear of the path and the beach.
        self.scatter(
            self.config["trees"],
            3.5,
            13,
            lambda x, y, ground: self.round_tree(x, y, ground, rnd.uniform(0.85, 1.5)),
            lambda x, y, ground: x - float(self.shore(y)) > 14,
        )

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
        for x, y in self.config["boats"]:
            self.props.box((x, y, 0.0), (7.5, 2.2, 0.9), srgb(0.93, 0.93, 0.90), 0.4)
            sail = srgb(0.97, 0.97, 0.95)
            self.props.add(
                [(x - 0.4, y - 0.2, 1.0), (x + 3.2, y + 1.3, 1.0), (x - 0.4, y - 0.2, 11.0)],
                [(0, 1, 2), (0, 2, 1)],
                [sail] * 3,
            )


class Alpine(Scenery):
    """A high meadow ringed by granite: firs, boulders and snow on the peaks."""

    def out(self, x, y):
        centre = np.array(self.config["path"]["centre"])
        radius = np.array(self.config["path"]["radius"])
        return np.sqrt(((x - centre[0]) / radius[0]) ** 2 + ((y - centre[1]) / radius[1]) ** 2)

    def base_height(self, x, y):
        cfg = self.config["land"]
        meadow = cfg["level"] + 7 * np.sin(x / 120.0) * np.cos(y / 140.0) + 1.5 * np.sin(x / 50.0 + y / 60.0)
        ridge = 0.55 + 0.45 * np.abs(np.sin(x / 85.0) + np.cos(y / 105.0)) / 2
        crags = 14 * np.sin(x / 31.0) * np.sin(y / 27.0)
        peaks = smoothstep(1.35, 2.9, self.out(x, y))
        return meadow + peaks * (cfg["rim"] * ridge + crags)

    def land_colors(self, gx, gy, gz, slope, rng):
        level = self.config["land"]["level"]
        patch = np.clip(0.5 + 0.5 * np.sin(gx / 41.0) * np.sin(gy / 33.0) + rng.uniform(-0.1, 0.1, gx.shape), 0, 1)
        color = blend(srgb(0.36, 0.60, 0.27), srgb(0.52, 0.72, 0.33), patch)
        # Flowers: a scatter of pale and yellow points in the grass.
        flowers = rng.uniform(0, 1, gx.shape)
        color = np.where((flowers > 0.93)[..., None], np.array(srgb(0.86, 0.82, 0.36)), color)
        color = np.where((flowers < 0.04)[..., None], np.array(srgb(0.88, 0.88, 0.90)), color)
        # Granite where it is steep or high, and snow on what is highest.
        rocky = np.clip(smoothstep(0.45, 0.8, slope) + smoothstep(level + 45, level + 85, gz), 0, 1)
        grain = 0.56 + rng.uniform(-0.05, 0.05, gx.shape)
        granite = np.stack([grain, grain, grain + 0.02], axis=-1)
        granite = ((granite + 0.055) / 1.055) ** 2.4
        color = color * (1 - rocky[..., None]) + granite * rocky[..., None]
        snowy = smoothstep(level + 150, level + 185, gz + 20 * np.sin(gx / 37.0))
        return color * (1 - snowy[..., None]) + np.array(srgb(0.95, 0.96, 0.98)) * snowy[..., None]

    def build_scenery(self):
        rnd = self.random
        ahead, left = self.path_frames()
        level = self.config["land"]["level"]

        # Marker posts beside the path, as on a pass: dark, with an orange top.
        for number, index in enumerate(range(0, len(self.path), 8)):
            side = 1 if number % 2 == 0 else -1
            base = self.path[index] + left[index] * side * 3.0
            ground = self.ground_at(*base)
            self.props.box((base[0], base[1], ground), (0.14, 0.14, 1.1), srgb(0.16, 0.16, 0.17))
            self.props.box((base[0], base[1], ground + 1.1), (0.16, 0.16, 0.3), srgb(0.95, 0.47, 0.10))

        # Two huts in the meadow, a little way off the path.
        wood, roof = srgb(0.42, 0.29, 0.19), srgb(0.22, 0.20, 0.20)
        for index in self.config["huts"]:
            base = self.path[index] - left[index] * 19
            yaw = math.atan2(ahead[index][1], ahead[index][0])
            ground = self.ground_at(*base)
            self.free(base[0], base[1], 6)
            self.props.box((base[0], base[1], ground - 0.4), (6.0, 4.4, 3.0), wood, yaw)
            cos, sin = math.cos(yaw), math.sin(yaw)
            at = lambda x, y, z: (base[0] + x * cos - y * sin, base[1] + x * sin + y * cos, ground + z)
            ridge = [at(-3.4, 0, 4.4), at(3.4, 0, 4.4)]
            for edge in (-2.7, 2.7):
                eaves = [at(-3.4, edge, 2.4), at(3.4, edge, 2.4)]
                quad = [eaves[0], eaves[1], ridge[1], ridge[0]]
                self.props.add(quad, [(0, 1, 2, 3), (3, 2, 1, 0)], [roof] * 4)

        # Boulders, some close to the path, and firs across the meadow below the rock.
        self.scatter(
            self.config["boulders"],
            2.5,
            5,
            lambda x, y, ground: self.rock(x, y, ground, rnd.uniform(0.6, 3.2), (0.58, 0.58, 0.60)),
            lambda x, y, ground: ground < level + 70,
        )
        self.scatter(
            self.config["trees"],
            3.0,
            9,
            lambda x, y, ground: self.conifer(x, y, ground, rnd.uniform(0.8, 1.5)),
            lambda x, y, ground: ground < level + 40,
        )


class Coast(Shore, Scenery):
    """A cliff-top above the sea at golden hour: gorse, a fence, sea stacks and a lighthouse."""

    def base_height(self, x, y):
        cfg = self.config["land"]
        top = cfg["level"] + 1.6 * np.sin(x / 47.0) * np.cos(y / 59.0) + 0.8 * np.sin(x / 19.0 + y / 23.0)
        centre = np.array(self.config["path"]["centre"])
        radius = np.array(self.config["path"]["radius"])
        out = np.sqrt(((x - centre[0]) / radius[0]) ** 2 + ((y - centre[1]) / radius[1]) ** 2)
        inland = np.clip((x - centre[0]) / radius[0], 0, None)
        return top + cfg["rim"] * smoothstep(1.3, 2.4, out) * smoothstep(0.2, 1.5, inland)

    def finish_height(self, x, y, height):
        from_edge = x - self.shore(y)
        # The cliff: from the sea up to the top in a few metres, with a ragged face.
        face = smoothstep(-9.0, 0.0, from_edge + 2.0 * np.sin(y / 6.0))
        return height * face - 2.0 * (from_edge < -9.0)

    def land_colors(self, gx, gy, gz, slope, rng):
        from_edge = gx - self.shore(gy)
        patch = np.clip(0.5 + 0.5 * np.sin(gx / 33.0) * np.sin(gy / 27.0) + rng.uniform(-0.12, 0.12, gx.shape), 0, 1)
        color = blend(srgb(0.44, 0.55, 0.26), srgb(0.62, 0.64, 0.33), patch)
        # The cliff's face: sandstone in bands.
        band = 0.86 + 0.14 * np.sin(gz * 1.1 + gy / 15.0)
        stone = np.array(srgb(0.74, 0.60, 0.43))[None, None, :] * band[..., None]
        on_face = np.clip(smoothstep(1.5, -1.0, from_edge) + smoothstep(0.7, 1.2, slope), 0, 1)[..., None]
        color = color * (1 - on_face) + stone * on_face
        under = (gz < 0.2)[..., None]
        return np.where(under, np.array(srgb(0.20, 0.36, 0.42)), color)

    def build_scenery(self):
        rnd = self.random
        ahead, left = self.path_frames()
        count = len(self.path)
        cfg = self.config

        # A fence between the path and the drop, where the path runs near the edge.
        wood = srgb(0.50, 0.38, 0.26)
        posts = []
        for index in range(0, count, 3):
            post = self.path[index] + left[index] * self.WATER * 3.2
            if float(post[0]) - float(self.shore(post[1])) > 34:
                posts.append(None)
                continue
            ground = self.ground_at(*post)
            self.props.box((post[0], post[1], ground), (0.13, 0.13, 1.15), wood)
            posts.append((post[0], post[1], ground))
        for a, b in zip(posts, posts[1:] + posts[:1]):
            if a is None or b is None:
                continue
            span = math.hypot(b[0] - a[0], b[1] - a[1])
            yaw = math.atan2(b[1] - a[1], b[0] - a[0])
            for up in (0.5, 0.95):
                self.props.box(
                    ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 + up),
                    (span, 0.07, 0.09),
                    wood,
                    yaw,
                )

        # The lighthouse on the cliff's edge, ahead of the start.
        x, y = cfg["lighthouse"]
        ground = self.ground_at(x, y)
        self.free(x, y, 7)
        white, red, glow = srgb(0.95, 0.94, 0.90), srgb(0.80, 0.20, 0.16), srgb(1.0, 0.92, 0.62)
        iron = srgb(0.2, 0.2, 0.22)
        self.tube(
            self.props,
            [
                self.ring((x, y), 3.3, ground - 0.5, 10),
                self.ring((x, y), 2.9, ground + 7, 10),
                self.ring((x, y), 2.7, ground + 7.01, 10),
                self.ring((x, y), 2.5, ground + 11, 10),
                self.ring((x, y), 2.4, ground + 11.01, 10),
                self.ring((x, y), 2.1, ground + 19, 10),
            ],
            [white, white, red, red, white, white],
        )
        self.tube(
            self.props,
            [self.ring((x, y), 2.9, ground + 19, 10), self.ring((x, y), 2.9, ground + 19.5, 10)],
            [iron, iron],
            cap=((x, y, ground + 19.5), iron),
        )
        self.tube(
            self.props,
            [self.ring((x, y), 1.5, ground + 19.5, 8), self.ring((x, y), 1.5, ground + 22.2, 8)],
            [glow, glow],
        )
        self.tube(self.props, [self.ring((x, y), 1.9, ground + 22.2, 8)], [red], cap=((x, y, ground + 24.4), red))
        # The keeper's cottage beside it.
        cottage = self.ground_at(x + 7, y - 6)
        self.props.box((x + 7, y - 6, cottage - 0.3), (7, 5, 3.2), white, 0.2)
        self.props.box((x + 7, y - 6, cottage + 2.9), (7.6, 5.6, 0.5), red, 0.2)

        # Sea stacks standing off the cliff.
        for sx, sy, tall, wide in cfg["stacks"]:
            stone, dark = srgb(0.70, 0.57, 0.41), srgb(0.46, 0.37, 0.28)
            self.tube(
                self.props,
                [
                    self.ring((sx, sy), wide, -2.0, 7, 0.3),
                    self.ring((sx, sy), wide * 0.8, tall * 0.6, 7, 0.6),
                    self.ring((sx, sy), wide * 0.55, tall, 7, 0.9),
                ],
                [dark, stone, stone],
                cap=((sx, sy, tall + 1.5), srgb(0.50, 0.56, 0.30)),
            )

        # Gorse across the cliff-top, thick along the path, and a few rocks and trees inland.
        on_top = lambda x, y, ground: x - float(self.shore(y)) > 4
        self.scatter(
            cfg["gorse"],
            1.6,
            3.6,
            lambda x, y, ground: self.bush(
                x, y, ground, rnd.uniform(0.8, 1.9), srgb(0.24, 0.36, 0.16), srgb(0.93, 0.76, 0.14)
            ),
            on_top,
        )
        self.scatter(
            cfg["boulders"],
            2.0,
            5,
            lambda x, y, ground: self.rock(x, y, ground, rnd.uniform(0.6, 2.2), (0.70, 0.60, 0.46)),
            on_top,
        )
        self.scatter(
            cfg["trees"],
            3.5,
            16,
            lambda x, y, ground: self.round_tree(x, y, ground, rnd.uniform(0.7, 1.1)),
            lambda x, y, ground: x - float(self.shore(y)) > 70,
        )


class Canyon(Scenery):
    """A road along the floor of a red-rock canyon at dusk: stepped walls, cacti and sage."""

    def base_height(self, x, y):
        cfg = self.config["land"]
        floor = cfg["level"] + 1.2 * np.sin(x / 43.0) * np.cos(y / 51.0)
        if not hasattr(self, "path_z"):
            # Laying the path itself: it runs on the canyon's floor.
            return floor
        away = self.to_path(x, y)
        # The walls stand back from the road and go up in steps, as layered rock does.
        rise = smoothstep(24.0, 95.0, away + 9 * np.sin(x / 29.0) * np.sin(y / 23.0))
        steps = np.floor(rise * 5) / 5 + smoothstep(0.0, 0.2, (rise * 5) % 1) / 5
        mesa = 0.82 + 0.18 * np.sin(x / 97.0 + 1.0) * np.cos(y / 83.0)
        return floor + cfg["rim"] * np.clip(steps, 0, 1) * mesa

    def land_colors(self, gx, gy, gz, slope, rng):
        level = self.config["land"]["level"]
        grain = rng.uniform(-0.04, 0.04, gx.shape)
        sand = np.stack([0.80 + grain, 0.60 + grain, 0.42 + grain], axis=-1)
        # The rock's colour goes by its height, in bands.
        band = 0.5 + 0.5 * np.sin((gz - level) * 0.42 + 0.6 * np.sin(gx / 60.0))
        rock = blend((0.58, 0.26, 0.18), (0.82, 0.46, 0.27), np.clip(band + grain, 0, 1))
        on_rock = np.clip(smoothstep(level + 2.5, level + 7, gz) + smoothstep(0.5, 0.9, slope), 0, 1)[..., None]
        color = sand * (1 - on_rock) + rock * on_rock
        return ((np.clip(color, 0, 1) + 0.055) / 1.055) ** 2.4

    def cactus(self, x, y, ground, scale):
        green, dark = srgb(0.30, 0.46, 0.28), srgb(0.18, 0.30, 0.19)
        self.tube(
            self.trees,
            [self.ring((x, y), 0.34 * scale, ground - 0.2, 6), self.ring((x, y), 0.30 * scale, ground + 4.2 * scale, 6)],
            [dark, green],
            cap=((x, y, ground + 4.6 * scale), green),
        )
        turn = self.random.uniform(0, math.pi * 2)
        for arm, (out, low, high) in enumerate(((1.0, 1.6, 3.4), (-0.9, 2.2, 3.9))):
            if self.random.random() < 0.25:
                continue
            ax = x + math.cos(turn) * out * scale
            ay = y + math.sin(turn) * out * scale
            self.tube(
                self.trees,
                [
                    self.ring((x + math.cos(turn) * 0.2 * out * scale, y + math.sin(turn) * 0.2 * out * scale), 0.2 * scale, ground + low * scale, 5),
                    self.ring((ax, ay), 0.2 * scale, ground + (low + 0.3) * scale, 5),
                    self.ring((ax, ay), 0.18 * scale, ground + high * scale, 5),
                ],
                [dark, green, green],
                cap=((ax, ay, ground + (high + 0.3) * scale), green),
            )

    def build_scenery(self):
        rnd = self.random
        level = self.config["land"]["level"]
        floor = lambda x, y, ground: ground < level + 4
        self.scatter(
            self.config["cacti"], 2.0, 5.5, lambda x, y, ground: self.cactus(x, y, ground, rnd.uniform(0.8, 1.5)), floor
        )
        self.scatter(
            self.config["sage"],
            1.4,
            4.0,
            lambda x, y, ground: self.bush(x, y, ground, rnd.uniform(0.5, 1.1), srgb(0.36, 0.40, 0.30), srgb(0.56, 0.60, 0.44)),
            floor,
        )
        self.scatter(
            self.config["boulders"],
            2.4,
            5.0,
            lambda x, y, ground: self.rock(x, y, ground, rnd.uniform(0.7, 3.0), (0.72, 0.42, 0.28)),
            lambda x, y, ground: ground < level + 14,
        )
        # A white line down the middle of the road, in dashes.
        _, left = self.path_frames()
        line = srgb(0.90, 0.86, 0.72)
        for index in range(0, len(self.path), 2):
            a, b = self.path[index], self.path[(index + 1) % len(self.path)]
            z = float(self.path_z[index]) + 0.1
            quad = [
                (a[0] - left[index][0] * 0.09, a[1] - left[index][1] * 0.09, z),
                (b[0] - left[index][0] * 0.09, b[1] - left[index][1] * 0.09, z),
                (b[0] + left[index][0] * 0.09, b[1] + left[index][1] * 0.09, z),
                (a[0] + left[index][0] * 0.09, a[1] + left[index][1] * 0.09, z),
            ]
            # Faced both ways: a mark this thin is not worth a winding mistake.
            self.props.add(
                [tuple(float(v) for v in point) for point in quad], [(0, 1, 2, 3), (3, 2, 1, 0)], [line] * 4
            )


class Forest(Scenery):
    """A trail through old pines in morning mist: tall firs close by, ferns, logs and mossy rock."""

    def base_height(self, x, y):
        cfg = self.config["land"]
        return cfg["level"] + 2.6 * np.sin(x / 64.0) * np.cos(y / 77.0) + 1.1 * np.sin(x / 27.0 + y / 35.0)

    def land_colors(self, gx, gy, gz, slope, rng):
        patch = np.clip(0.5 + 0.5 * np.sin(gx / 23.0) * np.sin(gy / 19.0) + rng.uniform(-0.2, 0.2, gx.shape), 0, 1)
        # Moss and fallen needles.
        return blend(srgb(0.22, 0.33, 0.17), srgb(0.36, 0.30, 0.20), patch)

    def build_scenery(self):
        rnd = self.random
        ahead, left = self.path_frames()
        # The old pines stand right up to the trail: tall, and close on both sides.
        for index in range(0, len(self.path), 2):
            for side in (1, -1):
                if rnd.random() < 0.3:
                    continue
                out = rnd.uniform(5.0, 9.5)
                x, y = self.path[index] + left[index] * side * out + ahead[index] * rnd.uniform(-2, 2)
                if self.free(float(x), float(y), 2.2):
                    self.conifer(float(x), float(y), self.ground_at(x, y), rnd.uniform(1.5, 2.4))
        self.scatter(
            self.config["trees"], 2.6, 9.0, lambda x, y, ground: self.conifer(x, y, ground, rnd.uniform(1.2, 2.3))
        )
        self.scatter(
            self.config["ferns"],
            1.0,
            3.0,
            lambda x, y, ground: self.bush(x, y, ground, rnd.uniform(0.4, 0.9), srgb(0.14, 0.30, 0.14), srgb(0.30, 0.52, 0.22)),
        )
        self.scatter(
            self.config["boulders"],
            2.0,
            4.5,
            lambda x, y, ground: self.rock(x, y, ground, rnd.uniform(0.6, 2.0), (0.40, 0.46, 0.36)),
        )
        # Fallen logs beside the trail.
        bark = srgb(0.30, 0.22, 0.16)
        for index in self.config["logs"]:
            base = self.path[index] + left[index] * rnd.choice((-1, 1)) * rnd.uniform(4.0, 6.0)
            yaw = math.atan2(ahead[index][1], ahead[index][0]) + rnd.uniform(-0.7, 0.7)
            self.props.box((base[0], base[1], self.ground_at(*base) - 0.1), (rnd.uniform(5, 9), 0.7, 0.7), bark, yaw)


class City(Shore, Scenery):
    """A riverside road at night: lit towers, street lamps along the quay, a skyline over the water."""

    def base_height(self, x, y):
        return self.config["land"]["level"] + np.zeros(np.shape(x))

    def lay_heights(self):
        return np.full(len(self.path), float(self.config["land"]["level"]))

    def finish_height(self, x, y, height):
        # The quay: a wall straight down to the river.
        from_edge = x - self.shore(y)
        return height * smoothstep(-2.5, 0.0, from_edge) - 2.0 * (from_edge < -2.5)

    def land_colors(self, gx, gy, gz, slope, rng):
        grain = rng.uniform(-0.02, 0.02, gx.shape)
        paving = np.stack([0.20 + grain, 0.21 + grain, 0.25 + grain], axis=-1)
        # Paler flags along the quay's edge.
        on_quay = smoothstep(9.0, 2.0, gx - self.shore(gy))[..., None]
        color = paving * (1 - on_quay) + np.array([0.34, 0.34, 0.37]) * on_quay
        return ((np.clip(color, 0, 1) + 0.055) / 1.055) ** 2.4

    def windows(self, x, y, ground, wide, deep, tall, yaw, count):
        """Lit windows on a tower's faces: small panes that glow, a hand out from the wall."""
        rnd = self.random
        cos, sin = math.cos(yaw), math.sin(yaw)
        for _ in range(count):
            warm = rnd.random() < 0.7
            color = srgb(1.0, 0.82, 0.48) if warm else srgb(0.62, 0.80, 1.0)
            up = ground + rnd.uniform(3, max(4, tall - 3))
            face = rnd.randrange(4)
            half = (wide if face % 2 == 0 else deep) / 2
            along = rnd.uniform(-half + 1.2, half - 1.2)
            size = rnd.uniform(1.0, 2.2)
            # The face's centre and the direction along it, in the tower's own frame.
            if face == 0:
                centre, run = (0, -deep / 2 - 0.06), (1, 0)
            elif face == 1:
                centre, run = (wide / 2 + 0.06, 0), (0, 1)
            elif face == 2:
                centre, run = (0, deep / 2 + 0.06), (-1, 0)
            else:
                centre, run = (-wide / 2 - 0.06, 0), (0, -1)
            corners = []
            for a, h in ((-size / 2, 0), (size / 2, 0), (size / 2, 1.4), (-size / 2, 1.4)):
                lx = centre[0] + run[0] * (along + a)
                ly = centre[1] + run[1] * (along + a)
                corners.append((x + lx * cos - ly * sin, y + lx * sin + ly * cos, up + h))
            self.glow.add(corners, [(0, 1, 2, 3), (3, 2, 1, 0)], [color] * 4)

    def build_scenery(self):
        rnd = self.random
        ahead, left = self.path_frames()
        cfg = self.config
        level = cfg["land"]["level"]

        # Street lamps along the road, on both sides: the pole dark, the head alight.
        iron, lamp = srgb(0.10, 0.11, 0.13), srgb(1.0, 0.86, 0.55)
        for number, index in enumerate(range(0, len(self.path), 4)):
            side = 1 if number % 2 == 0 else -1
            base = self.path[index] + left[index] * side * 3.3
            self.props.box((base[0], base[1], level), (0.16, 0.16, 5.0), iron)
            head = base - left[index] * side * 0.7
            self.glow.box((head[0], head[1], level + 4.9), (0.9, 0.5, 0.22), lamp, math.atan2(left[index][1], left[index][0]))
            # The pool of light it throws on the road.
            pool = srgb(0.36, 0.32, 0.26)
            ring = self.ring((float(head[0]), float(head[1])), 2.6, level + 0.09, 8)
            self.props.add(ring + [(float(head[0]), float(head[1]), level + 0.09)], [(i, (i + 1) % 8, 8) for i in range(8)], [srgb(0.22, 0.22, 0.25)] * 8 + [pool])

        # A railing along the quay.
        for y in np.arange(cfg["land"]["south"] + 8, cfg["land"]["north"] - 8, 6.0):
            x = float(self.shore(y)) + 0.8
            self.props.box((x, float(y), level), (0.1, 0.1, 1.05), iron)
            nxt = float(self.shore(y + 6.0)) + 0.8
            span = math.hypot(nxt - x, 6.0)
            self.props.box(((x + nxt) / 2, float(y) + 3.0, level + 0.95), (span, 0.07, 0.07), iron, math.atan2(6.0, nxt - x))

        # Towers: inside the loop and behind it, their windows lit.
        def tower(x, y, ground):
            wide, deep = rnd.uniform(14, 30), rnd.uniform(14, 30)
            tall = rnd.uniform(18, 70) * (1.7 if rnd.random() < 0.15 else 1.0)
            yaw = rnd.choice((0.0, 0.3, -0.25, math.pi / 2))
            tint = rnd.uniform(-0.03, 0.03)
            self.props.box((x, y, ground - 0.5), (wide, deep, tall), srgb(0.22 + tint, 0.25 + tint, 0.34 + tint), yaw)
            self.windows(x, y, ground, wide, deep, tall, yaw, int(tall / 1.3))

        self.scatter(cfg["towers"], 21, 26, tower, lambda x, y, ground: x - float(self.shore(y)) > 45)

        # Trees along the quay, dark against the water.
        self.scatter(
            cfg["trees"],
            3.0,
            6.0,
            lambda x, y, ground: self.round_tree(x, y, ground, rnd.uniform(0.7, 1.0)),
            lambda x, y, ground: 4 < x - float(self.shore(y)) < 40,
        )

        # Across the river: the far bank's skyline, lit.
        far = cfg["skyline"]
        for _ in range(far["towers"]):
            x = rnd.uniform(far["west"], far["east"])
            y = rnd.uniform(far["south"], far["north"])
            wide, deep, tall = rnd.uniform(24, 46), rnd.uniform(24, 46), rnd.uniform(30, 150)
            self.props.box((x, y, 0.0), (wide, deep, tall), srgb(0.20, 0.23, 0.33))
            self.windows(x, y, 0.0, wide, deep, tall, 0.0, int(tall / 2.2))


THEMES = {
    "lakeside": Lakeside,
    "alpine": Alpine,
    "coast": Coast,
    "canyon": Canyon,
    "forest": Forest,
    "city": City,
}


def main(argv):
    config_path = Path(argv[0])
    config = json.loads(config_path.read_text(encoding="utf-8"))
    out = REPO / "frontend" / "projects" / "quest" / "public" / "scenery" / config["id"]
    blend_file = Path(argv[argv.index("--blend") + 1]) if "--blend" in argv else None
    out.mkdir(parents=True, exist_ok=True)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    scenery = THEMES[config["theme"]](config)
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
    if blend_file:
        blend_file.parent.mkdir(parents=True, exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=str(blend_file.resolve()))

    steps = np.diff(np.append(scenery.path_z, scenery.path_z[0]))
    runs = np.linalg.norm(np.roll(scenery.path, -1, axis=0) - scenery.path, axis=1)
    facts = {
        "id": config["id"],
        "triangles": sum(sum(len(polygon.vertices) - 2 for polygon in obj.data.polygons) for obj in objects),
        "meshes": [obj.name for obj in objects],
        "pathMetres": round(float(runs.sum())),
        "steepestPercent": round(float(np.max(np.abs(steps) / runs)) * 100, 1),
        "glbBytes": (out / (config["id"] + ".glb")).stat().st_size,
    }
    print("SCENERY " + json.dumps(facts))
    return facts


if __name__ == "__main__":
    main(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else sys.argv[1:])
