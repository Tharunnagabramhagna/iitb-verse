# Integration hand-off

## Frontend
- Project: workspace root (`C:\IITB-Verse`)
- Build: `npm run build`
- Dev: `npm run dev` (not started during this implementation)
- Data seam: none; the scene is generated locally from typed definitions in `src/world/rooms.ts`.
- Mock files to remove: none; no mock API client or remote-data fixtures are present.

## Backend and API
- Backend: none (approved frontend-only project).
- Run/build/health checks: not applicable.
- API route inventory: none.

## Database and shared types
- Database / migration tool / connection variables: none.
- Seed data: none; do not add seed data.
- Shared package: none; room and player types live in the frontend source.

## Services
- Essential: Three.js interior renderer and in-memory navigation/UI.
- Enhancement: none.
