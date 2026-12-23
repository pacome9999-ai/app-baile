import {
  Clock,
  Film,
  Music,
  Pencil,
  Play,
  Star,
  Trash2,
  Youtube,
} from 'lucide-react';
import { LEVEL_META, STYLE_META, type DanceStep } from '../types/dance';
import { countTimestamps } from '../utils/timeParser';
import { getYouTubeThumbnailUrl } from '../utils/youtube';

interface StepCardProps {
  step: DanceStep;
  onOpen: (step: DanceStep) => void;
  onEdit: (step: DanceStep) => void;
  onDelete: (step: DanceStep) => void;
  onToggleFavorite: (step: DanceStep) => void;
}

export function StepCard({
  step,
  onOpen,
  onEdit,
  onDelete,
  onToggleFavorite,
}: StepCardProps) {
  const styleMeta = STYLE_META[step.style];
  const levelMeta = LEVEL_META[step.level];
  const hasLocalVideo = Boolean(step.localVideoId);
  const ytCount = step.youtubeRefs?.length ?? 0;
  const totalTimestamps =
    countTimestamps(step.notes.leader) +
    countTimestamps(step.notes.follower) +
    countTimestamps(step.notes.counting);

  const previewRef = step.youtubeRefs?.[0];
  const previewText =
    step.notes.leader || step.notes.follower || step.notes.counting || '';

  return (
    <article
      className="group relative flex flex-col rounded-2xl bg-[#131724] border border-slate-800/80 hover:border-slate-700 overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-black/40"
    >
      {/* Cabecera visual / miniatura */}
      <button
        type="button"
        onClick={() => onOpen(step)}
        className={`relative h-32 w-full text-left overflow-hidden bg-gradient-to-br ${styleMeta.gradient} bg-[#101421] flex items-center justify-center cursor-pointer`}
      >
        {previewRef ? (
          <>
            <img
              src={getYouTubeThumbnailUrl(previewRef.youtubeId)}
              alt={step.title}
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover opacity-55 group-hover:scale-105 transition-transform duration-300"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#131724] via-[#131724]/30 to-transparent" />
          </>
        ) : (
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.06),transparent_55%)]" />
        )}

        {/* Badges superiores */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 z-10">
          <span
            className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full border backdrop-blur-md ${styleMeta.bg} ${styleMeta.color} ${styleMeta.border}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${styleMeta.dot}`} />
            {step.style}
          </span>
          <span
            className={`text-[11px] font-medium px-2.5 py-1 rounded-full border backdrop-blur-md ${levelMeta.bg} ${levelMeta.color} ${levelMeta.border}`}
          >
            {step.level}
          </span>
        </div>

        {/* Icono central */}
        <div className="relative z-10 h-12 w-12 rounded-full bg-slate-950/60 border border-white/15 backdrop-blur-md flex items-center justify-center text-white group-hover:scale-110 group-hover:bg-rose-600/80 transition-all shadow-lg">
          <Play className="w-5 h-5 fill-current ml-0.5" />
        </div>
      </button>

      {/* Favorito */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggleFavorite(step);
        }}
        title={step.favorite ? 'Quitar de favoritos' : 'Marcar como favorito'}
        className={`absolute top-2.5 right-2.5 z-20 p-1.5 rounded-full backdrop-blur-md border transition-all cursor-pointer ${
          step.favorite
            ? 'bg-amber-500/20 border-amber-400/40 text-amber-300'
            : 'bg-slate-950/50 border-white/10 text-slate-400 hover:text-amber-300'
        }`}
      >
        <Star className={`w-4 h-4 ${step.favorite ? 'fill-current' : ''}`} />
      </button>

      {/* Cuerpo de tarjeta */}
      <div className="flex-1 p-4 flex flex-col gap-3">
        <button
          type="button"
          onClick={() => onOpen(step)}
          className="text-left cursor-pointer"
        >
          <h3 className="text-base font-semibold text-white group-hover:text-rose-200 transition-colors line-clamp-1">
            {step.title}
          </h3>
          {previewText ? (
            <p className="text-xs text-slate-400 mt-1.5 line-clamp-2 leading-relaxed">
              {previewText}
            </p>
          ) : (
            <p className="text-xs text-slate-500 italic mt-1.5">
              Sin notas todavía. Pulsa para estudiar y añadir apuntes.
            </p>
          )}
        </button>

        {/* Indicadores de contenido */}
        <div className="mt-auto pt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
          {hasLocalVideo && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">
              <Film className="w-3 h-3" />
              Vídeo local
            </span>
          )}
          {ytCount > 0 && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-500/15 text-red-300 border border-red-500/25">
              <Youtube className="w-3 h-3" />
              {ytCount} {ytCount === 1 ? 'ref.' : 'refs.'}
            </span>
          )}
          {totalTimestamps > 0 && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-500/15 text-indigo-300 border border-indigo-500/25">
              <Clock className="w-3 h-3" />
              {totalTimestamps}
            </span>
          )}
          {step.bpm && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 border border-slate-700/70">
              <Music className="w-3 h-3 text-rose-400" />
              {step.bpm} BPM
            </span>
          )}
        </div>

        {/* Acciones inferiores */}
        <div className="pt-2.5 border-t border-slate-800/70 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onOpen(step)}
            className="text-xs font-semibold text-rose-300 hover:text-rose-200 transition-colors cursor-pointer"
          >
            Abrir ficha →
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onEdit(step)}
              title="Editar paso"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(step)}
              title="Eliminar paso"
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
