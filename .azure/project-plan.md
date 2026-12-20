# Project Plan

**Status**: Approved
**Created**: 2026-12-20
**Mode**: Frontend-only
**Project**: IITB-Verse
**Technology**: Three.js, Vite, TypeScript
**Data Stores**: No datastore required
**Authentication**: No

## 1. Project Overview

IITB-Verse is a polished, browser-based 3D academic interior experience for IIT Bombay. It will provide room-to-room navigation, collision-aware movement, practical camera controls, a simple map, conceptual room labels, and a clear recovery mechanism. The experience is a visual concept, not a surveyed or authoritative representation of campus geography.

The repository currently contains only the README and ordered reference images. This plan preserves both and adds a frontend application only after explicit approval.

## 2. Requirements

### 2.1 Functional Requirements

- Render a full-viewport Three.js interior in a Vite and TypeScript browser application.
- Support keyboard movement and mouse-look or equivalent camera controls.
- Prevent movement through walls, closed openings, furniture, and other collision geometry.
- Support transitions between connected rooms and corridors.
- Maintain and display a simple schematic map with the player's current location.
- Add conceptual room and landmark labels.
- Provide clear controls, loading/status feedback, and a reset or recovery action.
- Keep all runtime state in the browser; use no database or authentication.

### 2.2 Content and Repository Constraints

- Preserve `README.md` unchanged during planning and preserve all files in `reference-images/` unchanged.
- Use existing images only as conceptual visual inspiration.
- Clearly identify the world as conceptual and not a verified campus map.
- Make no claim about real room names, access, geography, schedules, or permissions.
- Perform no software installation, dependency download, server startup, publishing, or deployment during planning.

### 2.3 Non-Goals

- A complete campus reconstruction.
- Outdoor navigation or a verified campus map.
- Backend APIs, datastore, persistent state, or sign-in.
- Real institutional data or commercial-quality photogrammetry.
- Deployment or Azure hosting.

## 3. Architecture

### 3.1 Application Structure

- `index.html`: semantic browser shell and application mount.
- `src/main.ts`: application bootstrap and render lifecycle.
- `src/scene/`: scene, lighting, materials, geometry, and environment composition.
- `src/world/`: typed room definitions, labels, transitions, and collision boundaries.
- `src/player/`: movement, camera controls, collision, spawn, and reset behavior.
- `src/ui/`: controls, map, room status, loading, and recovery UI.
- `src/styles/`: plain HTML styling and lightweight Pico.css-compatible styles.
- `public/`: static assets only if implementation later requires them.

### 3.2 Rendering

- Three.js owns the WebGL renderer, scene, camera, lighting, and animation loop.
- Vite handles local tooling and bundling during implementation.
- Geometry and materials will remain low-cost and browser-oriented.
- One consistent world-unit scale will be used for rooms, movement, and collision volumes.

### 3.3 State

- Keep room state, player position, map position, and UI state in memory.
- Store the room graph and collision data in typed local source definitions.
- Do not add a datastore or account system.

## 4. Implementation Plan

### 4.1 Project Foundation

- Establish the Vite, TypeScript, and Three.js application structure.
- Add a full-viewport canvas and resize handling.
- Add an explicit conceptual-world notice.
- Preserve repository README and reference assets.

### 4.2 Interior Scene

- Build a walkable lobby, corridor, and a small set of connected academic rooms.
- Apply restrained lighting and materials inspired by the existing interior reference.
- Use placeholder geometry where verified assets are unavailable.

### 4.3 Movement and Collision

- Implement normalized keyboard movement and mouse or pointer camera controls.
- Implement collision volumes for walls and major furnishings.
- Permit room transitions only through designated doorway or boundary regions.
- Add spawn validation and reset/recovery behavior.

### 4.4 Map and Labels

- Implement a schematic map independent of 3D geometry.
- Synchronize player position and current-room labels from runtime state.
- Clearly label conceptual rooms and do not imply survey accuracy.

### 4.5 Documentation

After implementation approval, document dependencies and versions, setup commands, browser controls, verification, assumptions, limitations, and completion status in the README. Do not modify existing reference images.

## 5. Data and Storage

- Data Store: No datastore required.
- Authentication: No sign-in required.
- Runtime State: In-memory player, room, and UI state only.
- Repository Assets: Static README and reference images remain unchanged.

## 6. Design System & UI

**Component Library**: Pico.css with semantic plain HTML

- Use a restrained, academic visual language with warm materials and clear contrast.
- Keep HUD, help, status, reset controls, and map outside the 3D canvas as accessible HTML overlays.
- Preserve visual emphasis on the scene, with compact, readable interface panels.
- Use clear focus states and keyboard guidance where applicable.
- Display a persistent or initial notice that the world is conceptual.

## 7. Testing and Quality

### 7.1 Acceptance Checks

- The browser shows a visible 3D scene and valid start position.
- The user can move with documented keyboard and mouse controls.
- Walls and major furnishings block unintended passage.
- Valid doors or transitions move the player between mapped rooms.
- Current-room labels and map markers update consistently.
- Reset or recovery restores a valid position.
- Representative desktop and narrower browser sizes remain usable.
- README and reference-image files remain unchanged.

### 7.2 Manual Test Cases

- Attempt to cross every wall and major blocking object.
- Enter and leave every mapped room through valid transitions.
- Return to the lobby or starting area.
- Alternate movement keys and resize the browser window.
- Test reset/recovery from an invalid or awkward position.
- Verify the HUD and map remain synchronized after repeated movement.

### 7.3 Completion Evidence

Document delivered features, known limitations, dependencies and versions, controls, verification performed, assumptions, and remaining work. Make no claim of verified campus geography.

## 8. Security and Privacy

- No accounts, credentials, personal data, or backend services are planned.
- No remote state or analytics is required.
- Use only repository-owned or appropriately licensed assets.
- Preserve attribution and conceptual-use disclaimers.

## 9. Risks and Mitigations

- **Placeholder quality**: build one complete, reviewable interior slice before expanding.
- **Collision feel**: use consistent world units and typed room/collision definitions.
- **Scope growth**: keep this plan limited to the academic interior slice.
- **Concept confusion**: display a persistent conceptual-content notice.
- **Browser performance**: use low-cost geometry, bounded shadows, and restrained effects.

## 10. Approvals and Next Step

**Approval State**: Approved by the user on 2026-12-20.

The user approved implementation on 2026-12-20. Scaffolding may proceed; software installation, downloads, server startup, publishing, and deployment remain prohibited.
