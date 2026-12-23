import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ExternalLink,
  Music,
  Pencil,
  Play,
  Plus,
  Search,
  Star,
  Timer,
  Trash2,
  Youtube,
} from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { SmartNotes } from '../components/SmartNotes';
import { VideoPlayer, type VideoPlayerHandle } from '../components/VideoPlayer';
import { db } from '../db/database';
import {
  LEVEL_META,
  STYLE_META,
  type DanceStep,
  type StepNotes,
  type VideoRef,
} from '../types/dance';
import { formatSeconds } from '../utils/timeParser';
import {
  buildYouTubeSearchUrl,
  extractYouTubeId,
  getYouTubeThumbnailUrl,
  getYouTubeWatchUrl,
} from '../utils/youtube';

interface StudyPageProps {
  step: DanceStep;
  onBack: () => void;
  onEditStep: (step: DanceStep) => void;
  onDeleteStep: (step: DanceStep) => void;
  onToggleFavorite: (step: DanceStep) => void;
  onApplyToMetronome: (bpm: number, timeSignature: '3/4' | '4/4') => void;
}

export function StudyPage({
  step,
  onBack,
  onEditStep,
  onDeleteStep,
  onToggleFavorite,
  onApplyToMetronome,
}: StudyPageProps) {
  const playerRef = useRef<VideoPlayerHandle | null>(null);
  const [newRefUrl, setNewRefUrl] = useState('');
  const [newRefLabel, setNewRefLabel] = useState('');
  const [refError, setRefError] = useState<string | null>(null);
  const [lastSeekFeedback, setLastSeekFeedback] = useState<string | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);

  const localVideoRecord = useLiveQuery(
    async () => {
      if (!step.localVideoId) return null;
      return (await db.videos.get(step.localVideoId)) ?? null;
    },
    [step.localVideoId]
  );

  useEffect(() => {
    setLastSeekFeedback(null);
    setRefError(null);
    setNewRefUrl('');
    setNewRefLabel('');
  }, [step.id]);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
    };
  }, []);

  const showSeekFeedback = (msg: string) => {
    setLastSeekFeedback(msg);
    if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = window.setTimeout(() => setLastSeekFeedback(null), 3500);
  };

  const handleSaveNotes = async (nextNotes: StepNotes) => {
    await db.steps.update(step.id, {
      notes: nextNotes,
      updatedAt: Date.now(),
    });
  };

  const handleUploadLocalVideo = async (file: File) => {
    const videoId = `vid-${step.id}-${Date.now()}`;
    await db.transaction('rw', db.videos, db.steps, async () => {
      if (step.localVideoId) {
        await db.videos.delete(step.localVideoId);
      }
      await db.videos.put({
        id: videoId,
        stepId: step.id,
        name: file.name,
        mimeType: file.type || 'video/mp4',
        size: file.size,
        blob: file,
        createdAt: Date.now(),
      });
      await db.steps.update(step.id, {
        localVideoId: videoId,
        localVideoName: file.name,
        localVideoSize: file.size,
        activeSource: { type: 'local' },
        updatedAt: Date.now(),
      });
    });
  };

  const handleRemoveLocalVideo = async () => {
    if (!step.localVideoId) return;
    if (!window.confirm('¿Eliminar el vídeo local guardado en IndexedDB?')) return;
    await db.transaction('rw', db.videos, db.steps, async () => {
      await db.videos.delete(step.localVideoId!);
      const nextSource =
        step.youtubeRefs.length > 0
          ? { type: 'youtube' as const, refId: step.youtubeRefs[0].id }
          : { type: 'none' as const };
      await db.steps.update(step.id, {
        localVideoId: undefined,
        localVideoName: undefined,
        localVideoSize: undefined,
        activeSource: nextSource,
        updatedAt: Date.now(),
      });
    });
  };

  const addYouTubeRef = async (rawUrl: string, rawLabel?: string): Promise<boolean> => {
    const youtubeId = extractYouTubeId(rawUrl);
    if (!youtubeId) {
      setRefError('Enlace de YouTube no válido. Usa un enlace watch?v=, youtu.be/ o shorts/.');
      return false;
    }

    const refItem: VideoRef = {
      id: `yt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: rawLabel?.trim() || `Referencia #${(step.youtubeRefs?.length ?? 0) + 1}`,
      url: getYouTubeWatchUrl(youtubeId),
      youtubeId,
      addedAt: Date.now(),
    };

    const nextRefs = [...(step.youtubeRefs ?? []), refItem];
    await db.steps.update(step.id, {
      youtubeRefs: nextRefs,
      activeSource: { type: 'youtube', refId: refItem.id },
      updatedAt: Date.now(),
    });
    setRefError(null);
    return true;
  };

  const handleAddRefSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await addYouTubeRef(newRefUrl, newRefLabel);
    if (ok) {
      setNewRefUrl('');
      setNewRefLabel('');
    }
  };

  const handlePlayYouTubeRef = async (refItem: VideoRef) => {
    await db.steps.update(step.id, {
      activeSource: { type: 'youtube', refId: refItem.id },
      updatedAt: Date.now(),
    });
  };

  const handleSelectLocalSource = async () => {
    if (!step.localVideoId) return;
    await db.steps.update(step.id, {
      activeSource: { type: 'local' },
      updatedAt: Date.now(),
    });
  };

  const handleDeleteYouTubeRef = async (refId: string) => {
    const nextRefs = (step.youtubeRefs ?? []).filter((r) => r.id !== refId);
    let nextSource = step.activeSource;
    if (step.activeSource.type === 'youtube' && step.activeSource.refId === refId) {
      if (step.localVideoId) {
        nextSource = { type: 'local' };
      } else if (nextRefs.length > 0) {
        nextSource = { type: 'youtube', refId: nextRefs[0].id };
      } else {
        nextSource = { type: 'none' };
      }
    }
    await db.steps.update(step.id, {
      youtubeRefs: nextRefs,
      activeSource: nextSource,
      updatedAt: Date.now(),
    });
  };

  const handleSeekFromNote = (seconds: number) => {
    const formatted = formatSeconds(seconds, true);
    if (playerRef.current?.hasActiveMedia()) {
      playerRef.current.seekTo(seconds);
      showSeekFeedback(`Saltado a ${formatted} en el vídeo activo.`);
    } else {
      showSeekFeedback(`Marca ${formatted} lista: carga un vídeo local o de YouTube para saltar.`);
    }
  };

  const activeYoutubeRef =
    step.activeSource.type === 'youtube'
      ? step.youtubeRefs?.find((r) => r.id === (step.activeSource as { type: 'youtube'; refId: string }).refId) ??
        null
      : null;

  const resolvedSourceType: 'local' | 'youtube' | 'none' =
    step.activeSource.type === 'local' && step.localVideoId
      ? 'local'
      : activeYoutubeRef
      ? 'youtube'
      : step.localVideoId
      ? 'local'
      : 'none';

  const styleMeta = STYLE_META[step.style];
  const levelMeta = LEVEL_META[step.level];
  const smartSearchUrl = buildYouTubeSearchUrl(step.style, step.title);
  const stepBpm = step.bpm ?? styleMeta.defaultBpm;
  const stepSig = step.timeSignature ?? styleMeta.timeSignature;

  return (
    <div className="space-y-5">
      {/* Barra superior de ficha */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="p-2 rounded-xl bg-[#131724] hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white transition-colors shrink-0 cursor-pointer"
            title="Volver al catálogo"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 mb-1">
              <span
                className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${styleMeta.bg} ${styleMeta.color} ${styleMeta.border}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${styleMeta.dot}`} />
                {step.style}
              </span>
              <span
                className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full border ${levelMeta.bg} ${levelMeta.color} ${levelMeta.border}`}
              >
                {step.level}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight truncate">
              {step.title}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onApplyToMetronome(stepBpm, stepSig)}
            title="Cargar este tempo en el metrónomo"
            className="px-3 py-2 rounded-xl bg-[#131724] hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-rose-200 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Timer className="w-3.5 h-3.5 text-rose-400" />
            <span>{stepBpm} BPM · {stepSig}</span>
          </button>
          <button
            type="button"
            onClick={() => onToggleFavorite(step)}
            title={step.favorite ? 'Quitar de favoritos' : 'Añadir a favoritos'}
            className={`p-2 rounded-xl border transition-colors cursor-pointer ${
              step.favorite
                ? 'bg-amber-500/15 border-amber-400/40 text-amber-300'
                : 'bg-[#131724] border-slate-800 text-slate-400 hover:text-amber-300'
            }`}
          >
            <Star className={`w-4 h-4 ${step.favorite ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => onEditStep(step)}
            title="Editar metadatos del paso"
            className="p-2 rounded-xl bg-[#131724] hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white cursor-pointer"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onDeleteStep(step)}
            title="Eliminar paso"
            className="p-2 rounded-xl bg-[#131724] hover:bg-rose-500/15 border border-slate-800 text-slate-400 hover:text-rose-400 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Layout de 2 columnas en escritorio */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Columna izquierda: Reproductor + Inspiración y Referencias en YouTube */}
        <div className="xl:col-span-7 space-y-5 min-w-0">
          <VideoPlayer
            ref={playerRef}
            stepId={step.id}
            sourceType={resolvedSourceType}
            localVideoBlob={localVideoRecord?.blob ?? null}
            localVideoName={localVideoRecord?.name ?? step.localVideoName}
            youtubeId={activeYoutubeRef?.youtubeId ?? null}
            youtubeLabel={activeYoutubeRef?.label}
            hasLocalVideo={Boolean(step.localVideoId)}
            onSelectLocalSource={handleSelectLocalSource}
            onUploadLocalVideo={handleUploadLocalVideo}
            onRemoveLocalVideo={handleRemoveLocalVideo}
            onQuickAddYouTube={async (url) => {
              await addYouTubeRef(url);
            }}
          />

          {/* Sección obligatoria: Inspiración y Referencias en YouTube */}
          <section className="rounded-2xl bg-[#131724] border border-slate-800/80 overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2">
                <Youtube className="w-5 h-5 text-red-400 shrink-0" />
                <div>
                  <h2 className="text-base font-semibold text-white leading-tight">
                    Inspiración y Referencias en YouTube
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Guarda múltiples versiones y cárgalas en el reproductor principal
                  </p>
                </div>
              </div>

              <a
                href={smartSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-xl bg-red-600/20 hover:bg-red-600/30 border border-red-500/35 text-red-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Buscar "{step.style} {step.title}"</span>
                <ExternalLink className="w-3 h-3 opacity-75" />
              </a>
            </div>

            <div className="p-4 sm:p-5 space-y-4">
              {/* Formulario para añadir referencia */}
              <form
                onSubmit={handleAddRefSubmit}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2"
              >
                <input
                  type="text"
                  value={newRefUrl}
                  onChange={(e) => setNewRefUrl(e.target.value)}
                  placeholder="URL de YouTube (watch?v=, youtu.be/, shorts/)..."
                  className="sm:col-span-6 px-3 py-2 rounded-xl bg-slate-900/90 border border-slate-700/80 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                />
                <input
                  type="text"
                  value={newRefLabel}
                  onChange={(e) => setNewRefLabel(e.target.value)}
                  placeholder="Etiqueta (ej. Tutorial lento)"
                  className="sm:col-span-4 px-3 py-2 rounded-xl bg-slate-900/90 border border-slate-700/80 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                />
                <button
                  type="submit"
                  className="sm:col-span-2 px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Añadir</span>
                </button>
              </form>

              {refError && <p className="text-xs text-rose-400">{refError}</p>}

              {/* Lista de referencias */}
              {step.youtubeRefs && step.youtubeRefs.length > 0 ? (
                <div className="space-y-2">
                  {step.youtubeRefs.map((refItem) => {
                    const isActive =
                      resolvedSourceType === 'youtube' &&
                      activeYoutubeRef?.id === refItem.id;
                    return (
                      <div
                        key={refItem.id}
                        className={`flex items-center gap-3 p-2.5 rounded-xl border transition-all ${
                          isActive
                            ? 'bg-red-500/10 border-red-500/40'
                            : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handlePlayYouTubeRef(refItem)}
                          className="relative w-20 h-12 rounded-lg overflow-hidden bg-slate-800 shrink-0 group cursor-pointer"
                        >
                          <img
                            src={getYouTubeThumbnailUrl(refItem.youtubeId)}
                            alt={refItem.label}
                            loading="lazy"
                            className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
                          />
                          <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                            <Play className="w-4 h-4 text-white fill-current" />
                          </div>
                        </button>

                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-white truncate">
                            {refItem.label}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono truncate">
                            {refItem.youtubeId}
                          </div>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handlePlayYouTubeRef(refItem)}
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                              isActive
                                ? 'bg-red-500/25 text-red-200 border border-red-500/40'
                                : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                            }`}
                          >
                            {isActive ? 'Activo' : 'Reproducir'}
                          </button>
                          <a
                            href={refItem.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Abrir en YouTube"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                          <button
                            type="button"
                            onClick={() => handleDeleteYouTubeRef(refItem.id)}
                            title="Eliminar referencia"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-slate-500 text-center py-2">
                  Aún no hay enlaces guardados. Usa el botón de búsqueda inteligente o pega una URL arriba.
                </p>
              )}
            </div>
          </section>
        </div>

        {/* Columna derecha: Notas Inteligentes + Acceso rápido tempo */}
        <div className="xl:col-span-5 space-y-5 min-w-0">
          <SmartNotes
            stepId={step.id}
            notes={step.notes}
            onSaveNotes={handleSaveNotes}
            onSeek={handleSeekFromNote}
            getCurrentTime={() => playerRef.current?.getCurrentTime() ?? 0}
            lastSeekFeedback={lastSeekFeedback}
          />

          <div className="rounded-2xl bg-[#131724] border border-slate-800/80 p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-10 w-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
                <Music className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white">
                  Practicar con metrónomo
                </div>
                <div className="text-[11px] text-slate-400 truncate">
                  Tempo sugerido: {stepBpm} BPM en compás {stepSig}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onApplyToMetronome(stepBpm, stepSig)}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-violet-600 hover:from-rose-500 hover:to-violet-500 text-white text-xs font-semibold shrink-0 cursor-pointer"
            >
              Usar tempo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
