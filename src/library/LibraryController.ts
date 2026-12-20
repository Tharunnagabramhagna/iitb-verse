import * as THREE from "three";
import {
  isLibraryLanding,
  isLibraryRamp,
  LIBRARY_BOUNDS,
  LIBRARY_START,
  libraryFloorHeight,
  type LibraryBlocker,
} from "./buildLibraryWorld";

export interface LibraryPlayerState {
  readonly x: number;
  readonly z: number;
  readonly pointerLocked: boolean;
}

const PLAYER_RADIUS = 0.34;
const PLAYER_HEIGHT = 1.68;
const WALK_SPEED = 3.8;
const SPRINT_SPEED = 6;
const STEP_SIZE = 0.14;

export class LibraryController {
  private readonly camera: THREE.PerspectiveCamera;
  private readonly pointerTarget: HTMLElement;
  private readonly blockers: readonly LibraryBlocker[];
  private readonly onChange: (state: LibraryPlayerState) => void;
  private readonly pressed = new Set<string>();
  private x: number = LIBRARY_START.x;
  private z: number = LIBRARY_START.z;
  private yaw: number = LIBRARY_START.yaw;
  private pitch = -0.07;
  private pointerLocked = false;
  private lastReport = 0;

  constructor(
    camera: THREE.PerspectiveCamera,
    pointerTarget: HTMLElement,
    blockers: readonly LibraryBlocker[],
    onChange: (state: LibraryPlayerState) => void,
  ) {
    this.camera = camera;
    this.pointerTarget = pointerTarget;
    this.blockers = blockers;
    this.onChange = onChange;
    this.camera.rotation.order = "YXZ";

    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);
    window.addEventListener("blur", this.clearKeys);
    document.addEventListener("pointerlockchange", this.handlePointerLockChange);
    document.addEventListener("pointerlockerror", this.handlePointerLockError);
    document.addEventListener("mousemove", this.handleMouseMove);
    this.pointerTarget.addEventListener("click", this.handleCanvasClick);
    this.updateCamera();
    this.emit();
  }

  update(deltaSeconds: number, elapsedSeconds: number): void {
    const forward = this.axis("KeyW", "ArrowUp") - this.axis("KeyS", "ArrowDown");
    const sideways = this.axis("KeyD", "ArrowRight") - this.axis("KeyA", "ArrowLeft");
    const inputLength = Math.hypot(forward, sideways);
    if (inputLength > 0) {
      const speed = this.pressed.has("ShiftLeft") || this.pressed.has("ShiftRight")
        ? SPRINT_SPEED
        : WALK_SPEED;
      const forwardX = -Math.sin(this.yaw);
      const forwardZ = -Math.cos(this.yaw);
      const rightX = Math.cos(this.yaw);
      const rightZ = -Math.sin(this.yaw);
      const distance = Math.min(deltaSeconds, 0.05) * speed / inputLength;
      const moveX = (forwardX * forward + rightX * sideways) * distance;
      const moveZ = (forwardZ * forward + rightZ * sideways) * distance;
      const pieces = Math.max(1, Math.ceil(Math.hypot(moveX, moveZ) / STEP_SIZE));

      for (let index = 0; index < pieces; index += 1) {
        this.tryMove(moveX / pieces, 0);
        this.tryMove(0, moveZ / pieces);
      }
    }

    this.updateCamera();
    if (elapsedSeconds - this.lastReport > 0.12) {
      this.lastReport = elapsedSeconds;
      this.emit();
    }
  }

  requestLook(): void {
    if (document.pointerLockElement === this.pointerTarget) return;
    try {
      const result = this.pointerTarget.requestPointerLock();
      if (result instanceof Promise) void result.catch(() => this.emit());
    } catch {
      this.emit();
    }
  }

  reset(): void {
    this.x = LIBRARY_START.x;
    this.z = LIBRARY_START.z;
    this.yaw = LIBRARY_START.yaw;
    this.pitch = -0.07;
    this.clearKeys();
    this.updateCamera();
    this.emit();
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

  private tryMove(dx: number, dz: number): void {
    const nextX = this.x + dx;
    const nextZ = this.z + dz;
    if (
      nextX < LIBRARY_BOUNDS.minX ||
      nextX > LIBRARY_BOUNDS.maxX ||
      nextZ < LIBRARY_BOUNDS.minZ ||
      nextZ > LIBRARY_BOUNDS.maxZ
    ) {
      return;
    }

    const onRaisedSurface = isLibraryRamp(this.x, this.z) || isLibraryLanding(this.x, this.z);
    if (isLibraryLanding(nextX, nextZ) && !onRaisedSurface) return;

    const feetY = libraryFloorHeight(nextX, nextZ);
    if (this.intersectsBlocker(nextX, nextZ, feetY)) return;
    this.x = nextX;
    this.z = nextZ;
  }

  private intersectsBlocker(x: number, z: number, feetY: number): boolean {
    const radiusSquared = PLAYER_RADIUS * PLAYER_RADIUS;
    for (const box of this.blockers) {
      if (feetY + PLAYER_HEIGHT <= box.minY || feetY >= box.maxY) continue;
      const closestX = Math.max(box.minX, Math.min(x, box.maxX));
      const closestZ = Math.max(box.minZ, Math.min(z, box.maxZ));
      const dx = x - closestX;
      const dz = z - closestZ;
      if (dx * dx + dz * dz < radiusSquared) return true;
    }
    return false;
  }

  private axis(positive: string, negative: string): number {
    return Number(this.pressed.has(positive)) - Number(this.pressed.has(negative));
  }

  private updateCamera(): void {
    this.camera.position.set(this.x, libraryFloorHeight(this.x, this.z) + PLAYER_HEIGHT, this.z);
    this.camera.rotation.set(this.pitch, this.yaw, 0, "YXZ");
  }

  private emit(): void {
    this.onChange({ x: this.x, z: this.z, pointerLocked: this.pointerLocked });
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
    this.yaw -= event.movementX * 0.002;
    this.pitch = THREE.MathUtils.clamp(this.pitch - event.movementY * 0.0018, -1.2, 1.2);
  };

  private readonly handlePointerLockChange = (): void => {
    this.pointerLocked = document.pointerLockElement === this.pointerTarget;
    this.emit();
  };

  private readonly handlePointerLockError = (): void => {
    this.emit();
  };

  private readonly handleCanvasClick = (): void => {
    if (!this.pointerLocked) this.requestLook();
  };
}
