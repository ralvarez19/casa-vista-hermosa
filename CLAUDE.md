# Casa 1 · Simulador Web Three.js (Claude Code)

Contexto local para trabajar directamente dentro de `C:\AI\blender\blender-skills\simulador-casa-1` (repo independiente conectado a `https://github.com/ralvarez19/casa-vista-hermosa.git`). El proyecto padre (`..`) contiene planos PDF, fotos `casa 1/acabados/`, Blender (`Modelo_casa_1/`) y Unity (`unity-casa-1/`).

## Stack y estructura (`src/`)

- **Stack:** React 19, TypeScript 5.7, Vite 6.2, Three.js 0.174, Lucide React.
- **`src/config/projectConfig.ts`**: Cotas (`288,55 m²` terreno, `171,69 m²` construcción, frente `12,66 m`, niveles `+0,20 / +2,90 / +5,60 m`), coordenadas solares Ibarra (`0.327389° N, -78.111884° W`), etapas constructivas, 8 capas, 5 redes MEP, presets de cámara (incl. `patio` `"Patio / Picnic"` y `terraza`) y tour guiado.
- **`src/scene/`**: `ProceduralHouseBuilder.ts` (fachada porcelanato gris frontal, lateral derecho negro, pérgola negra terraza `z = 7.42..7.6`, área picnic/BBQ trasera `x = 0.05..4.75, y = 14.65..18.36` con árboles reubicados a `(9.6, 14.6)` y `(10.9, 17.2)` y jardinera frontal `≤ 0,20 m`), `materials.ts`, `HouseModelAdapter.ts` (soporte `.glb` opcional), `SceneController.ts`, `SolarLightingSystem.ts`, `CameraRig.ts`, `ClippingController.ts`, `MepSystemsBuilder.ts`.
- **`src/components/`**: `TopBar.tsx`, `BottomPanel.tsx` (exactamente 6 pestañas), `HowToGetModal.tsx` (animaciones verticales en `public/media/ruta-1-1km.mp4` y `ruta-1-3km.mp4` + croquis SVG hasta La Pradera 2).

## Reglas y despliegue

- **Precios y contacto:** `PROJECT_CONFIG.commercial.showPrices` en `false` (`USD 125.000` / `USD 130.000`) y `telefono: ""` hasta confirmación comercial.
- **Antepecho frontal terraza:** Mantener altura del borde frontal `≤ 0,20 m`.
- **Verificación obligatoria tras cambios:** `npm run build` (`tsc -b && vite build`).
- **Deploy a Vercel (`https://simulador-casa-1.vercel.app`):** Proyecto `simulador-casa-1` (`team_jCdEtSBelzTJP2gHbiP8tmTx`), con `vercel_authentication` activa y sin auto-deploy Git conectado. Tras `git push`, publicar manualmente con `npx vercel --prod --yes` y comprobar con `npx vercel curl -sI https://simulador-casa-1.vercel.app/`.
