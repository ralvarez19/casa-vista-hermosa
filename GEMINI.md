# Casa 1 · Simulador Web Three.js (Google Antigravity)

Contexto para trabajar directamente dentro de `C:\AI\blender\blender-skills\simulador-casa-1` (`origin`: `https://github.com/ralvarez19/casa-vista-hermosa.git`). El proyecto padre (`..`) aloja los planos (`casa 1/`), Blender (`Modelo_casa_1/`) y el simulador Unity (`unity-casa-1/`).

## Arquitectura (`src/`)

- **`src/config/projectConfig.ts`**: Parámetros de obra (`288,55 m²`, `171,69 m²`, `+0,20 / +2,90 / +5,60 m`), sol Ibarra (`0.327389° N, -78.111884° W`), 7 etapas, 8 capas, 5 redes MEP (agua caliente y datos como *Esquemático*), cámaras (`patio` `"Patio / Picnic"`, `terraza`, etc.) y tour guiado.
- **`src/scene/ProceduralHouseBuilder.ts` + `materials.ts`**: Casa 1 sincronizada con `casa 1/acabados/` (porcelanato frontal, lateral negro, aluminio negro), pérgola terraza `z = 7.42..7.6`, área picnic/BBQ posterior, árboles movidos a `(9.6, 14.6)` / `(10.9, 17.2)` y jardinera frontal `≤ 0,20 m`.
- **`src/components/`**: `TopBar.tsx`, `BottomPanel.tsx` (6 pestañas fijas: Construcción, Capas, Plantas, Instalaciones, Asoleamiento, Cortes), `HowToGetModal.tsx` (videos `public/media/ruta-1-1km.mp4` y `ruta-1-3km.mp4` + croquis SVG hacia La Pradera 2).

## Reglas y flujo en Antigravity

- Mantener `showPrices: false`, `telefono: ""`, antepecho frontal `≤ 0,20 m` y discrepancias documentadas (`+2,90` vs `+2,70 m`, corrediza `2,13 × 2,21 m`).
- Validación: `npm run build` (`tsc -b && vite build`).
- Para probar UI y WebGL en vivo, inicia `npm run dev` y delega la inspección visual al subagente `browser` (`Model: "flash"`).
- Deploy producción Vercel (sin costo, plan Hobby): usa skills `deployments-cicd` y `access-protected-vercel-deployment` (`npx vercel --prod --yes` → `https://simulador-casa-1.vercel.app`, probar con `npx vercel curl` por `vercel_authentication`). No hagas `git push` ni deploy sin indicación del usuario.
