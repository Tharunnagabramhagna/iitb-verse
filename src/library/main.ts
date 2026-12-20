import * as THREE from "three";
import { LibraryController, type LibraryPlayerState } from "./LibraryController";
import { buildLibraryWorld, LIBRARY_BOUNDS } from "./buildLibraryWorld";
import "./library.css";

const canvas = document.querySelector<HTMLCanvasElement>("#library-world");
if (!canvas) throw new Error("The library vignette canvas is missing.");

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: "high-performance",
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const world = buildLibraryWorld();
const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.1, 90);
const marker = requireElement<SVGCircleElement>("#library-map-marker");
const location = requireElement<HTMLElement>("#library-location");
const status = requireElement<HTMLElement>("#library-status");
const welcome = requireElement<HTMLElement>("#library-welcome");
const controller = new LibraryController(
  camera,
  renderer.domElement,
  world.blockers,
  (state) => updateHud(state),
);

requireElement<HTMLButtonElement>("#library-start").addEventListener("click", () => {
  welcome.hidden = true;
  controller.requestLook();
  status.textContent = "WASD to move · Esc releases mouse look · approximate vignette";
});
requireElement<HTMLButtonElement>("#library-reset").addEventListener("click", () => {
  controller.reset();
});

const clock = new THREE.Clock();
let animationFrame = 0;
let disposed = false;

function resize(): void {
  const width = Math.max(1, window.innerWidth);
  const height = Math.max(1, window.innerHeight);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
}

function renderFrame(): void {
  if (disposed) return;
  controller.update(Math.min(clock.getDelta(), 0.05), clock.elapsedTime);
  renderer.render(world.scene, camera);
  animationFrame = window.requestAnimationFrame(renderFrame);
}

function updateHud(state: LibraryPlayerState): void {
  const x = 18 + ((state.x - LIBRARY_BOUNDS.minX) / (LIBRARY_BOUNDS.maxX - LIBRARY_BOUNDS.minX)) * 144;
  const y = 12 + ((LIBRARY_BOUNDS.maxZ - state.z) / (LIBRARY_BOUNDS.maxZ - LIBRARY_BOUNDS.minZ)) * 96;
  marker.setAttribute("cx", String(x));
  marker.setAttribute("cy", String(y));
  location.textContent = "You · Library interior";
  status.textContent = state.pointerLocked
    ? "Mouse look active · Esc to release · approximation"
    : "Click the scene for mouse look · WASD still moves";
}

window.addEventListener("resize", resize);
window.addEventListener("beforeunload", dispose);
document.addEventListener("visibilitychange", handleVisibilityChange);
animationFrame = window.requestAnimationFrame(renderFrame);

function handleVisibilityChange(): void {
  if (document.visibilityState === "visible") clock.getDelta();
}

function dispose(): void {
  if (disposed) return;
  disposed = true;
  window.cancelAnimationFrame(animationFrame);
  window.removeEventListener("resize", resize);
  window.removeEventListener("beforeunload", dispose);
  document.removeEventListener("visibilitychange", handleVisibilityChange);
  controller.dispose();
  disposeScene(world.scene);
  renderer.dispose();
}

function disposeScene(scene: THREE.Scene): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  scene.traverse((object) => {
    if (object instanceof THREE.Mesh || object instanceof THREE.Line) geometries.add(object.geometry);
    if (object instanceof THREE.Mesh || object instanceof THREE.Line || object instanceof THREE.Sprite) {
      const objectMaterials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of objectMaterials) {
        materials.add(material);
        for (const value of Object.values(material)) {
          if (value instanceof THREE.Texture) textures.add(value);
        }
      }
    }
  });
  for (const geometry of geometries) geometry.dispose();
  for (const texture of textures) texture.dispose();
  for (const material of materials) material.dispose();
}

function requireElement<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing required UI element: ${selector}`);
  return element;
}
