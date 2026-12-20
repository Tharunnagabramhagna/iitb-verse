export type FloorLevel = 0 | 1;
export type WallSide = "north" | "east" | "south" | "west";
export type RoomKind =
  | "atrium"
  | "corridor"
  | "lecture"
  | "seminar"
  | "learning"
  | "reading"
  | "studio"
  | "commons"
  | "lab"
  | "office"
  | "gallery"
  | "stair";

export interface RoomWindow {
  readonly center: number;
  readonly width: number;
  readonly bottom: number;
  readonly height: number;
}

export interface RoomDefinition {
  readonly id: string;
  readonly label: string;
  readonly level: FloorLevel;
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
  readonly kind: RoomKind;
  readonly wallHeight?: number;
  readonly wallSides?: readonly WallSide[];
  /** Doorway centers measured from the room center along their wall. */
  readonly openings?: Partial<Record<WallSide, readonly number[]>>;
  readonly windows?: Partial<Record<WallSide, readonly RoomWindow[]>>;
}

/**
 * All names, dimensions, connections, and positions below are invented for this
 * interactive concept. They are not verified campus rooms or a surveyed plan.
 */
export const ROOMS: readonly RoomDefinition[] = [
  {
    id: "atrium",
    label: "Grand Atrium",
    level: 0,
    x: 0,
    z: 0,
    width: 16,
    depth: 16,
    kind: "atrium",
    wallHeight: 5,
    openings: { north: [0], east: [0], south: [0], west: [0] },
  },
  {
    id: "learning-lab",
    label: "Learning Lab",
    level: 0,
    x: 0,
    z: -13,
    width: 12,
    depth: 10,
    kind: "learning",
    openings: { south: [0] },
    windows: {
      east: [
        { center: -3.25, width: 2, bottom: 1.05, height: 1.75 },
        { center: 0, width: 2, bottom: 1.05, height: 1.75 },
        { center: 3.25, width: 2, bottom: 1.05, height: 1.75 },
      ],
    },
  },
  {
    id: "west-corridor",
    label: "West Commons Corridor",
    level: 0,
    x: -13,
    z: 0,
    width: 10,
    depth: 4,
    kind: "corridor",
    wallHeight: 3.5,
    openings: { east: [0], west: [0], north: [0] },
  },
  {
    id: "lecture-theatre",
    label: "Lecture Theatre",
    level: 0,
    x: -23,
    z: 0,
    width: 10,
    depth: 12,
    kind: "lecture",
    openings: { east: [0] },
  },
  {
    id: "seminar-room",
    label: "Seminar Room",
    level: 0,
    x: -13,
    z: -6,
    width: 10,
    depth: 8,
    kind: "seminar",
    openings: { south: [0] },
  },
  {
    id: "project-studio",
    label: "Project Studio",
    level: 0,
    x: 0,
    z: 13,
    width: 12,
    depth: 10,
    kind: "studio",
    openings: { north: [0] },
  },
  {
    id: "stairwell",
    label: "Atrium Stair",
    level: 0,
    x: 12,
    z: 0,
    width: 8,
    depth: 6,
    kind: "stair",
    openings: { west: [0], east: [0] },
  },
  {
    id: "reading-room",
    label: "Reading Room",
    level: 0,
    x: 22,
    z: 0,
    width: 12,
    depth: 10,
    kind: "reading",
    openings: { west: [0], south: [0] },
  },
  {
    id: "collaboration-lounge",
    label: "Collaboration Lounge",
    level: 0,
    x: 22,
    z: 10,
    width: 12,
    depth: 10,
    kind: "commons",
    openings: { north: [0], south: [0] },
  },
  {
    id: "resource-room",
    label: "Resource Room",
    level: 0,
    x: 22,
    z: 20,
    width: 12,
    depth: 10,
    kind: "learning",
    openings: { north: [0] },
  },
  {
    id: "gallery-north",
    label: "Atrium Gallery",
    level: 1,
    x: 0,
    z: -6.5,
    width: 16,
    depth: 3,
    kind: "gallery",
    wallHeight: 3.5,
    wallSides: ["north"],
    openings: { north: [0] },
  },
  {
    id: "gallery-east",
    label: "Atrium Gallery",
    level: 1,
    x: 6.5,
    z: 0,
    width: 3,
    depth: 10,
    kind: "gallery",
    wallHeight: 3.5,
    wallSides: ["east"],
    openings: { east: [1.75] },
  },
  {
    id: "gallery-south",
    label: "Atrium Gallery",
    level: 1,
    x: 0,
    z: 6.5,
    width: 16,
    depth: 3,
    kind: "gallery",
    wallHeight: 3.5,
    wallSides: ["south"],
    openings: { south: [0] },
  },
  {
    id: "gallery-west",
    label: "Atrium Gallery",
    level: 1,
    x: -6.5,
    z: 0,
    width: 3,
    depth: 10,
    kind: "gallery",
    wallHeight: 3.5,
    wallSides: ["west"],
    openings: { west: [0] },
  },
  {
    id: "upper-reading-room",
    label: "Quiet Reading Room",
    level: 1,
    x: 0,
    z: -13,
    width: 10,
    depth: 10,
    kind: "reading",
    openings: { south: [0] },
  },
  {
    id: "research-commons",
    label: "Research Commons",
    level: 1,
    x: -13,
    z: 0,
    width: 10,
    depth: 10,
    kind: "commons",
    openings: { east: [0] },
  },
  {
    id: "design-studio",
    label: "Design Studio",
    level: 1,
    x: 0,
    z: 13,
    width: 10,
    depth: 10,
    kind: "studio",
    openings: { north: [0] },
  },
  {
    id: "upper-walkway",
    label: "Upper Stair Walkway",
    level: 1,
    x: 12,
    z: 1.75,
    width: 8,
    depth: 2.5,
    kind: "corridor",
    wallHeight: 3.5,
    openings: { west: [0], east: [0] },
  },
  {
    id: "upper-landing",
    label: "Upper Landing",
    level: 1,
    x: 16,
    z: 0,
    width: 4,
    depth: 6,
    kind: "gallery",
    wallHeight: 3.5,
    wallSides: ["east", "north", "south"],
    openings: { east: [0] },
  },
  {
    id: "upper-hall",
    label: "Upper Learning Hall",
    level: 1,
    x: 23,
    z: 0,
    width: 10,
    depth: 4,
    kind: "corridor",
    wallHeight: 3.5,
    openings: { west: [0], east: [0], north: [0], south: [0] },
  },
  {
    id: "digital-library",
    label: "Digital Library",
    level: 1,
    x: 33,
    z: -2,
    width: 10,
    depth: 10,
    kind: "lab",
    openings: { west: [0], south: [0] },
  },
  {
    id: "upper-seminar",
    label: "Seminar Studio",
    level: 1,
    x: 23,
    z: -7,
    width: 10,
    depth: 10,
    kind: "seminar",
    openings: { south: [0] },
  },
  {
    id: "faculty-hub",
    label: "Faculty Commons",
    level: 1,
    x: 23,
    z: 7,
    width: 10,
    depth: 10,
    kind: "office",
    openings: { north: [0], east: [0] },
  },
  {
    id: "innovation-lab",
    label: "Innovation Lab",
    level: 1,
    x: 33,
    z: 8,
    width: 10,
    depth: 10,
    kind: "lab",
    openings: { west: [0], north: [0] },
  },
];

export const START_POSITION = { x: 0, z: 5.2, yaw: 0 } as const;
export const STAIR_ZONE = {
  minX: 8.15,
  maxX: 16.15,
  minZ: -2.85,
  maxZ: -0.15,
  bottomX: 8.25,
  topX: 15.75,
  bottomY: 0,
  topY: 5,
} as const;

export function roomBounds(room: RoomDefinition) {
  return {
    minX: room.x - room.width / 2,
    maxX: room.x + room.width / 2,
    minZ: room.z - room.depth / 2,
    maxZ: room.z + room.depth / 2,
  };
}

export function roomAt(x: number, z: number, level: FloorLevel): RoomDefinition | undefined {
  const candidates = ROOMS.filter((room) => {
    if (room.level !== level) return false;
    const bounds = roomBounds(room);
    return x >= bounds.minX && x <= bounds.maxX && z >= bounds.minZ && z <= bounds.maxZ;
  });
  return candidates.sort((a, b) => {
    const areaA = a.width * a.depth;
    const areaB = b.width * b.depth;
    return areaA - areaB;
  })[0];
}

export function isInsideStairZone(x: number, z: number): boolean {
  return (
    x >= STAIR_ZONE.minX &&
    x <= STAIR_ZONE.maxX &&
    z >= STAIR_ZONE.minZ &&
    z <= STAIR_ZONE.maxZ
  );
}

export function stairHeightAt(x: number): number {
  const progress = (x - STAIR_ZONE.bottomX) / (STAIR_ZONE.topX - STAIR_ZONE.bottomX);
  return (
    STAIR_ZONE.bottomY +
    Math.max(0, Math.min(1, progress)) * (STAIR_ZONE.topY - STAIR_ZONE.bottomY)
  );
}
