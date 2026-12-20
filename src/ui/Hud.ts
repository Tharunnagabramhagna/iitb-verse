import { ROOMS, type FloorLevel } from "../world/rooms";
import type { PlayerState } from "../player/PlayerController";

const SVG_NS = "http://www.w3.org/2000/svg";
const MAP_BOUNDS = { minX: -30, maxX: 40, minZ: -20, maxZ: 25 };

const ROOM_COLORS: Record<string, string> = {
  atrium: "#d8b77c",
  corridor: "#b9c9bf",
  lecture: "#c5ada0",
  seminar: "#cfbfa7",
  learning: "#a9c5bb",
  reading: "#d4c9a9",
  studio: "#c89d7d",
  commons: "#b9c3aa",
  lab: "#95b8b2",
  office: "#c1b6a1",
  gallery: "#a9b5ad",
  stair: "#d7a866",
};

export class Hud {
  private readonly roomName: HTMLElement;
  private readonly floorName: HTMLElement;
  private readonly map: SVGSVGElement;
  private readonly mapLocation: HTMLElement;
  private readonly status: HTMLElement;
  private readonly welcome: HTMLElement;
  private readonly startButton: HTMLButtonElement;
  private readonly helpToggle: HTMLButtonElement;
  private readonly helpDetails: HTMLElement;
  private readonly toast: HTMLElement;
  private readonly mapButtons: readonly HTMLButtonElement[];
  private readonly listeners = new AbortController();
  private selectedMapFloor: FloorLevel = 0;
  private started = false;
  private state?: PlayerState;
  private toastTimer = 0;

  constructor(onStart: () => void, onReset: () => void) {
    this.roomName = requireElement("#room-name");
    this.floorName = requireElement("#floor-name");
    this.map = requireElement("#floor-map");
    this.mapLocation = requireElement("#map-location");
    this.status = requireElement("#status-text");
    this.welcome = requireElement("#welcome");
    this.startButton = requireElement("#start-button");
    this.helpToggle = requireElement("#help-toggle");
    this.helpDetails = requireElement("#help-details");
    this.toast = requireElement("#toast");
    this.mapButtons = [...document.querySelectorAll<HTMLButtonElement>("[data-map-floor]")];
    const listenerOptions = { signal: this.listeners.signal };

    this.map.setAttribute("aria-label", "Conceptual schematic floor map, not to scale");
    this.startButton.addEventListener("click", () => {
      this.started = true;
      this.welcome.hidden = true;
      onStart();
      this.showToast("WASD to move · press Esc to release mouse look");
      this.updateStatus();
    }, listenerOptions);

    requireElement<HTMLButtonElement>("#reset-button").addEventListener("click", () => {
      onReset();
      this.showToast("Returned to the Grand Atrium");
    }, listenerOptions);

    this.helpToggle.addEventListener("click", () => {
      const expanded = this.helpToggle.getAttribute("aria-expanded") === "true";
      this.helpToggle.setAttribute("aria-expanded", String(!expanded));
      this.helpDetails.hidden = expanded;
      this.helpToggle.setAttribute("aria-label", expanded ? "Show control details" : "Hide control details");
    }, listenerOptions);

    for (const button of this.mapButtons) {
      button.setAttribute(
        "aria-label",
        button.dataset.mapFloor === "0" ? "Show ground-level map" : "Show upper-level map",
      );
      button.addEventListener("click", () => {
        this.selectedMapFloor = Number(button.dataset.mapFloor) as FloorLevel;
        this.mapButtons.forEach((item) => {
          const active = item === button;
          item.classList.toggle("is-active", active);
          item.setAttribute("aria-pressed", String(active));
        });
        if (this.state) this.drawMap(this.state);
      }, listenerOptions);
    }

    document.addEventListener("pointerlockchange", this.updateStatus, listenerOptions);
    this.renderMapBase();
  }

  update(state: PlayerState): void {
    this.state = state;
    this.roomName.textContent = state.room.label;
    this.floorName.textContent = `${state.level === 0 ? "Ground" : "Upper"} level · conceptual layout`;
    this.mapLocation.textContent = `You · ${state.room.label} · ${state.level === 0 ? "Ground" : "Upper"} level`;
    this.drawMap(state);
    this.updateStatus();
  }

  dispose(): void {
    this.listeners.abort();
    window.clearTimeout(this.toastTimer);
  }

  private renderMapBase(): void {
    this.map.replaceChildren();

    const background = document.createElementNS(SVG_NS, "rect");
    background.setAttribute("x", "0");
    background.setAttribute("y", "0");
    background.setAttribute("width", "220");
    background.setAttribute("height", "140");
    background.setAttribute("rx", "10");
    background.setAttribute("fill", "#e7e5dc");
    this.map.append(background);

    for (let x = 20; x < 220; x += 20) {
      const line = document.createElementNS(SVG_NS, "path");
      line.setAttribute("d", `M ${x} 0 V 140`);
      line.setAttribute("stroke", "#d9d9cf");
      line.setAttribute("stroke-width", "0.5");
      this.map.append(line);
    }
    for (let y = 20; y < 140; y += 20) {
      const line = document.createElementNS(SVG_NS, "path");
      line.setAttribute("d", `M 0 ${y} H 220`);
      line.setAttribute("stroke", "#d9d9cf");
      line.setAttribute("stroke-width", "0.5");
      this.map.append(line);
    }

    const north = document.createElementNS(SVG_NS, "text");
    north.textContent = "N";
    north.setAttribute("x", "207");
    north.setAttribute("y", "13");
    north.setAttribute("fill", "#64726b");
    north.setAttribute("font-size", "7");
    north.setAttribute("font-family", "sans-serif");
    north.setAttribute("font-weight", "700");
    this.map.append(north);
  }

  private drawMap(state: PlayerState): void {
    this.renderMapBase();
    for (const room of ROOMS) {
      if (room.level !== this.selectedMapFloor) continue;
      const bounds = {
        minX: room.x - room.width / 2,
        maxX: room.x + room.width / 2,
        minZ: room.z - room.depth / 2,
        maxZ: room.z + room.depth / 2,
      };
      const left = this.mapX(bounds.minX);
      const right = this.mapX(bounds.maxX);
      const top = this.mapY(bounds.maxZ);
      const bottom = this.mapY(bounds.minZ);
      const rect = document.createElementNS(SVG_NS, "rect");
      rect.setAttribute("x", String(left + 0.6));
      rect.setAttribute("y", String(top + 0.6));
      rect.setAttribute("width", String(Math.max(1, right - left - 1.2)));
      rect.setAttribute("height", String(Math.max(1, bottom - top - 1.2)));
      rect.setAttribute("rx", room.kind === "corridor" ? "1" : "2");
      rect.setAttribute("fill", ROOM_COLORS[room.kind] ?? "#b9c9bf");
      rect.setAttribute("fill-opacity", room.id === state.room.id ? "1" : "0.78");
      rect.setAttribute("stroke", room.id === state.room.id ? "#405d4e" : "#f7f4ed");
      rect.setAttribute("stroke-width", room.id === state.room.id ? "1.5" : "1");
      rect.setAttribute("vector-effect", "non-scaling-stroke");

      const title = document.createElementNS(SVG_NS, "title");
      title.textContent = `${room.label} — conceptual, not to scale`;
      rect.append(title);
      this.map.append(rect);
    }

    if (state.level === this.selectedMapFloor) {
      const x = this.mapX(state.x);
      const y = this.mapY(state.z);
      const halo = document.createElementNS(SVG_NS, "circle");
      halo.setAttribute("cx", String(x));
      halo.setAttribute("cy", String(y));
      halo.setAttribute("r", "5.5");
      halo.setAttribute("fill", "#fffdf6");
      halo.setAttribute("fill-opacity", "0.9");
      this.map.append(halo);

      const marker = document.createElementNS(SVG_NS, "circle");
      marker.setAttribute("cx", String(x));
      marker.setAttribute("cy", String(y));
      marker.setAttribute("r", "3.25");
      marker.setAttribute("fill", "#a95e43");
      marker.setAttribute("stroke", "#fffaf0");
      marker.setAttribute("stroke-width", "1.2");
      this.map.append(marker);
    }
  }

  private mapX(worldX: number): number {
    return ((worldX - MAP_BOUNDS.minX) / (MAP_BOUNDS.maxX - MAP_BOUNDS.minX)) * 220;
  }

  private mapY(worldZ: number): number {
    return ((MAP_BOUNDS.maxZ - worldZ) / (MAP_BOUNDS.maxZ - MAP_BOUNDS.minZ)) * 140;
  }

  private readonly updateStatus = (): void => {
    if (document.pointerLockElement) {
      this.status.textContent = "Mouse look active · Esc to pause";
    } else if (this.started) {
      this.status.textContent = "Click the scene for mouse look · WASD still moves";
    } else {
      this.status.textContent = "Scene ready";
    }
  };

  private showToast(message: string): void {
    this.toast.textContent = message;
    this.toast.hidden = false;
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toast.hidden = true;
    }, 3200);
  }
}

function requireElement<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing required UI element: ${selector}`);
  return element;
}
