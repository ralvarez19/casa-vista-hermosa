import { useState } from 'react';
import { ExternalLink, Film, Map, MapPin, X } from 'lucide-react';
import { PROJECT_CONFIG } from '../config/projectConfig';

interface HowToGetModalProps {
  open: boolean;
  onClose: () => void;
}

export function HowToGetModal({ open, onClose }: HowToGetModalProps) {
  const [viewMode, setViewMode] = useState<'video' | 'croquis'>('video');
  const [videoFailed, setVideoFailed] = useState(false);

  if (!open) return null;

  const { access } = PROJECT_CONFIG;
  const showCroquis = viewMode === 'croquis' || videoFailed;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="how-to-get-title"
      onClick={onClose}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 id="how-to-get-title">Cómo llegar a Casa 1 · El Tejar, Ibarra</h2>
            <div className="helper-note">
              Dos accesos desde el {access.startPointName} por {access.sharedRoadName} hasta antes
              de El Alpargate de los Tejares.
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

        <div className="chip-grid" style={{ marginBottom: 12 }}>
          <button
            type="button"
            className={`btn ${!showCroquis ? 'btn--primary' : ''}`}
            onClick={() => setViewMode('video')}
            disabled={videoFailed}
          >
            <Film size={15} />
            Clip de accesos animados
          </button>
          <button
            type="button"
            className={`btn ${showCroquis ? 'btn--primary' : ''}`}
            onClick={() => setViewMode('croquis')}
          >
            <Map size={15} />
            Croquis de rutas
          </button>
        </div>

        {!showCroquis ? (
          <video
            className="route-video"
            src={access.videoUrl}
            controls
            autoPlay
            muted
            loop
            playsInline
            onError={() => setVideoFailed(true)}
          />
        ) : (
          <div className="route-svg-box">
            <svg
              viewBox="0 0 680 310"
              style={{ width: '100%', height: 'auto', display: 'block' }}
              role="img"
              aria-label="Croquis de accesos desde Polideportivo de Los Ceibos hasta Casa 1 antes del Alpargate de los Tejares"
            >
              <rect x="0" y="0" width="680" height="310" rx="10" fill="#0f172a" />
              {/* Tramo común Río Aguarico */}
              <path
                d="M 75 240 L 245 205 L 335 170"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="7"
                strokeLinecap="round"
              />
              {/* Ruta 1 (directa vía Santa Rosa del Tejar) */}
              <path
                d="M 335 170 Q 410 115 485 110 L 535 108"
                fill="none"
                stroke="#f59e0b"
                strokeWidth="5"
                strokeLinecap="round"
              />
              {/* Ruta 2 (acceso alterno cercano a vía Santa Rosa del Tejar) */}
              <path
                d="M 335 170 Q 430 205 495 162 L 535 108"
                fill="none"
                stroke="#4ade80"
                strokeWidth="5"
                strokeDasharray="10 6"
                strokeLinecap="round"
              />
              {/* Continuación hacia punto de referencia separado (El Alpargate) */}
              <path
                d="M 535 108 L 625 76"
                fill="none"
                stroke="#64748b"
                strokeWidth="3.5"
                strokeDasharray="5 5"
              />

              {/* Punto de salida: Polideportivo de Los Ceibos */}
              <circle cx="75" cy="240" r="10" fill="#38bdf8" stroke="#fff" strokeWidth="2.5" />
              <text x="50" y="272" fill="#e2e8f0" fontSize="13" fontWeight="700">
                Polideportivo de Los Ceibos
              </text>
              <text x="50" y="288" fill="#94a3b8" fontSize="11">
                Punto de salida
              </text>

              {/* Tramo común */}
              <text x="165" y="192" fill="#bae6fd" fontSize="12" fontWeight="600">
                Av. Río Aguarico (tramo común)
              </text>

              {/* Bifurcación */}
              <circle cx="335" cy="170" r="6" fill="#f8fafc" />
              <text x="198" y="232" fill="#cbd5e1" fontSize="11">
                Bifurcación hacia vía Santa Rosa del Tejar
              </text>
              <text x="392" y="102" fill="#fcd34d" fontSize="11" fontWeight="600">
                Acceso 1
              </text>
              <text x="415" y="205" fill="#86efac" fontSize="11" fontWeight="600">
                Acceso 2
              </text>

              {/* Pin de la Obra (Casa 1) */}
              <circle cx="535" cy="108" r="11" fill="#e07a42" stroke="#fff" strokeWidth="3" />
              <text x="445" y="75" fill="#fed7aa" fontSize="13" fontWeight="700">
                Casa 1 (Obra)
              </text>
              <text x="445" y="90" fill="#cbd5e1" fontSize="10.5">
                Poco antes del Alpargate
              </text>

              {/* Punto de referencia separado: Alpargate de los Tejares */}
              <circle cx="625" cy="76" r="7" fill="#94a3b8" stroke="#fff" strokeWidth="2" />
              <text x="515" y="42" fill="#cbd5e1" fontSize="11.5" fontWeight="600">
                El Alpargate de los Tejares
              </text>
              <text x="540" y="56" fill="#94a3b8" fontSize="10">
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
            <a
              className="btn"
              href={access.startPinUrl}
              target="_blank"
              rel="noreferrer"
            >
              <MapPin size={14} />
              Pin Polideportivo
              <ExternalLink size={13} />
            </a>
            <a
              className="btn btn--primary"
              href={access.sitePinUrl}
              target="_blank"
              rel="noreferrer"
            >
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
