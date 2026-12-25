import { useState } from 'react';
import { Clock, ExternalLink, Film, Map, MapPin, Navigation, Route, X } from 'lucide-react';
import { PROJECT_CONFIG } from '../config/projectConfig';

interface HowToGetModalProps {
  open: boolean;
  onClose: () => void;
}

type ViewTabId = 'ruta-1-1' | 'ruta-1-3' | 'croquis';

export function HowToGetModal({ open, onClose }: HowToGetModalProps) {
  const [activeTab, setActiveTab] = useState<ViewTabId>('ruta-1-1');
  const [failedVideos, setFailedVideos] = useState<Record<string, boolean>>({});

  if (!open) return null;

  const { access } = PROJECT_CONFIG;
  const selectedRoute =
    access.routes.find((route) => route.id === activeTab) ?? access.routes[0];
  const isCroquis = activeTab === 'croquis' || Boolean(failedVideos[selectedRoute.id]);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="how-to-get-title"
      onClick={onClose}
    >
      <div className="modal-card modal-card--wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 id="how-to-get-title">Cómo llegar · {access.destinationSectorName}</h2>
            <div className="helper-note">
              Dos rutas animadas desde el {access.startPointName} por {access.sharedRoadName} hasta
              La Pradera 2 (poco antes de El Alpargate de los Tejares).
            </div>
          </div>
          <button
            type="button"
            className="btn btn--subtle"
            onClick={onClose}
            aria-label="Cerrar ventana de cómo llegar"
          >
            <X size={16} />
          </button>
        </div>

        <div className="chip-grid" style={{ marginBottom: 12 }} role="tablist" aria-label="Opciones de ruta">
          {access.routes.map((route) => {
            const isSelected = activeTab === route.id && !failedVideos[route.id];
            return (
              <button
                key={route.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                className={`btn ${isSelected ? 'btn--primary' : ''}`}
                onClick={() => setActiveTab(route.id)}
                disabled={Boolean(failedVideos[route.id])}
              >
                <Film size={15} />
                {route.label}
              </button>
            );
          })}
          <button
            type="button"
            role="tab"
            aria-selected={isCroquis}
            className={`btn ${isCroquis ? 'btn--primary' : ''}`}
            onClick={() => setActiveTab('croquis')}
          >
            <Map size={15} />
            Croquis de rutas
          </button>
        </div>

        {!isCroquis ? (
          <div className="route-video-layout">
            <div className="route-video-frame">
              <video
                key={selectedRoute.id}
                className="route-video-portrait"
                src={selectedRoute.videoUrl}
                controls
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                onError={() =>
                  setFailedVideos((prev) => ({
                    ...prev,
                    [selectedRoute.id]: true,
                  }))
                }
              />
            </div>

            <div className="route-details-card">
              <div className="route-badges-row">
                <span className="badge badge--amber">
                  <Clock size={12} />
                  {selectedRoute.badge}
                </span>
                <span className="badge" style={{ borderColor: selectedRoute.accentHex }}>
                  <Route size={12} />
                  {selectedRoute.tag}
                </span>
              </div>

              <h3>{selectedRoute.label}</h3>
              <p className="route-summary">{selectedRoute.summary}</p>

              <ol className="route-steps">
                {selectedRoute.steps.map((step, index) => (
                  <li key={step}>
                    <span
                      className="route-step-index"
                      style={{ background: selectedRoute.accentHex }}
                    >
                      {index + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>

              <div className="route-note-box">
                <Navigation size={14} />
                <span>
                  Referencia de llegada: sector <strong>La Pradera 2</strong>. El pin de la obra se
                  mantiene separado de El Alpargate de los Tejares.
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="route-svg-box">
            <svg
              viewBox="0 0 680 320"
              style={{ width: '100%', height: 'auto', display: 'block' }}
              role="img"
              aria-label="Croquis de las dos rutas desde Polideportivo de Los Ceibos hasta Casa 1 en La Pradera 2 antes del Alpargate de los Tejares"
            >
              <rect x="0" y="0" width="680" height="320" rx="10" fill="#0f172a" />
              {/* Av. El Retorno */}
              <path
                d="M 76 190 L 62 248"
                fill="none"
                stroke="#64748b"
                strokeWidth="4"
                strokeLinecap="round"
              />
              {/* Tramo común Río Aguarico */}
              <path
                d="M 76 190 L 68 225 L 250 205 L 340 175"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Ruta 1 (1,1 km directa vía Sta. Rosa del Tejar) */}
              <path
                d="M 340 175 Q 415 112 490 112 L 542 130"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="5.5"
                strokeLinecap="round"
              />
              {/* Ruta 2 (1,3 km pasando junto a El Gran Jardín) */}
              <path
                d="M 250 205 Q 355 232 465 186 Q 515 164 542 130"
                fill="none"
                stroke="#f59e0b"
                strokeWidth="5"
                strokeDasharray="10 6"
                strokeLinecap="round"
              />
              {/* Continuación hacia punto de referencia separado (El Alpargate) */}
              <path
                d="M 542 130 L 628 84"
                fill="none"
                stroke="#64748b"
                strokeWidth="3.5"
                strokeDasharray="5 5"
              />

              {/* Punto A: Polideportivo de Los Ceibos */}
              <circle cx="76" cy="190" r="10" fill="#38bdf8" stroke="#fff" strokeWidth="2.5" />
              <text x="42" y="166" fill="#e2e8f0" fontSize="13" fontWeight="700">
                Polideportivo Los Ceibos
              </text>
              <text x="42" y="280" fill="#94a3b8" fontSize="11">
                Salida por Av. El Retorno
              </text>

              {/* Tramo común y referencia */}
              <text x="148" y="182" fill="#bae6fd" fontSize="12" fontWeight="600">
                Av. Río Aguarico
              </text>
              <circle cx="348" cy="218" r="4.5" fill="#cbd5e1" />
              <text x="275" y="252" fill="#cbd5e1" fontSize="10.5">
                El Gran Jardín Eventos
              </text>

              {/* Bifurcación */}
              <circle cx="340" cy="175" r="6" fill="#f8fafc" />
              <text x="352" y="102" fill="#7dd3fc" fontSize="11.5" fontWeight="700">
                Ruta 1,1 km · 4 min (Principal)
              </text>
              <text x="412" y="232" fill="#fcd34d" fontSize="11.5" fontWeight="700">
                Ruta 1,3 km · 4 min (Alterna)
              </text>

              {/* Pin de la Obra (Casa 1 / La Pradera 2) */}
              <circle cx="542" cy="130" r="11" fill="#e07a42" stroke="#fff" strokeWidth="3" />
              <text x="448" y="64" fill="#fed7aa" fontSize="13" fontWeight="700">
                Casa 1 · La Pradera 2
              </text>
              <text x="448" y="80" fill="#cbd5e1" fontSize="10.5">
                Vía Sta. Rosa del Tejar
              </text>

              {/* Punto de referencia separado: Alpargate de los Tejares */}
              <circle cx="628" cy="84" r="7" fill="#94a3b8" stroke="#fff" strokeWidth="2" />
              <text x="518" y="36" fill="#cbd5e1" fontSize="11.5" fontWeight="600">
                El Alpargate de los Tejares
              </text>
              <text x="546" y="51" fill="#94a3b8" fontSize="10">
                (Referencia separada)
              </text>
            </svg>
          </div>
        )}

        <div
          className="panel-row"
          style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.1)' }}
        >
          <span className="helper-note">
            El pin de la obra se mantiene separado del punto de referencia del Alpargate de los
            Tejares.
          </span>
          <div className="chip-grid">
            <a className="btn" href={access.startPinUrl} target="_blank" rel="noreferrer">
              <MapPin size={14} />
              Pin Polideportivo
              <ExternalLink size={13} />
            </a>
            <a className="btn btn--primary" href={access.sitePinUrl} target="_blank" rel="noreferrer">
              <MapPin size={14} />
              Pin de la Obra
              <ExternalLink size={13} />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
