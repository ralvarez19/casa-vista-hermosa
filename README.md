# Simulador 3D Interactivo · Casa 1 (El Tejar, Ibarra)

Aplicación web interactiva de preventa en **React 19 + TypeScript + Vite 6 + Three.js (`0.174.0`)** para **Casa 1**, vivienda residencial de dos plantas con terraza accesible, pérgola superior y área de picnic/BBQ posterior en El Tejar, Ibarra, Ecuador.

- **Repositorio GitHub:** `https://github.com/ralvarez19/casa-vista-hermosa.git` (`main`)
- **Despliegue en Vercel:** `https://simulador-casa-1.vercel.app` *(proyecto `simulador-casa-1`, protegido con `vercel_authentication`)*

## Instalación y ejecución local

```powershell
cd C:\AI\blender\blender-skills\simulador-casa-1
npm install
npm run dev
```

Para generar el compilado de producción (incluye verificación estricta de TypeScript):

```powershell
npm run build
npm run preview
```

---

## Funcionalidades implementadas

- **HUD superior:** Título `Casa 1 · El Tejar, Ibarra`, áreas independientes de construcción (**171,69 m²**) y terreno (**288,55 m²**), botón **Tour guiado automático** (fachada → sala → cocina → planta alta → terraza → atardecer exterior → cierre «Agenda tu visita») y acceso discreto **Cómo llegar** con selector entre dos animaciones Remotion de ruta (**Ruta Principal · 1,1 km / 4 min** y **Ruta Alterna · 1,3 km / 4 min**, desde Polideportivo Los Ceibos por Av. El Retorno → Av. Río Aguarico → Vía Sta. Rosa del Tejar hasta **La Pradera 2**), croquis SVG interactivo y enlaces a Google Maps manteniendo separados el pin de la obra y la referencia del Alpargate de los Tejares.
- **Panel inferior con seis pestañas:**
  1. **Construcción:** Slider `0–100 %`, botón Play/Pausa «Reproducir obra» y «Ver recorrido». Recorre terreno inicial → excavación → cimentación y contrapiso (visible antes de los muros) → estructura/gradas/losas → mampostería y planta alta → fachada/acabados → jardinería y mobiliario.
  2. **Capas:** 8 toggles independientes (**Entorno**, **Jardinería**, **Fachada**, **Mobiliario**, **Muros y acabados**, **Estructura**, **Cimentación**, **Instalaciones**) compuestos deterministamente con el progreso de obra y el filtro de planta.
  3. **Plantas:** Aislamiento de **Casa completa**, **Cubierta**, **Planta Alta** y **Planta Baja** + accesos rápidos de cámara (**Entrar a la sala**, **Cocina y comedor**, **Dormitorio máster**, **Patio / Exterior** apuntando al área picnic/BBQ posterior, **Vista general**). `projectConfig.ts` incluye además los presets `terraza` y `atardecer`.
  4. **Instalaciones:** Modo **Rayos X** (muros y estructura semitransparentes en azul) y filtros para **Todas**, **Agua fría** (azul), **Agua caliente** (rojo, *Esquemático*), **Desagüe** (verde), **Electricidad** (amarillo) y **Datos / Internet** (cian, *Esquemático*), restaurando los materiales originales al salir.
  5. **Asoleamiento:** Slider continuo `06:00–20:30` en hora local de Ibarra (`America/Guayaquil`), fechas `21 marzo`, `21 junio` y `21 diciembre`, cielo procedimental `Sky`, ajuste de azimut norte y encendido gradual cálido de luces interiores al atardecer.
  6. **Cortes:** Planos de recorte nativos WebGL (`renderer.localClippingEnabled`) en modos **Sin corte**, **Longitudinal**, **Transversal** y **Horizontal** con slider continuo en metros, compatibles con Rayos X y niveles.
- **Acabados y arquitectura exterior actualizados:** Revestimiento de porcelanato gris frontal en volumen PA/antepecho, fachada lateral derecha negra, pérgola metálica negra superior en terraza (`+5,60 m`, vigas a ras `z = 7,42..7,60 m`), área de picnic/BBQ trasera con pérgola negra calada, mesa y parrilla, y árboles traseros reubicados a `(9,6, 14,6)` y `(10,9, 17,2)` para despejar el patio.

---

## Origen de datos, medidas provisionales y discrepancias

Todos los parámetros del proyecto están centralizados en `src/config/projectConfig.ts`:

| Parámetro | Valor configurado | Origen / Nota |
|---|---|---|
| Terreno | **288,55 m²** | Certificado municipal y cuadro de áreas (`cuadro de acabados.pdf`). |
| Frente del lote | **12,66 m** (editable) | Frente catastral oficial. Otra ficha registra **12,00 m** y `casa1.py` utiliza **12,45 m**. |
| Fondo aproximado | **22,80 m** | Fondo gráfico aproximado, sujeto a verificación con linderos físicos. |
| Construcción | **171,69 m²** | **87,10 m²** PB + **78,20 m²** PA + **6,39 m²** cubierta (cuadro de áreas). |
| Niveles | **+0,20 / +2,90 / +5,60 m** | Cortes y modelo Blender usan **+2,90 m** en PA; la planta arquitectónica rotula **+2,70 m**. |
| Corrediza posterior PA | **2,13 × 2,21 m** | Medida provisional tomada del modelo Blender (`revision_20261213`), pendiente de confirmación final en obra. |
| Jardinera / antepecho terraza | Frente **≤ 0,20 m** | Modelada en el borde frontal de terraza (0,20 m de alto) con laterales y fondo a la altura normal del pretil y plantas decorativas. |
| Coordenadas solares | `0.327389° N, -78.111884° W` | Convertidas desde el certificado catastral (UTM 17S `821506.83 / 10036232.67`). Etiquetadas como referenciales hasta verificar el azimut en sitio. |
| Instalaciones MEP | 5 redes diferenciadas | Agua fría, desagüe y electricidad siguen `cuadro de acabados.pdf`. **Agua caliente** y **Datos / Internet** están etiquetados como **Esquemático**. |
| Datos comerciales | `showPrices: false`, `telefono: ""` | Borrador de `textos.json` (USD 125.000 obra gris / USD 130.000 terminada) oculto hasta confirmar vigencia y contacto. |

---

## Cómo sustituir la geometría procedimental por un `.glb` de Blender

El adaptador `src/scene/HouseModelAdapter.ts` comparte una interfaz común entre la geometría procedimental nativa y cualquier archivo `.glb` externo:

1. **En Blender** (por ejemplo desde `Modelo_casa_1/revision_20261213/Casa_1_Terraza_Jardinera.blend` o el generador):
   - Mantén unidades en **metros** (`1 BU = 1 m`) y centra el lote cerca del origen.
   - Nombra colecciones/objetos usando prefijos claros para que el adaptador asigne automáticamente nivel, capa y etapa (por ejemplo: `PB_`, `PA_`, `CUB_`, `Plinto_`, `Contrapiso_`, `Columna_`, `Losa_`, `Ventana_`, `Vidrio_`, `Sofa_`, `Arbol_`, `MEP_agua_fria_`), o añade propiedades personalizadas en `userData.simMeta`.
   - Exporta con **File → Export → glTF 2.0 (.glb)** activando **+Y Up** y **Apply Modifiers**.
2. **En este proyecto:**
   - Copia el archivo exportado a `simulador-casa-1/public/models/casa1.glb`.
   - Configura la ruta creando un archivo `.env.local` en `simulador-casa-1/`:
     ```env
     VITE_MODEL_GLB_URL=/models/casa1.glb
     ```
     (o actualiza `PROJECT_CONFIG.model.glbUrl` en `src/config/projectConfig.ts`).
3. Si el archivo `.glb` no existe o falla al cargar, el simulador vuelve automáticamente al modelo procedimental sin interrumpir vistas, capas, rayos X ni cortes.
