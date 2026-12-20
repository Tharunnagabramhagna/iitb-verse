import * as THREE from "three";
import {
  isInsideStairZone,
  roomAt,
  roomBounds,
  ROOMS,
  stairHeightAt,
  START_POSITION,
  STAIR_ZONE,
  type FloorLevel,
  type RoomDefinition,
} from "../world/rooms";
import type { CollisionBox } from "../scene/buildWorld";

export interface PlayerState {
  readonly x: number;
  readonly z: number;
  readonly level: FloorLevel;
  readonly feetY: number;
  readonly room: RoomDefinition;
  readonly pointerLocked: boolean;
}

export interface PlayerControllerOptions {
  readonly camera: THREE.PerspectiveCamera;
  readonly pointerTarget: HTMLElement;
  readonly colliders: readonly CollisionBox[];
  readonly onChange: (state: PlayerState) => void;
}

const PLAYER_RADIUS = 0.34;
const PLAYER_HEIGHT = 1.68;
const WALK_SPEED = 4.25;
const SPRINT_SPEED = 7.1;
const STEP_SIZE = 0.16;
const SUPPORT_PROBE = PLAYER_RADIUS * 0.84;

export class PlayerController {
  private readonly camera: THREE.PerspectiveCamera;
  private readonly pointerTarget: HTMLElement;
  private readonly colliders: readonly CollisionBox[];
  private readonly onChange: (state: PlayerState) => void;
  private readonly pressed = new Set<string>();
  private x: number = START_POSITION.x;
  private z: number = START_POSITION.z;
  private yaw: number = START_POSITION.yaw;
  private pitch = -0.08;
  private level: FloorLevel = 0;
  private pointerLocked = false;
  private lastReportedRoom = "";
  private lastReportTime = 0;

  constructor(options: PlayerControllerOptions) {
    this.camera = options.camera;
    this.pointerTarget = options.pointerTarget;
    this.colliders = options.colliders;
    this.onChange = options.onChange;
    this.camera.rotation.order = "YXZ";

    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);
    window.addEventListener("blur", this.clearKeys);
    document.addEventListener("pointerlockchange", this.handlePointerLockChange);
    document.addEventListener("pointerlockerror", this.handlePointerLockError);
    document.addEventListener("mousemove", this.handleMouseMove);
    this.pointerTarget.addEventListener("click", this.handleCanvasClick);
    this.updateCamera();
    this.emitState(true);
  }

  update(deltaSeconds: number, elapsedSeconds: number): void {
    const forwardInput = this.axis("KeyW", "ArrowUp") - this.axis("KeyS", "ArrowDown");
    const rightInput = this.axis("KeyD", "ArrowRight") - this.axis("KeyA", "ArrowLeft");
    const inputLength = Math.hypot(forwardInput, rightInput);

    if (inputLength > 0) {
      const speed = this.pressed.has("ShiftLeft") || this.pressed.has("ShiftRight")
        ? SPRINT_SPEED
        : WALK_SPEED;
      const forwardX = -Math.sin(this.yaw);
      const forwardZ = -Math.cos(this.yaw);
      const rightX = Math.cos(this.yaw);
      const rightZ = -Math.sin(this.yaw);
      const scale = Math.min(deltaSeconds, 0.05) * speed / inputLength;
      const moveX = (forwardX * forwardInput + rightX * rightInput) * scale;
      const moveZ = (forwardZ * forwardInput + rightZ * rightInput) * scale;
      const pieces = Math.max(1, Math.ceil(Math.hypot(moveX, moveZ) / STEP_SIZE));
      const stepX = moveX / pieces;
      const stepZ = moveZ / pieces;

      for (let i = 0; i < pieces; i += 1) {
        this.tryMove(stepX, 0);
        this.tryMove(0, stepZ);
      }
    }

    this.updateCamera();
    const currentRoom = this.currentRoom();
    const key = `${currentRoom.id}:${this.level}`;
    if (key !== this.lastReportedRoom || elapsedSeconds - this.lastReportTime > 0.12) {
      this.lastReportedRoom = key;
      this.lastReportTime = elapsedSeconds;
      this.emitState(false);
    }
  }

  requestLook(): void {
    if (document.pointerLockElement === this.pointerTarget) return;
    try {
      const result = this.pointerTarget.requestPointerLock();
      if (result instanceof Promise) {
        void result.catch(() => this.emitState(false));
      }
    } catch {
      this.emitState(false);
    }
  }

  reset(): void {
    this.x = START_POSITION.x;
    this.z = START_POSITION.z;
    this.level = 0;
    this.yaw = START_POSITION.yaw;
    this.pitch = -0.08;
    this.clearKeys();
    this.updateCamera();
    this.emitState(true);
  }

  dispose(): void {
    window.removeEventListener("keydown", this.handleKeyDown);
    window.removeEventListener("keyup", this.handleKeyUp);
    window.removeEventListener("blur", this.clearKeys);
    document.removeEventListener("pointerlockchange", this.handlePointerLockChange);
    document.removeEventListener("pointerlockerror", this.handlePointerLockError);
    document.removeEventListener("mousemove", this.handleMouseMove);
    this.pointerTarget.removeEventListener("click", this.handleCanvasClick);
    if (document.pointerLockElement === this.pointerTarget) document.exitPointerLock();
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (
      event.target instanceof HTMLElement &&
      (
        event.target.isContentEditable ||
        ["A", "BUTTON", "INPUT", "SELECT", "TEXTAREA"].includes(event.target.tagName)
      )
    ) {
      return;
    }
    if (event.code === "KeyR") {
      this.reset();
      return;
    }
    if (
      ["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "ShiftLeft", "ShiftRight"].includes(event.code)
    ) {
      event.preventDefault();
      this.pressed.add(event.code);
    }
  };

  private readonly handleKeyUp = (event: KeyboardEvent): void => {
    this.pressed.delete(event.code);
  };

  private readonly clearKeys = (): void => {
    this.pressed.clear();
  };

  private readonly handleMouseMove = (event: MouseEvent): void => {
    if (!this.pointerLocked) return;
    this.yaw -= event.movementX * 0.0021;
    this.pitch = THREE.MathUtils.clamp(this.pitch - event.movementY * 0.0019, -1.28, 1.28);
  };

  private readonly handlePointerLockChange = (): void => {
    this.pointerLocked = document.pointerLockElement === this.pointerTarget;
    this.emitState(false);
  };

  private readonly handlePointerLockError = (): void => {
    this.emitState(false);
  };

  private readonly handleCanvasClick = (): void => {
    if (!this.pointerLocked) this.requestLook();
  };

  private axis(positive: string, negative: string): number {
    return Number(this.pressed.has(positive)) - Number(this.pressed.has(negative));
  }

  private tryMove(dx: number, dz: number): void {
    if (dx === 0 && dz === 0) return;
    const nextX = this.x + dx;
    const nextZ = this.z + dz;
    const currentlyOnRamp = isInsideStairZone(this.x, this.z);
    const enteringRamp = isInsideStairZone(nextX, nextZ) && !currentlyOnRamp;
    if (
      this.level === 1 &&
      enteringRamp &&
      this.x < STAIR_ZONE.topX - 0.25
    ) {
      return;
    }

    let nextLevel = this.level;

    if (this.level === 0 && this.inRamp(nextX, nextZ) && nextX >= STAIR_ZONE.topX - 0.12) {
      nextLevel = 1;
    } else if (this.level === 1 && this.inRamp(nextX, nextZ) && nextX <= STAIR_ZONE.bottomX + 0.12) {
      nextLevel = 0;
    }

    if (!this.isSupported(nextX, nextZ, nextLevel)) return;
    const feetY = this.feetHeight(nextX, nextZ, nextLevel);
    if (this.intersectsCollider(nextX, nextZ, feetY)) return;
    this.x = nextX;
    this.z = nextZ;
    this.level = nextLevel;
  }

  private isSupported(x: number, z: number, level: FloorLevel): boolean {
    if (this.inRamp(x, z)) return true;
    const probes = [
      [x, z],
      [x - SUPPORT_PROBE, z],
      [x + SUPPORT_PROBE, z],
      [x, z - SUPPORT_PROBE],
      [x, z + SUPPORT_PROBE],
      [x - SUPPORT_PROBE * 0.7, z - SUPPORT_PROBE * 0.7],
      [x + SUPPORT_PROBE * 0.7, z - SUPPORT_PROBE * 0.7],
      [x - SUPPORT_PROBE * 0.7, z + SUPPORT_PROBE * 0.7],
      [x + SUPPORT_PROBE * 0.7, z + SUPPORT_PROBE * 0.7],
    ];
    return probes.every(([probeX, probeZ]) => this.isFloorAt(probeX, probeZ, level));
  }

  private isFloorAt(x: number, z: number, level: FloorLevel): boolean {
    return ROOMS.some((room) => {
      if (room.level !== level) return false;
      const bounds = roomBounds(room);
      return x >= bounds.minX && x <= bounds.maxX && z >= bounds.minZ && z <= bounds.maxZ;
    });
  }

  private inRamp(x: number, z: number): boolean {
    return isInsideStairZone(x, z);
  }

  private feetHeight(x: number, z: number, level: FloorLevel): number {
    if (isInsideStairZone(x, z)) return stairHeightAt(x);
    return level === 1 ? 5 : 0;
  }

  private intersectsCollider(x: number, z: number, feetY: number): boolean {
    const closestX = (box: CollisionBox) => Math.max(box.minX, Math.min(x, box.maxX));
    const closestZ = (box: CollisionBox) => Math.max(box.minZ, Math.min(z, box.maxZ));
    const radiusSquared = PLAYER_RADIUS * PLAYER_RADIUS;

    for (const box of this.colliders) {
      if (feetY + PLAYER_HEIGHT <= box.minY || feetY >= box.maxY) continue;
      const dx = x - closestX(box);
      const dz = z - closestZ(box);
      if (dx * dx + dz * dz < radiusSquared) return true;
    }
    return false;
  }

  private currentRoom(): RoomDefinition {
    if (isInsideStairZone(this.x, this.z)) {
      const stair = ROOMS.find((room) => room.id === "stairwell");
      if (stair) return stair;
    }
    const room = roomAt(this.x, this.z, this.level);
    if (room) return room;
    return ROOMS.find((item) => item.id === "atrium")!;
  }

  private updateCamera(): void {
    this.camera.position.set(this.x, this.feetHeight(this.x, this.z, this.level) + PLAYER_HEIGHT, this.z);
    this.camera.rotation.set(this.pitch, this.yaw, 0, "YXZ");
  }

  private getState(): PlayerState {
    return {
      x: this.x,
      z: this.z,
      level: this.level,
      feetY: this.feetHeight(this.x, this.z, this.level),
      room: this.currentRoom(),
      pointerLocked: this.pointerLocked,
    };
  }

  private emitState(force: boolean): void {
    const state = this.getState();
    if (force) this.lastReportedRoom = `${state.room.id}:${state.level}`;
    this.onChange(state);
  }
}
