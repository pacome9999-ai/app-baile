import { useCallback, useEffect, useImperativeHandle, useRef, useState, forwardRef } from 'react';
import {
  Film,
  FlipHorizontal2,
  Link2,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  RotateCw,
  Trash2,
  Upload,
  X,
  Youtube,
} from 'lucide-react';
import { formatSeconds } from '../utils/timeParser';
import { extractYouTubeId } from '../utils/youtube';

// Declaraciones mínimas para YouTube IFrame API
declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement | string,
        config: {
          videoId: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (event: { target: YTPlayerInstance }) => void;
            onStateChange?: (event: { data: number; target: YTPlayerInstance }) => void;
          };
        }
      ) => YTPlayerInstance;
      PlayerState?: {
        PLAYING: number;
        PAUSED: number;
        ENDED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  setPlaybackRate: (rate: number) => void;
  getPlayerState: () => number;
  destroy: () => void;
}

let ytApiPromise: Promise<void> | null = null;
function loadYouTubeApi(): Promise<void> {
  if (window.YT?.Player) return Promise.resolve();
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prevCallback?.();
      resolve();
    };
    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        ytApiPromise = null;
        reject(new Error('No se pudo cargar YouTube IFrame API.'));
      };
      document.head.appendChild(script);
    }
  });
  return ytApiPromise;
}

export interface VideoPlayerHandle {
  seekTo: (seconds: number) => void;
  getCurrentTime: () => number;
  hasActiveMedia: () => boolean;
}

interface VideoPlayerProps {
  stepId: string;
  sourceType: 'local' | 'youtube' | 'none';
  localVideoBlob: Blob | null;
  localVideoName?: string;
  youtubeId?: string | null;
  youtubeLabel?: string;
  onUploadLocalVideo: (file: File) => Promise<void>;
  onRemoveLocalVideo: () => Promise<void>;
  onQuickAddYouTube: (url: string) => Promise<void>;
  onSelectLocalSource?: () => void;
  hasLocalVideo: boolean;
}

const SPEEDS = [0.5, 0.75, 1] as const;

export const VideoPlayer = forwardRef<VideoPlayerHandle, VideoPlayerProps>(
  function VideoPlayer(
    {
      stepId,
      sourceType,
      localVideoBlob,
      localVideoName,
      youtubeId,
      youtubeLabel,
      onUploadLocalVideo,
      onRemoveLocalVideo,
      onQuickAddYouTube,
      onSelectLocalSource,
      hasLocalVideo,
    },
    ref
  ) {
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const ytHostRef = useRef<HTMLDivElement | null>(null);
    const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    const [localUrl, setLocalUrl] = useState<string | null>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [speed, setSpeed] = useState<number>(1);
    const [mirror, setMirror] = useState(false);
    const [loopA, setLoopA] = useState<number | null>(null);
    const [loopB, setLoopB] = useState<number | null>(null);
    const [ytUrlInput, setYtUrlInput] = useState('');
    const [ytError, setYtError] = useState<string | null>(null);
    const [ytReady, setYtReady] = useState(false);
    const [ytApiError, setYtApiError] = useState<string | null>(null);

    const sourceKey =
      sourceType === 'local'
        ? `${stepId}:local:${localVideoName ?? ''}:${localVideoBlob?.size ?? 0}`
        : sourceType === 'youtube'
        ? `${stepId}:yt:${youtubeId ?? ''}`
        : `${stepId}:none`;

    // Crear y revocar ObjectURL para vídeo local
    useEffect(() => {
      if (sourceType !== 'local' || !localVideoBlob) {
        setLocalUrl(null);
        return;
      }
      const url = URL.createObjectURL(localVideoBlob);
      setLocalUrl(url);
      return () => {
        URL.revokeObjectURL(url);
      };
    }, [sourceType, localVideoBlob]);

    // Reiniciar bucle A-B y tiempos al cambiar de paso o de vídeo
    useEffect(() => {
      setLoopA(null);
      setLoopB(null);
      setCurrentTime(0);
      setDuration(0);
      setIsPlaying(false);
      setYtApiError(null);
    }, [sourceKey]);

    // Inicializar / destruir reproductor YouTube IFrame API
    useEffect(() => {
      if (sourceType !== 'youtube' || !youtubeId) {
        setYtReady(false);
        if (ytPlayerRef.current) {
          try {
            ytPlayerRef.current.destroy();
          } catch {
            // ignorar
          }
          ytPlayerRef.current = null;
        }
        return;
      }

      let cancelled = false;
      setYtReady(false);
      setYtApiError(null);

      loadYouTubeApi()
        .then(() => {
          if (cancelled || !ytHostRef.current || !window.YT?.Player) return;
          if (ytPlayerRef.current) {
            try {
              ytPlayerRef.current.destroy();
            } catch {
              // ignorar
            }
            ytPlayerRef.current = null;
          }

          ytHostRef.current.innerHTML = '';
          const mount = document.createElement('div');
          ytHostRef.current.appendChild(mount);

          ytPlayerRef.current = new window.YT.Player(mount, {
            videoId: youtubeId,
            playerVars: {
              rel: 0,
              modestbranding: 1,
              playsinline: 1,
              origin: window.location.origin,
            },
            events: {
              onReady: (e) => {
                if (cancelled) return;
                setYtReady(true);
                setDuration(e.target.getDuration() || 0);
                try {
                  e.target.setPlaybackRate(speed);
                } catch {
                  // ignorar
                }
              },
              onStateChange: (e) => {
                if (cancelled) return;
                const playing = e.data === (window.YT?.PlayerState?.PLAYING ?? 1);
                setIsPlaying(playing);
                const d = e.target.getDuration();
                if (d > 0) setDuration(d);
              },
            },
          });
        })
        .catch(() => {
          if (!cancelled) {
            setYtApiError('No se pudo cargar YouTube (sin conexión o bloqueado).');
          }
        });

      return () => {
        cancelled = true;
        if (ytPlayerRef.current) {
          try {
            ytPlayerRef.current.destroy();
          } catch {
            // ignorar
          }
          ytPlayerRef.current = null;
        }
      };
    }, [sourceType, youtubeId]);

    // Aplicar velocidad cuando cambia
    useEffect(() => {
      if (sourceType === 'local' && videoRef.current) {
        videoRef.current.playbackRate = speed;
      } else if (sourceType === 'youtube' && ytPlayerRef.current && ytReady) {
        try {
          ytPlayerRef.current.setPlaybackRate(speed);
        } catch {
          // ignorar
        }
      }
    }, [speed, sourceType, ytReady]);

    const readCurrentTime = useCallback((): number => {
      if (sourceType === 'local' && videoRef.current) {
        return videoRef.current.currentTime || 0;
      }
      if (sourceType === 'youtube' && ytPlayerRef.current && ytReady) {
        try {
          return ytPlayerRef.current.getCurrentTime() || 0;
        } catch {
          return currentTime;
        }
      }
      return 0;
    }, [sourceType, ytReady, currentTime]);

    const seekTo = useCallback(
      (seconds: number) => {
        const clamped = Math.max(0, seconds);
        if (sourceType === 'local' && videoRef.current) {
          const maxDur = videoRef.current.duration;
          videoRef.current.currentTime =
            Number.isFinite(maxDur) && maxDur > 0 ? Math.min(clamped, maxDur) : clamped;
          setCurrentTime(videoRef.current.currentTime);
        } else if (sourceType === 'youtube' && ytPlayerRef.current && ytReady) {
          try {
            ytPlayerRef.current.seekTo(clamped, true);
            setCurrentTime(clamped);
          } catch {
            // ignorar
          }
        }
      },
      [sourceType, ytReady]
    );

    const togglePlay = useCallback(() => {
      if (sourceType === 'local' && videoRef.current) {
        if (videoRef.current.paused) {
          videoRef.current.play().catch(() => {});
        } else {
          videoRef.current.pause();
        }
      } else if (sourceType === 'youtube' && ytPlayerRef.current && ytReady) {
        try {
          const state = ytPlayerRef.current.getPlayerState();
          if (state === (window.YT?.PlayerState?.PLAYING ?? 1)) {
            ytPlayerRef.current.pauseVideo();
          } else {
            ytPlayerRef.current.playVideo();
          }
        } catch {
          // ignorar
        }
      }
    }, [sourceType, ytReady]);

    // Actualizar tiempo actual en YouTube y ejecutar intervalo del bucle A-B
    useEffect(() => {
      if (sourceType === 'none') return;

      const intervalId = window.setInterval(() => {
        let t = 0;
        if (sourceType === 'local' && videoRef.current) {
          t = videoRef.current.currentTime || 0;
          setCurrentTime(t);
          if (Number.isFinite(videoRef.current.duration)) {
            setDuration(videoRef.current.duration);
          }
        } else if (sourceType === 'youtube' && ytPlayerRef.current && ytReady) {
          try {
            t = ytPlayerRef.current.getCurrentTime() || 0;
            setCurrentTime(t);
            const d = ytPlayerRef.current.getDuration();
            if (d > 0) setDuration(d);
          } catch {
            // ignorar
          }
        }

        // Bucle A-B
        if (loopA !== null && loopB !== null && loopB > loopA && t >= loopB) {
          seekTo(loopA);
        }
      }, 150);

      return () => {
        window.clearInterval(intervalId);
      };
    }, [sourceKey, sourceType, ytReady, loopA, loopB, seekTo]);

    // Atajos de teclado (Espacio, ←/→ ±3s, M), desactivados en inputs/textareas
    useEffect(() => {
      const handleKeyDown = (e: KeyboardEvent) => {
        const target = e.target as HTMLElement | null;
        if (
          target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.isContentEditable)
        ) {
          return;
        }
        if (e.ctrlKey || e.metaKey || e.altKey) return;

        if (e.code === 'Space') {
          if (sourceType !== 'none') {
            e.preventDefault();
            togglePlay();
          }
        } else if (e.code === 'ArrowLeft') {
          if (sourceType !== 'none') {
            e.preventDefault();
            seekTo(readCurrentTime() - 3);
          }
        } else if (e.code === 'ArrowRight') {
          if (sourceType !== 'none') {
            e.preventDefault();
            seekTo(readCurrentTime() + 3);
          }
        } else if (e.key === 'm' || e.key === 'M') {
          e.preventDefault();
          setMirror((prev) => !prev);
        }
      };

      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }, [sourceType, togglePlay, seekTo, readCurrentTime]);

    useImperativeHandle(ref, () => ({
      seekTo: (seconds: number) => {
        seekTo(seconds);
      },
      getCurrentTime: readCurrentTime,
      hasActiveMedia: () => sourceType !== 'none',
    }));

    const handleSetA = () => {
      const t = readCurrentTime();
      setLoopA(t);
      if (loopB !== null && t >= loopB) {
        setLoopB(null);
      }
    };

    const handleSetB = () => {
      const t = readCurrentTime();
      if (loopA === null) {
        setLoopA(0);
        setLoopB(Math.max(0.5, t));
      } else if (t > loopA + 0.3) {
        setLoopB(t);
      }
    };

    const handleClearLoop = () => {
      setLoopA(null);
      setLoopB(null);
    };

    const handleFilePicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      await onUploadLocalVideo(file);
    };

    const handleQuickYtSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      const id = extractYouTubeId(ytUrlInput);
      if (!id) {
        setYtError('Introduce una URL o ID válido de YouTube.');
        return;
      }
      setYtError(null);
      await onQuickAddYouTube(ytUrlInput.trim());
      setYtUrlInput('');
    };

    const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
    const loopAPct = duration > 0 && loopA !== null ? Math.min(100, (loopA / duration) * 100) : null;
    const loopBPct = duration > 0 && loopB !== null ? Math.min(100, (loopB / duration) * 100) : null;

    return (
      <section className="rounded-2xl bg-[#131724] border border-slate-800/80 overflow-hidden">
        <input
          ref={fileInputRef}
          type="file"
          accept="video/*"
          className="hidden"
          onChange={handleFilePicked}
        />

        {/* Cabecera de fuente */}
        <div className="px-4 py-3 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {sourceType === 'local' ? (
              <>
                <Film className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="text-xs font-medium text-emerald-200 truncate">
                  {localVideoName || 'Vídeo local'}
                </span>
              </>
            ) : sourceType === 'youtube' ? (
              <>
                <Youtube className="w-4 h-4 text-red-400 shrink-0" />
                <span className="text-xs font-medium text-red-200 truncate">
                  {youtubeLabel || 'Referencia YouTube'}
                </span>
              </>
            ) : (
              <span className="text-xs font-medium text-slate-400">Sin vídeo cargado</span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {hasLocalVideo && sourceType !== 'local' && onSelectLocalSource && (
              <button
                type="button"
                onClick={onSelectLocalSource}
                className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-[11px] font-medium cursor-pointer"
              >
                Usar vídeo local
              </button>
            )}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
            >
              <Upload className="w-3 h-3" />
              <span>{hasLocalVideo ? 'Cambiar local' : 'Subir vídeo'}</span>
            </button>
            {hasLocalVideo && (
              <button
                type="button"
                onClick={onRemoveLocalVideo}
                title="Eliminar vídeo local de IndexedDB"
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Área del reproductor */}
        <div className="relative aspect-video bg-[#07090e] overflow-hidden">
          {sourceType === 'local' && localUrl ? (
            <div
              className="w-full h-full transition-transform duration-300"
              style={{ transform: mirror ? 'scaleX(-1)' : 'none' }}
            >
              <video
                ref={videoRef}
                src={localUrl}
                playsInline
                preload="metadata"
                onClick={togglePlay}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onLoadedMetadata={(e) => {
                  const vid = e.currentTarget;
                  setDuration(vid.duration || 0);
                  vid.playbackRate = speed;
                }}
                onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                className="w-full h-full object-contain cursor-pointer"
              />
            </div>
          ) : sourceType === 'youtube' && youtubeId ? (
            <div
              className="w-full h-full transition-transform duration-300"
              style={{ transform: mirror ? 'scaleX(-1)' : 'none' }}
            >
              <div
                ref={ytHostRef}
                className="w-full h-full [&>iframe]:w-full [&>iframe]:h-full"
              />
              {ytApiError && (
                <div className="absolute inset-0 flex items-center justify-center bg-slate-950/90 p-6 text-center text-sm text-rose-200">
                  {ytApiError}
                </div>
              )}
            </div>
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-5 text-center gap-4 bg-gradient-to-br from-slate-900/90 via-[#0c101b] to-rose-950/20">
              <div className="h-14 w-14 rounded-2xl bg-slate-800/80 border border-slate-700/80 flex items-center justify-center text-rose-400">
                <Film className="w-7 h-7" />
              </div>
              <div className="max-w-sm space-y-1">
                <p className="text-sm font-semibold text-white">
                  Añade un vídeo para estudiar esta secuencia
                </p>
                <p className="text-xs text-slate-400">
                  Sube un archivo local (se guarda offline en tu dispositivo) o pega un enlace de YouTube.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-violet-600 hover:from-rose-500 hover:to-violet-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-lg shadow-rose-900/30 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Subir vídeo local</span>
                </button>
              </div>

              <form
                onSubmit={handleQuickYtSubmit}
                className="w-full max-w-md flex items-center gap-2"
              >
                <div className="relative flex-1">
                  <Link2 className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={ytUrlInput}
                    onChange={(e) => setYtUrlInput(e.target.value)}
                    placeholder="Pega enlace de YouTube..."
                    className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                  />
                </div>
                <button
                  type="submit"
                  className="px-3 py-2 rounded-xl bg-red-600/80 hover:bg-red-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Cargar
                </button>
              </form>
              {ytError && <p className="text-[11px] text-rose-400">{ytError}</p>}
            </div>
          )}

          {/* Indicador de Modo Espejo */}
          {mirror && sourceType !== 'none' && (
            <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-violet-600/85 backdrop-blur-md text-white text-[10px] font-semibold uppercase tracking-wide flex items-center gap-1 pointer-events-none">
              <FlipHorizontal2 className="w-3 h-3" />
              Espejo activo
            </div>
          )}
        </div>

        {/* Barra de progreso con marcas A-B */}
        <div className="px-4 pt-3 pb-1">
          <div
            className="relative h-2.5 rounded-full bg-slate-800 cursor-pointer overflow-hidden"
            onClick={(e) => {
              if (!duration) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
              seekTo(ratio * duration);
            }}
          >
            {loopAPct !== null && loopBPct !== null && loopBPct > loopAPct && (
              <div
                className="absolute inset-y-0 bg-amber-400/35 border-x border-amber-400"
                style={{ left: `${loopAPct}%`, width: `${loopBPct - loopAPct}%` }}
              />
            )}
            <div
              className="absolute inset-y-0 left-0 bg-gradient-to-r from-rose-500 to-violet-500 rounded-full"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mt-1">
            <span>{formatSeconds(currentTime)}</span>
            <span>{formatSeconds(duration)}</span>
          </div>
        </div>

        {/* Controles de estudio */}
        <div className="px-4 pb-4 pt-1 flex flex-wrap items-center justify-between gap-2">
          {/* Reproducción */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => seekTo(readCurrentTime() - 3)}
              disabled={sourceType === 'none'}
              title="Retroceder 3 segundos (←)"
              className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 disabled:opacity-40 text-slate-200 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={togglePlay}
              disabled={sourceType === 'none'}
              title="Reproducir / Pausar (Espacio)"
              className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white font-semibold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
              <span>{isPlaying ? 'Pausa' : 'Play'}</span>
            </button>
            <button
              type="button"
              onClick={() => seekTo(readCurrentTime() + 3)}
              disabled={sourceType === 'none'}
              title="Avanzar 3 segundos (→)"
              className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 disabled:opacity-40 text-slate-200 transition-colors cursor-pointer"
            >
              <RotateCw className="w-4 h-4" />
            </button>
          </div>

          {/* Velocidad + Modo Espejo */}
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="inline-flex rounded-xl bg-slate-900 border border-slate-800 p-0.5">
              {SPEEDS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSpeed(s)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    speed === s
                      ? 'bg-slate-700 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setMirror((prev) => !prev)}
              title="Activar / Desactivar Modo Espejo (M)"
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold inline-flex items-center gap-1.5 border transition-all cursor-pointer ${
                mirror
                  ? 'bg-violet-500/25 border-violet-400/50 text-violet-200'
                  : 'bg-slate-800/80 border-slate-700/70 text-slate-300 hover:text-white'
              }`}
            >
              <FlipHorizontal2 className="w-3.5 h-3.5" />
              <span>Espejo</span>
            </button>
          </div>

          {/* Bucle A-B */}
          <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-800/60">
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 mr-0.5">
              <Repeat className="w-3.5 h-3.5 text-amber-400" />
              Bucle:
            </span>
            <button
              type="button"
              onClick={handleSetA}
              disabled={sourceType === 'none'}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer disabled:opacity-40 ${
                loopA !== null
                  ? 'bg-amber-500/20 border-amber-400/40 text-amber-200'
                  : 'bg-slate-800/80 border-slate-700/60 text-slate-300 hover:text-white'
              }`}
            >
              A {loopA !== null ? formatSeconds(loopA) : '—'}
            </button>
            <button
              type="button"
              onClick={handleSetB}
              disabled={sourceType === 'none'}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer disabled:opacity-40 ${
                loopB !== null
                  ? 'bg-amber-500/20 border-amber-400/40 text-amber-200'
                  : 'bg-slate-800/80 border-slate-700/60 text-slate-300 hover:text-white'
              }`}
            >
              B {loopB !== null ? formatSeconds(loopB) : '—'}
            </button>
            {(loopA !== null || loopB !== null) && (
              <button
                type="button"
                onClick={handleClearLoop}
                title="Limpiar bucle A-B"
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 border border-slate-700/60 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </section>
    );
  }
);
