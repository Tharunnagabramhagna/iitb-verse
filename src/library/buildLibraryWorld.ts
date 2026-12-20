import * as THREE from "three";

export interface LibraryBlocker {
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
  readonly minZ: number;
  readonly maxZ: number;
}

export interface LibraryWorld {
  readonly scene: THREE.Scene;
  readonly blockers: readonly LibraryBlocker[];
}

const HALF_WIDTH = 12;
const HALF_DEPTH = 9.5;
const CEILING_HEIGHT = 3.45;
const RAMP = {
  minX: -8.1,
  maxX: -4.1,
  minZ: -7.8,
  maxZ: -4.2,
  lowY: 0,
  highY: 0.58,
} as const;
const LANDING = {
  minX: -9.2,
  maxX: -3,
  minZ: -9,
  maxZ: -7.75,
  y: 0.58,
} as const;

const palette = {
  wall: new THREE.MeshStandardMaterial({ color: 0xe9e6dd, roughness: 0.92 }),
  wallTrim: new THREE.MeshStandardMaterial({ color: 0xc9c5ba, roughness: 0.88 }),
  floor: new THREE.MeshStandardMaterial({ color: 0xd7d1c5, roughness: 0.32, metalness: 0.03 }),
  ceiling: new THREE.MeshStandardMaterial({ color: 0xf0eee7, roughness: 0.95 }),
  glass: new THREE.MeshPhysicalMaterial({
    color: 0x9fc3c5,
    roughness: 0.18,
    metalness: 0.04,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
  }),
  darkGlass: new THREE.MeshStandardMaterial({ color: 0x637b7c, roughness: 0.48 }),
  metal: new THREE.MeshStandardMaterial({ color: 0x69716e, metalness: 0.58, roughness: 0.4 }),
  teal: new THREE.MeshStandardMaterial({ color: 0x35565a, roughness: 0.92 }),
  tealLight: new THREE.MeshStandardMaterial({ color: 0x506f70, roughness: 0.92 }),
  red: new THREE.MeshStandardMaterial({ color: 0xa64045, roughness: 0.88 }),
  table: new THREE.MeshStandardMaterial({ color: 0xf2eee3, roughness: 0.48 }),
  oak: new THREE.MeshStandardMaterial({ color: 0x98724f, roughness: 0.82 }),
  shelf: new THREE.MeshStandardMaterial({ color: 0xd8d2c3, roughness: 0.86 }),
  book: [
    new THREE.MeshStandardMaterial({ color: 0x9e5948, roughness: 0.9 }),
    new THREE.MeshStandardMaterial({ color: 0x657d77, roughness: 0.9 }),
    new THREE.MeshStandardMaterial({ color: 0xc4a36f, roughness: 0.9 }),
    new THREE.MeshStandardMaterial({ color: 0x697b90, roughness: 0.9 }),
  ],
};

export function buildLibraryWorld(): LibraryWorld {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xd8d9d4);
  scene.fog = new THREE.Fog(0xd8d9d4, 33, 64);
  const blockers: LibraryBlocker[] = [];

  scene.add(new THREE.HemisphereLight(0xf4f2e8, 0x73746d, 2.35));
  const keyLight = new THREE.DirectionalLight(0xffefd7, 2.2);
  keyLight.position.set(-5, 11, 6);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.left = -15;
  keyLight.shadow.camera.right = 15;
  keyLight.shadow.camera.top = 13;
  keyLight.shadow.camera.bottom = -13;
  scene.add(keyLight);

  addBox(scene, blockers, { x: 0, y: -0.12, z: 0 }, { x: HALF_WIDTH * 2, y: 0.24, z: HALF_DEPTH * 2 }, palette.floor, false);
  addBox(scene, blockers, { x: 0, y: CEILING_HEIGHT, z: 0 }, { x: HALF_WIDTH * 2, y: 0.2, z: HALF_DEPTH * 2 }, palette.ceiling, false);

  addBoundaries(scene, blockers);
  addWindows(scene);
  addCeilingLights(scene);
  addLandingAndSteps(scene, blockers);
  addCurvedDisplayCounter(scene, blockers);
  addWindowStools(scene, blockers);
  addLoungeFurniture(scene, blockers);
  addSmallDetails(scene);

  return { scene, blockers };
}

function addBoundaries(scene: THREE.Scene, blockers: LibraryBlocker[]): void {
  const wallHeight = CEILING_HEIGHT;
  const wallCenterY = wallHeight / 2;
  addBox(scene, blockers, { x: 0, y: wallCenterY, z: -HALF_DEPTH }, { x: HALF_WIDTH * 2, y: wallHeight, z: 0.28 }, palette.wall);
  addBox(scene, blockers, { x: 0, y: wallCenterY, z: HALF_DEPTH }, { x: HALF_WIDTH * 2, y: wallHeight, z: 0.28 }, palette.wall);
  addWindowWall(scene, blockers, -1);
  addWindowWall(scene, blockers, 1);

  for (const x of [-1.4, 1.4]) {
    addBox(scene, blockers, { x, y: 1.34, z: -HALF_DEPTH + 0.13 }, { x: 1.2, y: 2.35, z: 0.04 }, palette.oak, false);
    addBox(scene, blockers, { x, y: 1.34, z: -HALF_DEPTH + 0.09 }, { x: 0.08, y: 2.45, z: 0.08 }, palette.metal, false);
    addBox(scene, blockers, { x: x + (x < 0 ? 0.32 : -0.32), y: 1.34, z: -HALF_DEPTH + 0.04 }, { x: 0.035, y: 0.15, z: 0.025 }, palette.metal, false);
  }

  addBox(scene, blockers, { x: 0, y: 0.08, z: -HALF_DEPTH + 0.13 }, { x: 6.5, y: 0.16, z: 0.07 }, palette.wallTrim, false);
  addBox(scene, blockers, { x: 0, y: 3.15, z: -HALF_DEPTH + 0.13 }, { x: 6.5, y: 0.12, z: 0.07 }, palette.wallTrim, false);

}

function addWindowWall(scene: THREE.Scene, blockers: LibraryBlocker[], side: -1 | 1): void {
  const sillHeight = 1.25;
  const windowHead = 2.83;
  const positions = [-7.3, -4.5, -1.7, 1.1, 3.9, 6.7];
  const wallX = side * HALF_WIDTH;
  const wallDepth = 0.28;
  addBox(scene, blockers, { x: wallX, y: sillHeight / 2, z: 0 }, { x: wallDepth, y: sillHeight, z: HALF_DEPTH * 2 }, palette.wall);
  addBox(
    scene,
    blockers,
    { x: wallX, y: (windowHead + CEILING_HEIGHT) / 2, z: 0 },
    { x: wallDepth, y: CEILING_HEIGHT - windowHead, z: HALF_DEPTH * 2 },
    palette.wall,
  );

  let cursor = -HALF_DEPTH;
  for (const z of positions) {
    const start = z - 0.575;
    if (start > cursor) {
      addWallPier(scene, blockers, wallX, cursor, start, sillHeight, windowHead, wallDepth);
    }
    cursor = z + 0.575;
  }
  if (cursor < HALF_DEPTH) {
    addWallPier(scene, blockers, wallX, cursor, HALF_DEPTH, sillHeight, windowHead, wallDepth);
  }
}

function addWallPier(
  scene: THREE.Scene,
  blockers: LibraryBlocker[],
  x: number,
  minZ: number,
  maxZ: number,
  bottom: number,
  top: number,
  depth: number,
): void {
  addBox(
    scene,
    blockers,
    { x, y: (bottom + top) / 2, z: (minZ + maxZ) / 2 },
    { x: depth, y: top - bottom, z: maxZ - minZ },
    palette.wall,
  );
}

function addWindows(scene: THREE.Scene): void {
  const paneXOffset = HALF_WIDTH - 0.13;
  const positions = [-7.3, -4.5, -1.7, 1.1, 3.9, 6.7];
  for (const side of [-1, 1] as const) {
    for (const z of positions) {
      const x = side * paneXOffset;
      addBox(scene, [], { x, y: 2.05, z }, { x: 0.035, y: 1.55, z: 1.15 }, palette.glass, false);
      for (const y of [1.25, 2.83]) {
        addBox(scene, [], { x: x - side * 0.04, y, z }, { x: 0.09, y: 0.07, z: 1.22 }, palette.wallTrim, false);
      }
      for (const mullionZ of [z - 0.575, z + 0.575]) {
        addBox(scene, [], { x: x - side * 0.04, y: 2.05, z: mullionZ }, { x: 0.09, y: 1.65, z: 0.07 }, palette.wallTrim, false);
      }

      const deskX = side * 13.15;
      addBox(scene, [], { x: deskX, y: 1.04, z }, { x: 1.05, y: 0.09, z: 0.78 }, palette.table, false);
      addBox(scene, [], { x: side * 12.45, y: 0.53, z }, { x: 0.7, y: 0.12, z: 0.62 }, palette.teal, false);
      addBox(scene, [], { x: side * 12.45, y: 0.93, z: z - 0.22 }, { x: 0.68, y: 0.66, z: 0.1 }, palette.teal, false);
    }
  }
}

function addCeilingLights(scene: THREE.Scene): void {
  const lightMaterial = new THREE.MeshStandardMaterial({
    color: 0xfff9e9,
    emissive: 0xf2e5c4,
    emissiveIntensity: 1.25,
    roughness: 0.5,
  });
  for (const x of [-8, -4, 0, 4, 8]) {
    for (const z of [-6.5, -2.2, 2.2, 6.5]) {
      addBox(scene, [], { x, y: CEILING_HEIGHT - 0.12, z }, { x: 1.15, y: 0.025, z: 0.46 }, lightMaterial, false);
      const light = new THREE.PointLight(0xffedcf, 5, 8, 2);
      light.position.set(x, CEILING_HEIGHT - 0.28, z);
      scene.add(light);
    }
  }
}

function addLandingAndSteps(scene: THREE.Scene, blockers: LibraryBlocker[]): void {
  addBox(
    scene,
    blockers,
    { x: (LANDING.minX + LANDING.maxX) / 2, y: LANDING.y - 0.08, z: (LANDING.minZ + LANDING.maxZ) / 2 },
    { x: LANDING.maxX - LANDING.minX, y: 0.16, z: LANDING.maxZ - LANDING.minZ },
    palette.floor,
    false,
  );

  const count = 7;
  const stepDepth = (RAMP.maxZ - RAMP.minZ) / count;
  for (let index = 0; index < count; index += 1) {
    const progress = (index + 1) / count;
    const z = RAMP.maxZ - stepDepth * (index + 0.5);
    const y = RAMP.lowY + progress * (RAMP.highY - RAMP.lowY);
    addBox(scene, blockers, { x: (RAMP.minX + RAMP.maxX) / 2, y: y - 0.055, z }, { x: RAMP.maxX - RAMP.minX, y: 0.11, z: stepDepth + 0.035 }, palette.oak, false);
    if (index < count - 1) {
      addBox(scene, blockers, { x: (RAMP.minX + RAMP.maxX) / 2, y: y / 2, z: RAMP.maxZ - stepDepth * (index + 1) }, { x: RAMP.maxX - RAMP.minX, y, z: 0.09 }, palette.wallTrim, false);
    }
  }

  for (const x of [RAMP.minX - 0.18, RAMP.maxX + 0.18]) {
    addBox(scene, blockers, { x, y: 0.58, z: (RAMP.minZ + RAMP.maxZ) / 2 }, { x: 0.12, y: 1.18, z: RAMP.maxZ - RAMP.minZ }, palette.metal);
  }
  for (const x of [LANDING.minX + 0.15, LANDING.maxX - 0.15]) {
    addBox(scene, blockers, { x, y: 0.46, z: LANDING.minZ + 0.18 }, { x: 0.12, y: 0.92, z: 0.12 }, palette.metal);
  }
}

function addCurvedDisplayCounter(scene: THREE.Scene, blockers: LibraryBlocker[]): void {
  const centerX = 4.0;
  const centerZ = -2.0;
  const radius = 3.15;
  const segmentCount = 15;
  for (let index = 0; index < segmentCount; index += 1) {
    const angle = Math.PI + ((Math.PI * index) / (segmentCount - 1));
    const x = centerX + Math.cos(angle) * radius;
    const z = centerZ + Math.sin(angle) * radius;
    const rotation = Math.PI / 2 - angle;
    addRotatedBox(scene, blockers, { x, y: 0.52, z }, { x: 0.64, y: 0.9, z: 0.42 }, palette.shelf, rotation);
    addRotatedBox(scene, blockers, { x, y: 1.02, z }, { x: 0.7, y: 0.12, z: 0.52 }, palette.table, rotation);
    addRotatedBox(scene, blockers, { x, y: 0.19, z }, { x: 0.62, y: 0.06, z: 0.44 }, palette.oak, rotation, false);

    if (index % 2 === 0) {
      const bookHeight = 0.22 + (index % 3) * 0.055;
      addRotatedBox(
        scene,
        blockers,
        { x: x + Math.cos(angle) * 0.04, y: 0.62 + bookHeight / 2, z: z + Math.sin(angle) * 0.04 },
        { x: 0.13, y: bookHeight, z: 0.2 },
        palette.book[index % palette.book.length],
        rotation,
        false,
      );
    }
  }
}

function addWindowStools(scene: THREE.Scene, blockers: LibraryBlocker[]): void {
  for (const side of [-1, 1]) {
    for (const z of [-6.6, -2.8, 1.2, 5.2]) {
      const x = side * 9.9;
      addBox(scene, blockers, { x, y: 0.04, z }, { x: 0.12, y: 0.08, z: 0.12 }, palette.metal, false);
      const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.42, 0.14, 20), palette.teal);
      seat.position.set(x, 0.48, z);
      seat.castShadow = true;
      seat.receiveShadow = true;
      scene.add(seat);
      blockers.push({ minX: x - 0.42, maxX: x + 0.42, minY: 0, maxY: 0.58, minZ: z - 0.42, maxZ: z + 0.42 });
      addBox(scene, blockers, { x, y: 0.27, z }, { x: 0.12, y: 0.42, z: 0.12 }, palette.metal, false);
      addTable(scene, blockers, x + side * -1.0, z, 0.8, 0.55);
    }
  }
}

function addLoungeFurniture(scene: THREE.Scene, blockers: LibraryBlocker[]): void {
  addSofa(scene, blockers, -4.3, 5.9, 0.1);
  addSofa(scene, blockers, 5.8, 7.1, -0.12);
  addTable(scene, blockers, -1.2, 6.6, 2.6, 1.1);

  addTable(scene, blockers, 5.9, 2.15, 2.2, 1.25);
  for (const [x, z, turn] of [
    [4.35, 2.15, -Math.PI / 2],
    [7.45, 2.15, Math.PI / 2],
    [5.9, 0.65, 0],
    [5.9, 3.65, Math.PI],
  ] as const) {
    addArmchair(scene, blockers, x, z, turn);
  }
}

function addSofa(scene: THREE.Scene, blockers: LibraryBlocker[], x: number, z: number, rotation: number): void {
  addRotatedBox(scene, blockers, { x, y: 0.43, z }, { x: 2.65, y: 0.46, z: 0.96 }, palette.teal, rotation);
  addRotatedBox(scene, blockers, { x, y: 0.88, z: z - 0.37 }, { x: 2.65, y: 0.83, z: 0.25 }, palette.tealLight, rotation);
  for (const side of [-1, 1]) {
    const armX = x + Math.cos(rotation) * side * 1.2;
    const armZ = z - Math.sin(rotation) * side * 1.2;
    addRotatedBox(scene, blockers, { x: armX, y: 0.67, z: armZ }, { x: 0.25, y: 0.72, z: 0.96 }, palette.teal, rotation);
  }
}

function addArmchair(scene: THREE.Scene, blockers: LibraryBlocker[], x: number, z: number, rotation: number): void {
  addRotatedBox(scene, blockers, { x, y: 0.42, z }, { x: 0.96, y: 0.26, z: 0.88 }, palette.red, rotation);
  addRotatedBox(scene, blockers, { x, y: 0.89, z: z - 0.3 }, { x: 0.94, y: 0.98, z: 0.23 }, palette.red, rotation);
  for (const side of [-1, 1]) {
    const armX = x + Math.cos(rotation) * side * 0.48;
    const armZ = z - Math.sin(rotation) * side * 0.48;
    addRotatedBox(scene, blockers, { x: armX, y: 0.65, z: armZ }, { x: 0.16, y: 0.47, z: 0.86 }, palette.red, rotation);
  }
  addTable(scene, blockers, x, z + Math.cos(rotation) * 0.28, 0.5, 0.46);
}

function addTable(scene: THREE.Scene, blockers: LibraryBlocker[], x: number, z: number, width: number, depth: number): void {
  addBox(scene, blockers, { x, y: 0.76, z }, { x: width, y: 0.12, z: depth }, palette.table);
  for (const dx of [-width * 0.38, width * 0.38]) {
    for (const dz of [-depth * 0.28, depth * 0.28]) {
      addBox(scene, blockers, { x: x + dx, y: 0.37, z: z + dz }, { x: 0.08, y: 0.72, z: 0.08 }, palette.metal, false);
    }
  }
}

function addSmallDetails(scene: THREE.Scene): void {
  const floorInlay = new THREE.Mesh(
    new THREE.CircleGeometry(4.1, 64),
    new THREE.MeshStandardMaterial({ color: 0xb68b53, roughness: 0.42, metalness: 0.04 }),
  );
  floorInlay.rotation.x = -Math.PI / 2;
  floorInlay.position.set(1.7, 0.005, 3.1);
  scene.add(floorInlay);

  const inset = new THREE.Mesh(
    new THREE.CircleGeometry(3.55, 64),
    palette.floor,
  );
  inset.rotation.x = -Math.PI / 2;
  inset.position.set(1.7, 0.012, 3.1);
  scene.add(inset);

  for (const x of [-8.5, 8.5]) {
    const fan = new THREE.Mesh(new THREE.CircleGeometry(0.22, 24), palette.metal);
    fan.position.set(x, 2.25, -9.32);
    scene.add(fan);
  }
}

function addRotatedBox(
  scene: THREE.Scene,
  blockers: LibraryBlocker[],
  center: { x: number; y: number; z: number },
  size: { x: number; y: number; z: number },
  material: THREE.Material,
  rotation: number,
  collidable = true,
): void {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(size.x, size.y, size.z), material);
  mesh.position.set(center.x, center.y, center.z);
  mesh.rotation.y = rotation;
  mesh.castShadow = size.y > 0.15;
  mesh.receiveShadow = true;
  scene.add(mesh);

  if (collidable) {
    const halfWidth = Math.abs(Math.cos(rotation)) * size.x / 2 + Math.abs(Math.sin(rotation)) * size.z / 2;
    const halfDepth = Math.abs(Math.sin(rotation)) * size.x / 2 + Math.abs(Math.cos(rotation)) * size.z / 2;
    blockers.push({
      minX: center.x - halfWidth,
      maxX: center.x + halfWidth,
      minY: center.y - size.y / 2,
      maxY: center.y + size.y / 2,
      minZ: center.z - halfDepth,
      maxZ: center.z + halfDepth,
    });
  }
}

function addBox(
  scene: THREE.Scene,
  blockers: LibraryBlocker[],
  center: { x: number; y: number; z: number },
  size: { x: number; y: number; z: number },
  material: THREE.Material,
  collidable = true,
): void {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(size.x, size.y, size.z), material);
  mesh.position.set(center.x, center.y, center.z);
  mesh.castShadow = size.y > 0.15;
  mesh.receiveShadow = true;
  scene.add(mesh);
  if (collidable) {
    blockers.push({
      minX: center.x - size.x / 2,
      maxX: center.x + size.x / 2,
      minY: center.y - size.y / 2,
      maxY: center.y + size.y / 2,
      minZ: center.z - size.z / 2,
      maxZ: center.z + size.z / 2,
    });
  }
}

export function libraryFloorHeight(x: number, z: number): number {
  if (x >= LANDING.minX && x <= LANDING.maxX && z >= LANDING.minZ && z <= LANDING.maxZ) {
    return LANDING.y;
  }
  if (x >= RAMP.minX && x <= RAMP.maxX && z >= RAMP.minZ && z <= RAMP.maxZ) {
    const progress = (RAMP.maxZ - z) / (RAMP.maxZ - RAMP.minZ);
    return RAMP.lowY + progress * (RAMP.highY - RAMP.lowY);
  }
  return 0;
}

export function isLibraryRamp(x: number, z: number): boolean {
  return x >= RAMP.minX && x <= RAMP.maxX && z >= RAMP.minZ && z <= RAMP.maxZ;
}

export function isLibraryLanding(x: number, z: number): boolean {
  return x >= LANDING.minX && x <= LANDING.maxX && z >= LANDING.minZ && z <= LANDING.maxZ;
}

export const LIBRARY_BOUNDS = {
  minX: -11.45,
  maxX: 11.45,
  minZ: -9.05,
  maxZ: 9.05,
} as const;

export const LIBRARY_START = { x: 0, z: 8.3, yaw: 0 } as const;
