import {
  CalendarCheck2,
  Compass,
  MapPin,
  Pause,
  Play,
  ScanEye,
  X,
} from 'lucide-react';
import { GUIDED_TOUR_STOPS, PROJECT_CONFIG } from '../config/projectConfig';
import type { SimulatorState } from '../types/simulator';

interface TopBarProps {
  state: SimulatorState;
  modelSource: 'procedural' | 'glb';
  onStartTour: () => void;
  onToggleTourPause: () => void;
  onExitTour: () => void;
  onOpenHowToGet: () => void;
  onDisableXray: () => void;
}

export function TopBar({
  state,
  modelSource,
  onStartTour,
  onToggleTourPause,
  onExitTour,
  onOpenHowToGet,
  onDisableXray,
}: TopBarProps) {
  const { property, commercial } = PROJECT_CONFIG;
  const activeStop = GUIDED_TOUR_STOPS[state.tourStepIndex];

  return (
    <>
      <header className="top-hud" aria-label="Información del proyecto y recorrido">
        <div className="brand-card">
          <div className="brand-header">
            <h1 className="brand-title">
              {property.name} · {property.location}
            </h1>
            <span className={`badge ${state.constructionPct < 100 ? 'badge--amber' : ''}`}>
              {state.constructionPct < 100 ? 'Simulación constructiva' : 'Proyección 3D'}
            </span>
          </div>

          <div className="brand-metrics">
            <span>
              Construcción: <strong>{property.builtAreaTotalM2.toFixed(2).replace('.', ',')} m²</strong>
            </span>
            <span>
              Terreno: <strong>{property.landAreaM2.toFixed(2).replace('.', ',')} m²</strong>
            </span>
            <span>
              {property.bedrooms} dorm. · {property.bathroomsText}
            </span>
          </div>

          <div className="brand-actions">
            <button
              type="button"
              className="btn btn--primary"
              onClick={onStartTour}
              aria-label="Iniciar tour guiado automático"
            >
              <Compass size={15} />
              Tour guiado automático
            </button>

            <button
              type="button"
              className="btn btn--subtle"
              onClick={onOpenHowToGet}
              aria-label="Abrir mapa y accesos de cómo llegar"
            >
              <MapPin size={15} />
              Cómo llegar
            </button>
          </div>
        </div>

        <div className="top-right-stack">
          {state.xrayMode && (
            <button
              type="button"
              className="btn btn--xray-pill"
              onClick={onDisableXray}
              aria-label="Desactivar modo rayos X"
            >
              <ScanEye size={15} />
              Rayos X activo · Salir
            </button>
          )}
          <div className="status-pill" aria-live="polite">
            <span>
              Modelo: <strong>{modelSource === 'glb' ? 'GLB Blender' : '3D Procedimental'}</strong>
            </span>
          </div>
        </div>
      </header>

      {(state.tourActive || state.tourCompleted) && (
        <aside className="tour-card" aria-live="polite" aria-label="Control del tour guiado">
          {state.tourCompleted ? (
            <>
              <div className="tour-card-top">
                <span className="badge badge--amber">Recorrido finalizado · Proyección 3D</span>
                <button
                  type="button"
                  className="btn btn--subtle"
                  onClick={onExitTour}
                  aria-label="Cerrar tarjeta de cierre"
                >
                  <X size={14} />
                </button>
              </div>
              <h3>{commercial.ctaLabel}</h3>
              <p>
                {property.name} en {property.location}:{' '}
                {property.builtAreaTotalM2.toFixed(2).replace('.', ',')} m² construidos en terreno de{' '}
                {property.landAreaM2.toFixed(2).replace('.', ',')} m².
                {commercial.showPrices && (
                  <>
                    {' '}
                    Obra gris: <strong>{commercial.precioObraGris}</strong> · Terminada:{' '}
                    <strong>{commercial.precioTerminada}</strong>.
                  </>
                )}
              </p>
              <div className="tour-controls">
                <span className="helper-note">
                  {commercial.telefono
                    ? `Contacto: ${commercial.telefono}`
                    : 'Contacto comercial disponible al confirmar número oficial.'}
                </span>
                <div className="chip-grid">
                  <button type="button" className="btn btn--subtle" onClick={onOpenHowToGet}>
                    <MapPin size={14} />
                    Ver cómo llegar
                  </button>
                  <button type="button" className="btn btn--primary" onClick={onStartTour}>
                    <CalendarCheck2 size={14} />
                    Repetir recorrido
                  </button>
                </div>
              </div>
              <div className="helper-note" style={{ marginTop: 8 }}>
                {commercial.disclaimer}
              </div>
            </>
          ) : (
            <>
              <div className="tour-card-top">
                <span className="badge badge--amber">
                  Tour guiado · Paso {state.tourStepIndex + 1} de {GUIDED_TOUR_STOPS.length}
                </span>
                <span className="helper-note">{state.tourPaused ? 'En pausa' : 'En curso'}</span>
              </div>
              <h3>{activeStop?.title}</h3>
              <p>{activeStop?.subtitle}</p>
              <div className="tour-controls">
                <button
                  type="button"
                  className="btn"
                  onClick={onToggleTourPause}
                  aria-label={state.tourPaused ? 'Reanudar tour' : 'Pausar tour'}
                >
                  {state.tourPaused ? <Play size={14} /> : <Pause size={14} />}
                  {state.tourPaused ? 'Reanudar' : 'Pausa'}
                </button>
                <button
                  type="button"
                  className="btn btn--subtle"
                  onClick={onExitTour}
                  aria-label="Salir del tour guiado"
                >
                  <X size={14} />
                  Salir del tour
                </button>
              </div>
            </>
          )}
        </aside>
      )}
    </>
  );
}
