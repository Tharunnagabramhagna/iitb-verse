import * as THREE from "three";
import {
  ROOMS,
  roomBounds,
  STAIR_ZONE,
  type FloorLevel,
  type RoomDefinition,
  type WallSide,
  type RoomWindow,
} from "../world/rooms";

export interface CollisionBox {
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
  readonly minZ: number;
  readonly maxZ: number;
}

export interface BuiltWorld {
  readonly scene: THREE.Scene;
  readonly colliders: readonly CollisionBox[];
}

const FLOOR_HEIGHT = 5;
const DOOR_WIDTH = 2.4;
const WALL_THICKNESS = 0.24;

const COLORS = {
  stone: 0xd7d3c8,
  wall: 0xe9e5d9,
  wallShade: 0xcac7bf,
  oak: 0xa9774e,
  oakLight: 0xc69b6b,
  darkMetal: 0x354343,
  leaf: 0x54715a,
  glass: 0x9acac5,
  gold: 0xd4ad70,
  ink: 0x273432,
};

const ROOM_FLOORS: Record<RoomDefinition["kind"], number> = {
  atrium: 0xd9d3c4,
  corridor: 0xd1c9b9,
  lecture: 0xcfc8ba,
  seminar: 0xd1c9b9,
  learning: 0xcfc9bc,
  reading: 0xd8d1c2,
  studio: 0xd1c8b7,
  commons: 0xd6cdbd,
  lab: 0xcfc9bc,
  office: 0xd8d1c2,
  gallery: 0xcfc8ba,
  stair: 0xc7c0b3,
};

export function buildWorld(): BuiltWorld {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xd8ded8);
  scene.fog = new THREE.Fog(0xd8ded8, 58, 118);

  const colliders: CollisionBox[] = [];
  const materials = createMaterials();

  scene.add(new THREE.HemisphereLight(0xf4f3e8, 0x777b70, 2.15));
  const daylight = new THREE.DirectionalLight(0xffedcf, 3.2);
  daylight.position.set(-12, 24, 15);
  daylight.castShadow = true;
  daylight.shadow.mapSize.set(1024, 1024);
  daylight.shadow.camera.left = -34;
  daylight.shadow.camera.right = 38;
  daylight.shadow.camera.top = 28;
  daylight.shadow.camera.bottom = -24;
  daylight.shadow.bias = -0.00025;
  daylight.shadow.normalBias = 0.025;
  scene.add(daylight);

  const fill = new THREE.DirectionalLight(0xd7e9eb, 1.15);
  fill.position.set(20, 10, -20);
  scene.add(fill);

  addGround(scene, materials);

  for (const room of ROOMS) {
    addRoomFloor(scene, room, materials);
  }

  for (const room of ROOMS) {
    const height = room.wallHeight ?? 3.25;
    const floorY = room.level * FLOOR_HEIGHT;
    const sides = room.wallSides ?? (["north", "east", "south", "west"] as const);
    for (const side of sides) {
      addRoomWall(scene, room, side, height, floorY, colliders, materials);
    }
    addRoomTrim(scene, room, floorY, materials);
  }

  addAtriumUpperWalls(scene, colliders, materials);
  addAtriumBalcony(scene, colliders, materials);
  addSkylight(scene, materials);
  addStaircase(scene, colliders, materials);
  addStructuralDetails(scene, colliders, materials);
  addRoomFurniture(scene, colliders, materials);
  addAtriumFinishDetails(scene, colliders, materials);
  addLearningLabDetails(scene, colliders, materials);
  addRoomSigns(scene);

  return { scene, colliders };
}

function createMaterials() {
  const plasterTexture = createSurfaceTexture("plaster");
  const stoneTexture = createSurfaceTexture("stone");
  const oakTexture = createSurfaceTexture("oak");
  const plasterRoughness = plasterTexture.clone();
  plasterRoughness.colorSpace = THREE.NoColorSpace;
  return {
    floor: new THREE.MeshStandardMaterial({
      color: COLORS.stone,
      map: stoneTexture,
      roughness: 0.52,
      metalness: 0.025,
    }),
    wall: new THREE.MeshStandardMaterial({
      color: COLORS.wall,
      map: plasterTexture,
      roughnessMap: plasterRoughness,
      roughness: 0.88,
    }),
    wallShade: new THREE.MeshStandardMaterial({
      color: COLORS.wallShade,
      map: plasterTexture.clone(),
      roughness: 0.85,
    }),
    oak: new THREE.MeshStandardMaterial({
      color: COLORS.oak,
      map: oakTexture,
      roughness: 0.65,
    }),
    oakLight: new THREE.MeshStandardMaterial({
      color: COLORS.oakLight,
      map: oakTexture.clone(),
      roughness: 0.62,
    }),
    metal: new THREE.MeshStandardMaterial({ color: COLORS.darkMetal, roughness: 0.48, metalness: 0.34 }),
    green: new THREE.MeshStandardMaterial({ color: COLORS.leaf, roughness: 0.9 }),
    leafLight: new THREE.MeshStandardMaterial({ color: 0x748c69, roughness: 0.94 }),
    glass: new THREE.MeshPhysicalMaterial({
      color: COLORS.glass,
      roughness: 0.22,
      metalness: 0.08,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
    }),
    gold: new THREE.MeshStandardMaterial({ color: COLORS.gold, roughness: 0.4, metalness: 0.4 }),
    dark: new THREE.MeshStandardMaterial({ color: COLORS.ink, roughness: 0.72 }),
    seat: new THREE.MeshStandardMaterial({ color: 0x557174, roughness: 0.76 }),
    fabric: new THREE.MeshStandardMaterial({ color: 0xb77b5c, roughness: 0.95 }),
  };
}

type Materials = ReturnType<typeof createMaterials>;

function createSurfaceTexture(kind: "plaster" | "stone" | "oak"): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not create a procedural surface texture.");

  const baseColor = "#ffffff";
  context.fillStyle = baseColor;
  context.fillRect(0, 0, canvas.width, canvas.height);

  let seed = kind === "oak" ? 1831 : kind === "stone" ? 2947 : 4177;
  const random = (): number => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };

  if (kind === "stone") {
    context.strokeStyle = "rgba(110, 108, 101, 0.18)";
    context.lineWidth = 2;
    for (let offset = 0; offset <= 256; offset += 16) {
      context.beginPath();
      context.moveTo(offset, 0);
      context.lineTo(offset, 256);
      context.moveTo(0, offset);
      context.lineTo(256, offset);
      context.stroke();
    }
  } else if (kind === "oak") {
    for (let row = 0; row < 24; row += 1) {
      const y = row * 11;
      context.strokeStyle = row % 3 === 0 ? "rgba(64, 38, 21, 0.18)" : "rgba(246, 219, 171, 0.12)";
      context.lineWidth = row % 3 === 0 ? 2 : 1;
      context.beginPath();
      context.moveTo(0, y);
      context.bezierCurveTo(64, y + 3, 184, y - 3, 256, y + 1);
      context.stroke();
    }
  }

  const speckCount = kind === "plaster" ? 4200 : 2400;
  for (let index = 0; index < speckCount; index += 1) {
    const lightness = Math.floor(random() * 48) + (kind === "oak" ? 78 : 150);
    const alpha = kind === "plaster" ? 0.1 : 0.12;
    context.fillStyle = `rgba(${lightness}, ${lightness}, ${lightness - 3}, ${alpha})`;
    const size = kind === "plaster" ? 1 : random() * 1.5 + 0.4;
    context.fillRect(random() * 256, random() * 256, size, size);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

function addGround(scene: THREE.Scene, materials: Materials): void {
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 130),
    new THREE.MeshStandardMaterial({ color: 0x9caa98, roughness: 1 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(2, -0.42, 0);
  ground.receiveShadow = true;
  scene.add(ground);

  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(78, 0.3, 54),
    materials.wallShade,
  );
  plinth.position.set(4, -0.22, 1);
  plinth.receiveShadow = true;
  scene.add(plinth);
}

function addRoomFloor(scene: THREE.Scene, room: RoomDefinition, materials: Materials): void {
  const floorMaterial = materials.floor.clone();
  floorMaterial.color.setHex(ROOM_FLOORS[room.kind]);
  floorMaterial.roughness = room.kind === "atrium" ? 0.48 : 0.68;
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(room.width, 0.18, room.depth),
    floorMaterial,
  );
  floor.position.set(room.x, room.level * FLOOR_HEIGHT - 0.09, room.z);
  floor.receiveShadow = true;
  floor.castShadow = false;
  scene.add(floor);

  if (room.kind === "atrium") {
    const medallion = new THREE.Mesh(
      new THREE.CircleGeometry(3.35, 48),
      new THREE.MeshStandardMaterial({ color: 0xc5b69d, roughness: 0.8 }),
    );
    medallion.rotation.x = -Math.PI / 2;
    medallion.position.set(0, 0.006, 0);
    scene.add(medallion);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(3.55, 3.68, 64),
      materials.gold,
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, 0.012, 0);
    scene.add(ring);
  }
}

function addRoomWall(
  scene: THREE.Scene,
  room: RoomDefinition,
  side: WallSide,
  height: number,
  floorY: number,
  colliders: CollisionBox[],
  materials: Materials,
): void {
  const bounds = roomBounds(room);
  const horizontal = side === "north" || side === "south";
  const length = horizontal ? room.width : room.depth;
  const wallCenter = side === "north" ? bounds.minZ
    : side === "south" ? bounds.maxZ
      : side === "east" ? bounds.maxX
        : bounds.minX;
  const doors = [...(room.openings?.[side] ?? [])]
    .map((center) => ({
      start: Math.max(0, center + length / 2 - DOOR_WIDTH / 2),
      end: Math.min(length, center + length / 2 + DOOR_WIDTH / 2),
    }))
    .map((opening) => ({ ...opening, window: undefined }));
  const windows = (room.windows?.[side] ?? []).map((window) => ({
    start: Math.max(0, window.center + length / 2 - window.width / 2),
    end: Math.min(length, window.center + length / 2 + window.width / 2),
    window,
  }));
  const openings = [...doors, ...windows].sort((a, b) => a.start - b.start);

  let cursor = 0;
  for (const opening of openings) {
    if (opening.start > cursor) {
      addWallSegment(cursor, opening.start);
    }
    if (opening.window) addWindowSegment(opening.start, opening.end, opening.window);
    cursor = Math.max(cursor, opening.end);
  }
  if (cursor < length) addWallSegment(cursor, length);

  function addWallSegment(start: number, end: number): void {
    const segmentLength = end - start;
    if (segmentLength < 0.08) return;
    const center = start + segmentLength / 2 - length / 2;
    const x = horizontal ? room.x + center : wallCenter;
    const z = horizontal ? wallCenter : room.z + center;
    const sizeX = horizontal ? segmentLength : WALL_THICKNESS;
    const sizeZ = horizontal ? WALL_THICKNESS : segmentLength;
    addBox(
      scene,
      { x, y: floorY + height / 2, z },
      { x: sizeX, y: height, z: sizeZ },
      materials.wall,
      colliders,
      true,
    );
  }

  function addWindowSegment(start: number, end: number, window: RoomWindow): void {
    const windowBottom = Math.max(0, window.bottom);
    const windowTop = Math.min(height, window.bottom + window.height);
    const center = start + (end - start) / 2 - length / 2;
    const x = horizontal ? room.x + center : wallCenter;
    const z = horizontal ? wallCenter : room.z + center;
    const sizeX = horizontal ? end - start : WALL_THICKNESS * 0.45;
    const sizeZ = horizontal ? WALL_THICKNESS * 0.45 : end - start;

    if (windowBottom > 0) {
      addBox(
        scene,
        { x, y: floorY + windowBottom / 2, z },
        { x: horizontal ? sizeX : WALL_THICKNESS, y: windowBottom, z: horizontal ? WALL_THICKNESS : sizeZ },
        materials.wall,
        colliders,
      );
    }
    if (windowTop < height) {
      const upperHeight = height - windowTop;
      addBox(
        scene,
        { x, y: floorY + windowTop + upperHeight / 2, z },
        { x: horizontal ? sizeX : WALL_THICKNESS, y: upperHeight, z: horizontal ? WALL_THICKNESS : sizeZ },
        materials.wall,
        colliders,
      );
    }

    addBox(
      scene,
      { x, y: floorY + (windowBottom + windowTop) / 2, z },
      { x: sizeX, y: windowTop - windowBottom, z: sizeZ },
      materials.glass,
      colliders,
    );

    const frameThickness = 0.07;
    for (const frameY of [floorY + windowBottom, floorY + windowTop]) {
      addBox(
        scene,
        { x, y: frameY, z },
        { x: horizontal ? sizeX : WALL_THICKNESS, y: frameThickness, z: horizontal ? WALL_THICKNESS : sizeZ },
        materials.metal,
        colliders,
      );
    }
    for (const edge of [start, end]) {
      const edgeCenter = edge - length / 2;
      const edgeX = horizontal ? room.x + edgeCenter : wallCenter;
      const edgeZ = horizontal ? wallCenter : room.z + edgeCenter;
      addBox(
        scene,
        { x: edgeX, y: floorY + (windowBottom + windowTop) / 2, z: edgeZ },
        { x: horizontal ? frameThickness : WALL_THICKNESS, y: windowTop - windowBottom, z: horizontal ? WALL_THICKNESS : frameThickness },
        materials.metal,
        colliders,
      );
    }
  }
}

function addRoomTrim(scene: THREE.Scene, room: RoomDefinition, floorY: number, materials: Materials): void {
  if (room.kind === "atrium" || room.kind === "gallery" || room.kind === "stair") return;
  const bounds = roomBounds(room);
  const trimHeight = 0.12;
  const y = floorY + trimHeight / 2;
  for (const side of room.wallSides ?? ["north", "east", "south", "west"]) {
    const horizontal = side === "north" || side === "south";
    const wall = side === "north" ? bounds.minZ
      : side === "south" ? bounds.maxZ
        : side === "east" ? bounds.maxX
          : bounds.minX;
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(
        horizontal ? room.width : 0.07,
        trimHeight,
        horizontal ? 0.07 : room.depth,
      ),
      materials.wallShade,
    );
    trim.position.set(horizontal ? room.x : wall, y, horizontal ? wall : room.z);
    trim.castShadow = false;
    scene.add(trim);
  }
}

function addAtriumUpperWalls(
  scene: THREE.Scene,
  colliders: CollisionBox[],
  materials: Materials,
): void {
  const openingWidth = 3.2;
  const edge = 8;
  const bottom = FLOOR_HEIGHT;
  const height = 4.85;
  const upperOpenings: ReadonlyArray<{ side: WallSide; center: number }> = [
    { side: "north", center: 0 },
    { side: "south", center: 0 },
    { side: "west", center: 0 },
    { side: "east", center: 1.75 },
  ];

  for (const side of ["north", "east", "south", "west"] as const) {
    const horizontal = side === "north" || side === "south";
    const openings = upperOpenings
      .filter((entry) => entry.side === side)
      .map((entry) => ({
        start: entry.center + edge - openingWidth / 2,
        end: entry.center + edge + openingWidth / 2,
      }));
    let cursor = 0;
    const length = edge * 2;
    for (const opening of openings) {
      if (opening.start > cursor) addUpperSegment(side, cursor, opening.start);
      cursor = Math.max(cursor, opening.end);
    }
    if (cursor < length) addUpperSegment(side, cursor, length);

    function addUpperSegment(wallSide: WallSide, start: number, end: number): void {
      const segmentLength = end - start;
      if (segmentLength < 0.08) return;
      const offset = start + segmentLength / 2 - edge;
      const x = horizontal ? offset : wallSide === "east" ? edge : -edge;
      const z = horizontal ? wallSide === "north" ? -edge : edge : offset;
      addBox(
        scene,
        { x, y: bottom + height / 2, z },
        { x: horizontal ? segmentLength : WALL_THICKNESS, y: height, z: horizontal ? WALL_THICKNESS : segmentLength },
        materials.wall,
        colliders,
        true,
      );
    }
  }
}

function addAtriumBalcony(
  scene: THREE.Scene,
  colliders: CollisionBox[],
  materials: Materials,
): void {
  const levelY = FLOOR_HEIGHT;
  const railHeight = 1.08;
  const railThickness = 0.12;
  const railOffset = 5;
  const run = 10;

  for (const x of [-railOffset, railOffset]) {
    addBox(
      scene,
      { x, y: levelY + railHeight / 2, z: 0 },
      { x: railThickness, y: railHeight, z: run },
      materials.metal,
      colliders,
      true,
    );
    for (let z = -4.5; z <= 4.5; z += 1.5) {
      addBox(
        scene,
        { x, y: levelY + railHeight / 2, z },
        { x: 0.16, y: railHeight, z: 0.16 },
        materials.gold,
        colliders,
        true,
      );
    }
  }
  for (const z of [-railOffset, railOffset]) {
    addBox(
      scene,
      { x: 0, y: levelY + railHeight / 2, z },
      { x: run, y: railHeight, z: railThickness },
      materials.metal,
      colliders,
      true,
    );
    for (let x = -4.5; x <= 4.5; x += 1.5) {
      addBox(
        scene,
        { x, y: levelY + railHeight / 2, z },
        { x: 0.16, y: railHeight, z: 0.16 },
        materials.gold,
        colliders,
        true,
      );
    }
  }
}

function addSkylight(scene: THREE.Scene, materials: Materials): void {
  const height = 10.1;
  const pane = 6.8;
  for (const x of [-3.55, 3.55]) {
    for (const z of [-3.55, 3.55]) {
      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(pane, 0.08, pane),
        materials.glass,
      );
      glass.position.set(x, height, z);
      glass.receiveShadow = true;
      scene.add(glass);
    }
  }

  for (const x of [-7.2, -3.55, 0, 3.55, 7.2]) {
    addUncollidableBox(
      scene,
      { x, y: height + 0.08, z: 0 },
      { x: 0.16, y: 0.16, z: 14.4 },
      materials.metal,
    );
  }
  for (const z of [-7.2, -3.55, 0, 3.55, 7.2]) {
    addUncollidableBox(
      scene,
      { x: 0, y: height + 0.08, z },
      { x: 14.4, y: 0.16, z: 0.16 },
      materials.metal,
    );
  }

  const sunGlow = new THREE.PointLight(0xffe6bd, 28, 35, 2);
  sunGlow.position.set(-1.5, 9.2, -2);
  scene.add(sunGlow);

  const reflectedGlow = new THREE.PointLight(0xd5eee8, 14, 24, 2);
  reflectedGlow.position.set(2, 7, 4);
  scene.add(reflectedGlow);
}

function addStaircase(
  scene: THREE.Scene,
  colliders: CollisionBox[],
  materials: Materials,
): void {
  const startX = 8.25;
  const endX = 15.75;
  const steps = 15;
  const depth = 2.5;
  const centerZ = -1.5;
  const dx = (endX - startX) / steps;

  const rampGeometry = new THREE.BufferGeometry();
  const lowY = 0.04;
  const highY = 5.02;
  const halfDepth = depth / 2;
  const vertices = new Float32Array([
    startX, lowY, centerZ - halfDepth,
    endX, highY, centerZ - halfDepth,
    endX, highY, centerZ + halfDepth,
    startX, lowY, centerZ + halfDepth,
  ]);
  rampGeometry.setAttribute("position", new THREE.BufferAttribute(vertices, 3));
  rampGeometry.setIndex([0, 1, 2, 0, 2, 3]);
  rampGeometry.computeVertexNormals();
  const ramp = new THREE.Mesh(
    rampGeometry,
    new THREE.MeshStandardMaterial({ color: 0x8c765e, roughness: 0.88, side: THREE.DoubleSide }),
  );
  ramp.castShadow = true;
  ramp.receiveShadow = true;
  scene.add(ramp);

  for (let i = 0; i < steps; i += 1) {
    const x = startX + dx * (i + 0.5);
    const y = ((i + 1) / steps) * 5;
    addUncollidableBox(
      scene,
      { x, y: y - 0.07, z: centerZ },
      { x: dx + 0.035, y: 0.14, z: depth },
      i % 2 === 0 ? materials.oakLight : materials.oak,
    );
    addUncollidableBox(
      scene,
      { x: startX + dx * (i + 1), y: y / 2, z: centerZ },
      { x: 0.1, y, z: depth },
      materials.oak,
    );
  }

  for (const z of [centerZ - 1.45, centerZ + 1.45]) {
    addBox(
      scene,
      { x: 12, y: 2.72, z },
      { x: 7.7, y: 0.15, z: 0.14 },
      materials.metal,
      colliders,
    );
    const guardZ = z < centerZ ? STAIR_ZONE.minZ : -0.05;
    colliders.push({
      minX: startX - 0.1,
      maxX: endX + 0.1,
      minY: 0,
      maxY: 4.7,
      minZ: guardZ - 0.08,
      maxZ: guardZ + 0.08,
    });
    for (let i = 0; i <= 8; i += 1) {
      const x = startX + (i / 8) * (endX - startX);
      const y = 0.1 + (i / 8) * 5;
      addUncollidableBox(
        scene,
        { x, y: y / 2 + 0.42, z },
        { x: 0.11, y: y + 0.84, z: 0.11 },
        materials.metal,
      );
    }
  }
}

function addStructuralDetails(
  scene: THREE.Scene,
  colliders: CollisionBox[],
  materials: Materials,
): void {
  for (const x of [-7.65, 7.65]) {
    for (const z of [-7.65, 7.65]) {
      addBox(
        scene,
        { x, y: 5, z },
        { x: 0.7, y: 10, z: 0.7 },
        materials.wallShade,
        colliders,
      );
      const capital = new THREE.Mesh(
        new THREE.BoxGeometry(1.05, 0.22, 1.05),
        materials.gold,
      );
      capital.position.set(x, 8.8, z);
      scene.add(capital);
    }
  }

  for (const z of [-8, 8]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(16, 0.24, 0.3), materials.oak);
    beam.position.set(0, 4.85, z);
    scene.add(beam);
  }
}

function addAtriumFinishDetails(
  scene: THREE.Scene,
  colliders: CollisionBox[],
  materials: Materials,
): void {
  const railTopY = FLOOR_HEIGHT + 1.08;
  for (const x of [-5, 5]) {
    addBox(
      scene,
      { x, y: railTopY, z: 0 },
      { x: 0.2, y: 0.12, z: 10.1 },
      materials.oakLight,
      colliders,
      false,
    );
    for (const z of [-4.6, -3.2, -1.8, -0.4, 1, 2.4, 3.8, 5.2]) {
      addBox(
        scene,
        { x, y: railTopY - 0.55, z },
        { x: 0.07, y: 1.05, z: 0.07 },
        materials.gold,
        colliders,
        false,
      );
    }
  }
  for (const z of [-5, 5]) {
    addBox(
      scene,
      { x: 0, y: railTopY, z },
      { x: 10.1, y: 0.12, z: 0.2 },
      materials.oakLight,
      colliders,
      false,
    );
    for (const x of [-4.6, -3.2, -1.8, -0.4, 1, 2.4, 3.8, 5.2]) {
      addBox(
        scene,
        { x, y: railTopY - 0.55, z },
        { x: 0.07, y: 1.05, z: 0.07 },
        materials.gold,
        colliders,
        false,
      );
    }
  }

  for (const x of [-8, 8]) {
    for (const z of [-8, 8]) {
      addBox(
        scene,
        { x, y: 0.16, z },
        { x: 0.98, y: 0.32, z: 0.98 },
        materials.wallShade,
        colliders,
      );
      for (const side of [-1, 1]) {
        addBox(
          scene,
          { x: x + side * 0.36, y: 4.9, z },
          { x: 0.035, y: 9.4, z: 0.035 },
          materials.wall,
          colliders,
          false,
        );
      }
    }
  }

  for (const edge of [-8, 8]) {
    addBox(
      scene,
      { x: 0, y: 9.72, z: edge },
      { x: 16.4, y: 0.28, z: 0.5 },
      materials.wallShade,
      colliders,
      false,
    );
    addBox(
      scene,
      { x: edge, y: 9.72, z: 0 },
      { x: 0.5, y: 0.28, z: 16.4 },
      materials.wallShade,
      colliders,
      false,
    );
  }

  for (const y of [2.8, 7.7]) {
    for (const side of [-1, 1]) {
      const sconce = new THREE.PointLight(0xffe6c1, y === 2.8 ? 7 : 5, 12, 2);
      sconce.position.set(side * 7.3, y, -2.5);
      scene.add(sconce);
      addBox(
        scene,
        { x: side * 7.8, y, z: -2.5 },
        { x: 0.16, y: 0.5, z: 0.32 },
        materials.gold,
        colliders,
        false,
      );
    }
  }

  const sunWash = new THREE.PointLight(0xffe7c7, 18, 28, 2);
  sunWash.position.set(0, 7.9, -5.8);
  scene.add(sunWash);
}

function addLearningLabDetails(
  scene: THREE.Scene,
  colliders: CollisionBox[],
  materials: Materials,
): void {
  const screenMaterial = new THREE.MeshBasicMaterial({
    map: createLabDisplayTexture(),
    toneMapped: false,
  });
  const stations = [
    { x: 0, z: -11.2 },
    { x: 3.3, z: -11.2 },
    { x: 0, z: -15.1 },
    { x: 3.3, z: -15.1 },
  ];
  for (const [index, station] of stations.entries()) {
    addLabWorkbench(scene, colliders, materials, screenMaterial, station.x, station.z, index);
  }

  addSafetyCage(scene, colliders, materials);
  addBox(
    scene,
    { x: -3.8, y: 0.82, z: -14.1 },
    { x: 2.1, y: 0.12, z: 1.7 },
    materials.oak,
    colliders,
    false,
  );
  addQuadrotorModel(scene, materials, -3.8, 0.95, -14.1);
  addLabWhiteboard(scene, materials, 0.2, -17.82);

  for (const x of [-4.8, -1.2, 2.4, 5.2]) {
    const track = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.1, 8),
      materials.metal,
    );
    track.position.set(x, 3.05, -13);
    track.castShadow = false;
    scene.add(track);
  }
  for (const x of [-4.8, 0, 4.8]) {
    for (const z of [-15, -11]) {
      const workLight = new THREE.SpotLight(0xfff0d7, 9, 9, Math.PI / 5, 0.45, 1.4);
      workLight.position.set(x, 2.92, z);
      workLight.target.position.set(x, 0.25, z);
      scene.add(workLight, workLight.target);
    }
  }
}

function addLabWorkbench(
  scene: THREE.Scene,
  colliders: CollisionBox[],
  materials: Materials,
  screenMaterial: THREE.Material,
  x: number,
  z: number,
  stationIndex: number,
): void {
  const width = 2.35;
  const depth = 1.05;
  addBox(
    scene,
    { x, y: 0.84, z },
    { x: width, y: 0.13, z: depth },
    materials.oakLight,
    colliders,
  );
  for (const dx of [-width * 0.43, width * 0.43]) {
    for (const dz of [-depth * 0.36, depth * 0.36]) {
      addBox(
        scene,
        { x: x + dx, y: 0.41, z: z + dz },
        { x: 0.09, y: 0.8, z: 0.09 },
        materials.dark,
        colliders,
        false,
      );
    }
  }

  const monitorX = x + (stationIndex % 2 === 0 ? -0.38 : 0.38);
  addBox(
    scene,
    { x: monitorX, y: 1.35, z: z - 0.27 },
    { x: 0.92, y: 0.61, z: 0.11 },
    materials.dark,
    colliders,
    false,
  );
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.45), screenMaterial);
  screen.position.set(monitorX, 1.35, z - 0.207);
  screen.renderOrder = 2;
  scene.add(screen);
  addBox(
    scene,
    { x: monitorX, y: 1.01, z: z - 0.27 },
    { x: 0.18, y: 0.24, z: 0.12 },
    materials.metal,
    colliders,
    false,
  );
  addBox(
    scene,
    { x: monitorX, y: 0.96, z: z + 0.17 },
    { x: 0.68, y: 0.035, z: 0.22 },
    materials.dark,
    colliders,
    false,
  );

  const computerX = x + (stationIndex % 2 === 0 ? 0.86 : -0.86);
  addBox(
    scene,
    { x: computerX, y: 1.14, z: z - 0.28 },
    { x: 0.32, y: 0.47, z: 0.42 },
    materials.metal,
    colliders,
    false,
  );
  addBox(
    scene,
    { x: computerX, y: 1.12, z: z - 0.06 },
    { x: 0.1, y: 0.025, z: 0.035 },
    materials.glass,
    colliders,
    false,
  );

  addLabChair(scene, colliders, materials, x, z + 1.05);
  addBox(
    scene,
    { x: x - 0.82, y: 0.91, z: z + 0.17 },
    { x: 0.42, y: 0.1, z: 0.28 },
    stationIndex % 2 === 0 ? materials.gold : materials.fabric,
    colliders,
    false,
  );
}

function addLabChair(
  scene: THREE.Scene,
  colliders: CollisionBox[],
  materials: Materials,
  x: number,
  z: number,
): void {
  addBox(
    scene,
    { x, y: 0.52, z },
    { x: 0.68, y: 0.14, z: 0.66 },
    materials.seat,
    colliders,
  );
  addBox(
    scene,
    { x, y: 0.91, z: z + 0.25 },
    { x: 0.66, y: 0.7, z: 0.12 },
    materials.seat,
    colliders,
    false,
  );
  addBox(
    scene,
    { x, y: 0.25, z },
    { x: 0.09, y: 0.45, z: 0.09 },
    materials.metal,
    colliders,
    false,
  );
  for (const side of [-1, 1]) {
    addBox(
      scene,
      { x: x + side * 0.27, y: 0.07, z },
      { x: 0.06, y: 0.08, z: 0.62 },
      materials.metal,
      colliders,
      false,
    );
  }
}

function addSafetyCage(scene: THREE.Scene, colliders: CollisionBox[], materials: Materials): void {
  const minX = -5.55;
  const maxX = -2.05;
  const minZ = -16.7;
  const maxZ = -12.1;
  const height = 2.55;
  const wireMaterial = new THREE.LineBasicMaterial({ color: 0x4c5a59, transparent: true, opacity: 0.72 });
  addWirePanel(scene, colliders, wireMaterial, minX, maxX, minZ, true, height);
  addWirePanel(scene, colliders, wireMaterial, minX, maxX, maxZ, true, height);
  addWirePanel(scene, colliders, wireMaterial, minZ, maxZ, minX, false, height);
  addWirePanel(scene, colliders, wireMaterial, minZ, maxZ, maxX, false, height);

  for (const x of [minX, maxX]) {
    for (const z of [minZ, maxZ]) {
      addBox(
        scene,
        { x, y: height / 2, z },
        { x: 0.12, y: height, z: 0.12 },
        materials.metal,
        colliders,
      );
    }
  }
  addBox(scene, { x: (minX + maxX) / 2, y: height, z: (minZ + maxZ) / 2 }, { x: maxX - minX, y: 0.11, z: 0.11 }, materials.metal, colliders, false);
  addBox(scene, { x: (minX + maxX) / 2, y: height, z: (minZ + maxZ) / 2 }, { x: 0.11, y: 0.11, z: maxZ - minZ }, materials.metal, colliders, false);
}

function addWirePanel(
  scene: THREE.Scene,
  colliders: CollisionBox[],
  material: THREE.LineBasicMaterial,
  start: number,
  end: number,
  fixed: number,
  horizontalAlongX: boolean,
  height: number,
): void {
  const vertices: number[] = [];
  const spacing = 0.23;
  const emit = (a: THREE.Vector3, b: THREE.Vector3): void => {
    vertices.push(a.x, a.y, a.z, b.x, b.y, b.z);
  };
  for (let position = start; position <= end + 0.001; position += spacing) {
    if (horizontalAlongX) {
      emit(new THREE.Vector3(position, 0.06, fixed), new THREE.Vector3(position, height, fixed));
    } else {
      emit(new THREE.Vector3(fixed, 0.06, position), new THREE.Vector3(fixed, height, position));
    }
  }
  for (let y = 0.25; y < height; y += 0.23) {
    if (horizontalAlongX) {
      emit(new THREE.Vector3(start, y, fixed), new THREE.Vector3(end, y, fixed));
    } else {
      emit(new THREE.Vector3(fixed, y, start), new THREE.Vector3(fixed, y, end));
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  scene.add(new THREE.LineSegments(geometry, material));
  colliders.push(horizontalAlongX
    ? { minX: start, maxX: end, minY: 0, maxY: height, minZ: fixed - 0.04, maxZ: fixed + 0.04 }
    : { minX: fixed - 0.04, maxX: fixed + 0.04, minY: 0, maxY: height, minZ: start, maxZ: end });
}

function addQuadrotorModel(
  scene: THREE.Scene,
  materials: Materials,
  x: number,
  y: number,
  z: number,
): void {
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.32), materials.dark);
  body.position.set(x, y, z);
  body.castShadow = true;
  scene.add(body);
  for (const rotation of [-Math.PI / 4, Math.PI / 4]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.07, 0.08), materials.metal);
    arm.position.set(x, y + 0.02, z);
    arm.rotation.y = rotation;
    scene.add(arm);
  }
  for (const dx of [-0.48, 0.48]) {
    for (const dz of [-0.48, 0.48]) {
      const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.12, 12), materials.dark);
      motor.position.set(x + dx, y + 0.08, z + dz);
      scene.add(motor);
      const propeller = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.025, 0.07), materials.metal);
      propeller.position.set(x + dx, y + 0.15, z + dz);
      scene.add(propeller);
    }
  }
  const safetyRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.78, 0.025, 6, 32),
    materials.metal,
  );
  safetyRing.rotation.x = Math.PI / 2;
  safetyRing.position.set(x, y + 0.03, z);
  scene.add(safetyRing);
}

function addLabWhiteboard(
  scene: THREE.Scene,
  materials: Materials,
  x: number,
  z: number,
): void {
  const boardWidth = 5.1;
  const boardHeight = 1.35;
  addBox(
    scene,
    { x, y: 2.02, z },
    { x: boardWidth + 0.22, y: boardHeight + 0.2, z: 0.09 },
    materials.metal,
    [],
    false,
  );
  const boardTexture = createLabDiagramTexture();
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(boardWidth, boardHeight),
    new THREE.MeshStandardMaterial({ map: boardTexture, roughness: 0.45 }),
  );
  board.position.set(x, 2.02, z + 0.052);
  scene.add(board);
  addBox(
    scene,
    { x, y: 1.24, z: z + 0.12 },
    { x: 1.5, y: 0.05, z: 0.18 },
    materials.wallShade,
    [],
    false,
  );
}

function createLabDisplayTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 288;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not create a conceptual lab display.");
  context.fillStyle = "#132327";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = "rgba(120, 171, 168, 0.2)";
  context.lineWidth = 1;
  for (let x = 0; x < canvas.width; x += 32) {
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x, canvas.height);
    context.stroke();
  }
  for (let y = 0; y < canvas.height; y += 32) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(canvas.width, y);
    context.stroke();
  }
  context.fillStyle = "#6bd4c8";
  context.font = "600 17px Segoe UI, sans-serif";
  context.fillText("FLIGHT TEST  /  TELEMETRY", 22, 32);
  context.strokeStyle = "#6bd4c8";
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(24, 188);
  context.lineTo(82, 166);
  context.lineTo(142, 175);
  context.lineTo(199, 110);
  context.lineTo(255, 131);
  context.lineTo(318, 83);
  context.lineTo(382, 98);
  context.lineTo(480, 60);
  context.stroke();
  context.fillStyle = "#e6b56f";
  context.fillRect(24, 235, 190, 8);
  context.fillStyle = "#4c6a69";
  context.fillRect(24, 255, 310, 7);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createLabDiagramTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 256;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not create a conceptual lab diagram.");
  context.fillStyle = "#f4f3ec";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = "#56716c";
  context.lineWidth = 3;
  context.strokeRect(26, 28, 220, 100);
  context.strokeRect(292, 28, 180, 100);
  context.strokeRect(520, 28, 218, 100);
  context.beginPath();
  context.moveTo(246, 78);
  context.lineTo(292, 78);
  context.moveTo(472, 78);
  context.lineTo(520, 78);
  context.stroke();
  context.fillStyle = "#405c56";
  context.font = "600 24px Segoe UI, sans-serif";
  context.fillText("SENSOR", 80, 84);
  context.fillText("CONTROL", 326, 84);
  context.fillText("TEST RIG", 573, 84);
  context.strokeStyle = "#aa674b";
  context.beginPath();
  context.arc(385, 192, 34, 0, Math.PI * 2);
  context.moveTo(350, 192);
  context.lineTo(420, 192);
  context.moveTo(385, 157);
  context.lineTo(385, 227);
  context.stroke();
  context.fillStyle = "#66746d";
  context.font = "16px Segoe UI, sans-serif";
  context.fillText("CONCEPT DIAGRAM · NOT INSTITUTIONAL SIGNAGE", 22, 224);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function addRoomFurniture(
  scene: THREE.Scene,
  colliders: CollisionBox[],
  materials: Materials,
): void {
  for (const [x, z] of [[-4.6, -4.4], [4.6, -4.4], [-4.6, 4.4], [4.6, 4.4]] as const) {
    addPlanter(scene, colliders, materials, x, z);
  }
  addBench(scene, colliders, materials, -5.2, 2.5, 1.65, 0);
  addBench(scene, colliders, materials, 5.2, -2.7, 1.65, 0);

  for (const x of [-25.2, -22.8]) {
    for (const z of [-3.7, -1.3, 1.3, 3.7]) {
      addDesk(scene, colliders, materials, x, z, 1.8, 0.72, 0);
    }
  }
  addTable(scene, colliders, materials, -13, -6.2, 3.8, 1.25, 0);
  for (const [x, z] of [[-13, -3.6], [-14.7, -6.2], [-11.3, -6.2]] as const) {
    addSeat(scene, colliders, materials, x, z, 0);
  }

  for (const [x, z] of [[-3.1, 10.6], [3.1, 15.1], [-3.1, 15.1]] as const) {
    addDesk(scene, colliders, materials, x, z, 2.3, 1, 0);
  }
  for (const z of [-2.7, 2.7]) {
    addBookcase(scene, colliders, materials, 26.7, z, 0);
  }
  addTable(scene, colliders, materials, 21.8, 0, 2.8, 1.2, 0);
  addTable(scene, colliders, materials, 21.5, 9.3, 2.4, 1.1, 0);
  addSofa(scene, colliders, materials, 24.7, 11.6, 0);
  addBookcase(scene, colliders, materials, 26.5, 18.3, 0);
  addTable(scene, colliders, materials, 21.8, 20.5, 2.5, 1, 0);

  for (const z of [-15.5, -12.5, -10.3]) {
    addBookcase(scene, colliders, materials, -3.2, z, 1);
  }
  for (const [x, z] of [[-14, -2], [-11.5, 2]] as const) {
    addSofa(scene, colliders, materials, x, z, 1);
  }
  for (const [x, z] of [[-2.2, 10.6], [2.2, 15], [-2.2, 15]] as const) {
    addDesk(scene, colliders, materials, x, z, 1.9, 0.85, 1);
  }

  addTable(scene, colliders, materials, 23, 0, 3.5, 1.2, 1);
  for (const x of [20.3, 23, 25.7]) {
    addSeat(scene, colliders, materials, x, -0.9, 1);
    addSeat(scene, colliders, materials, x, 0.9, 1);
  }
  for (const x of [30.5, 35.5]) {
    for (const z of [-4.3, 0.5]) {
      addDesk(scene, colliders, materials, x, z, 2.2, 0.9, 1);
    }
  }
  addTable(scene, colliders, materials, 23, -7, 3.6, 1.2, 1);
  addSofa(scene, colliders, materials, 20.7, 8.3, 1);
  addSofa(scene, colliders, materials, 25, 9.2, 1);
  for (const x of [30.5, 35.5]) {
    addDesk(scene, colliders, materials, x, 8.2, 2.7, 1, 1);
  }
}

function addDesk(
  scene: THREE.Scene,
  colliders: CollisionBox[],
  materials: Materials,
  x: number,
  z: number,
  width: number,
  depth: number,
  level: FloorLevel,
): void {
  const floorY = level * FLOOR_HEIGHT;
  addBox(scene, { x, y: floorY + 0.82, z }, { x: width, y: 0.13, z: depth }, materials.oak, colliders);
  for (const dx of [-width * 0.43, width * 0.43]) {
    for (const dz of [-depth * 0.34, depth * 0.34]) {
      addUncollidableBox(
        scene,
        { x: x + dx, y: floorY + 0.39, z: z + dz },
        { x: 0.11, y: 0.78, z: 0.11 },
        materials.dark,
      );
    }
  }
  const book = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.04, 0.23),
    materials.gold,
  );
  book.position.set(x - width * 0.2, floorY + 0.91, z);
  scene.add(book);
}

function addTable(
  scene: THREE.Scene,
  colliders: CollisionBox[],
  materials: Materials,
  x: number,
  z: number,
  width: number,
  depth: number,
  level: FloorLevel,
): void {
  const floorY = level * FLOOR_HEIGHT;
  addBox(scene, { x, y: floorY + 0.78, z }, { x: width, y: 0.12, z: depth }, materials.oakLight, colliders);
  for (const dx of [-width * 0.38, width * 0.38]) {
    for (const dz of [-depth * 0.28, depth * 0.28]) {
      addUncollidableBox(
        scene,
        { x: x + dx, y: floorY + 0.37, z: z + dz },
        { x: 0.1, y: 0.74, z: 0.1 },
        materials.dark,
      );
    }
  }
}

function addSeat(
  scene: THREE.Scene,
  colliders: CollisionBox[],
  materials: Materials,
  x: number,
  z: number,
  level: FloorLevel,
): void {
  const floorY = level * FLOOR_HEIGHT;
  addBox(scene, { x, y: floorY + 0.48, z }, { x: 0.72, y: 0.12, z: 0.68 }, materials.seat, colliders);
  addUncollidableBox(
    scene,
    { x, y: floorY + 0.83, z: z - 0.27 },
    { x: 0.72, y: 0.62, z: 0.1 },
    materials.seat,
  );
}

function addBench(
  scene: THREE.Scene,
  colliders: CollisionBox[],
  materials: Materials,
  x: number,
  z: number,
  length: number,
  level: FloorLevel,
): void {
  const floorY = level * FLOOR_HEIGHT;
  addBox(scene, { x, y: floorY + 0.53, z }, { x: length, y: 0.16, z: 0.55 }, materials.oak, colliders);
  addUncollidableBox(
    scene,
    { x, y: floorY + 0.88, z: z - 0.23 },
    { x: length, y: 0.62, z: 0.12 },
    materials.oak,
  );
}

function addBookcase(
  scene: THREE.Scene,
  colliders: CollisionBox[],
  materials: Materials,
  x: number,
  z: number,
  level: FloorLevel,
): void {
  const floorY = level * FLOOR_HEIGHT;
  addBox(scene, { x, y: floorY + 1.15, z }, { x: 2.25, y: 2.3, z: 0.48 }, materials.oak, colliders);
  for (let i = 0; i < 4; i += 1) {
    const shelf = new THREE.Mesh(
      new THREE.BoxGeometry(2.12, 0.055, 0.5),
      materials.oakLight,
    );
    shelf.position.set(x, floorY + 0.35 + i * 0.51, z + 0.015);
    scene.add(shelf);
  }
  for (let i = 0; i < 5; i += 1) {
    const book = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.34, 0.34),
      new THREE.MeshStandardMaterial({
        color: [0x788276, 0xc39c6d, 0x627c82, 0xa46751, 0xd4c19b][i],
        roughness: 0.84,
      }),
    );
    book.position.set(x - 0.78 + i * 0.37, floorY + 0.55, z + 0.04);
    scene.add(book);
  }
}

function addSofa(
  scene: THREE.Scene,
  colliders: CollisionBox[],
  materials: Materials,
  x: number,
  z: number,
  level: FloorLevel,
): void {
  const floorY = level * FLOOR_HEIGHT;
  addBox(scene, { x, y: floorY + 0.42, z }, { x: 2.35, y: 0.62, z: 0.95 }, materials.fabric, colliders);
  addUncollidableBox(
    scene,
    { x, y: floorY + 0.91, z: z - 0.36 },
    { x: 2.35, y: 0.55, z: 0.24 },
    materials.fabric,
  );
  for (const dx of [-0.88, 0.88]) {
    addUncollidableBox(
      scene,
      { x: x + dx, y: floorY + 0.65, z: z + 0.02 },
      { x: 0.28, y: 0.7, z: 0.9 },
      materials.oak,
    );
  }
}

function addPlanter(
  scene: THREE.Scene,
  colliders: CollisionBox[],
  materials: Materials,
  x: number,
  z: number,
): void {
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.54, 0.66, 0.72, 8),
    materials.oakLight,
  );
  pot.position.set(x, 0.36, z);
  pot.castShadow = true;
  scene.add(pot);
  colliders.push({
    minX: x - 0.58,
    maxX: x + 0.58,
    minY: 0,
    maxY: 3.2,
    minZ: z - 0.58,
    maxZ: z + 0.58,
  });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 1.4, 7), materials.oak);
  trunk.position.set(x, 1.36, z);
  trunk.castShadow = true;
  scene.add(trunk);
  for (let i = 0; i < 7; i += 1) {
    const angle = (i / 7) * Math.PI * 2;
    const leaf = new THREE.Mesh(
      new THREE.SphereGeometry(0.47, 8, 6),
      i % 2 === 0 ? materials.green : materials.leafLight,
    );
    leaf.scale.set(0.78, 1.3, 0.8);
    leaf.position.set(x + Math.cos(angle) * 0.48, 1.9 + (i % 3) * 0.18, z + Math.sin(angle) * 0.48);
    leaf.castShadow = true;
    scene.add(leaf);
  }
}

function addRoomSigns(scene: THREE.Scene): void {
  for (const room of ROOMS) {
    if (room.kind === "gallery" || room.kind === "stair" || room.kind === "corridor") continue;
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 128;
    const context = canvas.getContext("2d");
    if (!context) continue;
    context.fillStyle = "rgba(33, 48, 45, 0.94)";
    context.roundRect(4, 4, 504, 120, 18);
    context.fill();
    context.fillStyle = "#e7d0aa";
    context.fillRect(22, 26, 4, 76);
    context.fillStyle = "#f4f0e5";
    context.font = "600 34px 'Segoe UI', sans-serif";
    context.textBaseline = "middle";
    context.fillText(room.label.toUpperCase(), 44, 54, 438);
    context.fillStyle = "#b5c2b9";
    context.font = "500 18px 'Segoe UI', sans-serif";
    context.fillText(`CONCEPT SPACE  ·  LEVEL ${room.level === 0 ? "G" : "1"}`, 44, 91);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }),
    );
    sprite.scale.set(3.25, 0.82, 1);
    sprite.position.set(room.x, room.level * FLOOR_HEIGHT + 2.62, room.z + room.depth / 2 - 0.5);
    sprite.renderOrder = 2;
    scene.add(sprite);
  }
}

function addBox(
  scene: THREE.Scene,
  center: { x: number; y: number; z: number },
  size: { x: number; y: number; z: number },
  material: THREE.Material,
  colliders: CollisionBox[],
  collision = true,
): void {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(size.x, size.y, size.z), material);
  mesh.position.set(center.x, center.y, center.z);
  mesh.castShadow = size.y > 0.2;
  mesh.receiveShadow = true;
  scene.add(mesh);
  if (collision) {
    colliders.push({
      minX: center.x - size.x / 2,
      maxX: center.x + size.x / 2,
      minY: center.y - size.y / 2,
      maxY: center.y + size.y / 2,
      minZ: center.z - size.z / 2,
      maxZ: center.z + size.z / 2,
    });
  }
}

function addUncollidableBox(
  scene: THREE.Scene,
  center: { x: number; y: number; z: number },
  size: { x: number; y: number; z: number },
  material: THREE.Material,
): void {
  addBox(scene, center, size, material, [], false);
}
