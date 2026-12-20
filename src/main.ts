import * as THREE from "three";
import { PlayerController } from "./player/PlayerController";
import { buildWorld } from "./scene/buildWorld";
import { Hud } from "./ui/Hud";
import "./styles/main.css";

const canvas = document.querySelector<HTMLCanvasElement>("#world");
if (!canvas) throw new Error("The world canvas is missing.");

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: "high-performance",
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = buildWorld();
const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 180);

let player: PlayerController;
const hud = new Hud(
  () => player.requestLook(),
  () => player.reset(),
);

player = new PlayerController({
  camera,
  pointerTarget: renderer.domElement,
  colliders: scene.colliders,
  onChange: (state) => hud.update(state),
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
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
}

function renderFrame(): void {
  if (disposed) return;
  const delta = Math.min(clock.getDelta(), 0.05);
  player.update(delta, clock.elapsedTime);
  renderer.render(scene.scene, camera);
  animationFrame = window.requestAnimationFrame(renderFrame);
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
  player.dispose();
  hud.dispose();
  disposeScene(scene.scene);
  renderer.dispose();
}

function disposeScene(world: THREE.Scene): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  world.traverse((object) => {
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
