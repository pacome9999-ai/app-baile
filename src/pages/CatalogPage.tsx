import { useMemo, useState } from 'react';
import {
  Archive,
  Plus,
  Search,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { StepCard } from '../components/StepCard';
import {
  DANCE_LEVELS,
  DANCE_STYLES,
  type DanceLevel,
  type DanceStep,
  type DanceStyle,
} from '../types/dance';

interface CatalogPageProps {
  steps: DanceStep[];
  onOpenStep: (step: DanceStep) => void;
  onNewStep: () => void;
  onEditStep: (step: DanceStep) => void;
  onDeleteStep: (step: DanceStep) => void;
  onToggleFavorite: (step: DanceStep) => void;
  onOpenBackup: () => void;
}

export function CatalogPage({
  steps,
  onOpenStep,
  onNewStep,
  onEditStep,
  onDeleteStep,
  onToggleFavorite,
  onOpenBackup,
}: CatalogPageProps) {
  const [query, setQuery] = useState('');
  const [selectedStyle, setSelectedStyle] = useState<DanceStyle | 'Todos'>('Todos');
  const [selectedLevel, setSelectedLevel] = useState<DanceLevel | 'Todos'>('Todos');
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  const filteredSteps = useMemo(() => {
    const q = query.trim().toLowerCase();
    return steps
      .filter((step) => {
        if (selectedStyle !== 'Todos' && step.style !== selectedStyle) return false;
        if (selectedLevel !== 'Todos' && step.level !== selectedLevel) return false;
        if (onlyFavorites && !step.favorite) return false;
        if (!q) return true;

        const haystack = [
          step.title,
          step.style,
          step.level,
          step.notes.leader,
          step.notes.follower,
          step.notes.counting,
          ...(step.youtubeRefs?.map((r) => r.label) ?? []),
        ]
          .join(' ')
          .toLowerCase();

        return haystack.includes(q);
      })
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }, [steps, query, selectedStyle, selectedLevel, onlyFavorites]);

  const hasFilters =
    Boolean(query.trim()) ||
    selectedStyle !== 'Todos' ||
    selectedLevel !== 'Todos' ||
    onlyFavorites;

  const clearFilters = () => {
    setQuery('');
    setSelectedStyle('Todos');
    setSelectedLevel('Todos');
    setOnlyFavorites(false);
  };

  return (
    <div className="space-y-6">
      {/* Hero / cabecera */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-400">
            Mi repertorio personal
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
            Catálogo de pasos y secuencias
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {steps.length} {steps.length === 1 ? 'figura guardada' : 'figuras guardadas'} en local · Sin conexión y sin cuentas
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenBackup}
            className="hidden sm:inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-slate-700/80 text-xs font-semibold text-slate-200 transition-colors cursor-pointer"
          >
            <Archive className="w-4 h-4 text-sky-400" />
            <span>Exportar / Importar</span>
          </button>
          <button
            type="button"
            onClick={onNewStep}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-violet-600 hover:from-rose-500 hover:to-violet-500 text-xs sm:text-sm font-semibold text-white shadow-lg shadow-rose-900/25 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Nuevo paso</span>
          </button>
        </div>
      </header>

      {/* Búsqueda y filtros */}
      <section className="rounded-2xl bg-[#131724] border border-slate-800/80 p-4 space-y-3.5">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por título o en notas (Leader, Follower, Conteo)..."
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-slate-900/90 border border-slate-700/80 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-rose-500/40 focus:border-rose-500"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setOnlyFavorites((prev) => !prev)}
            className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 border transition-all cursor-pointer shrink-0 ${
              onlyFavorites
                ? 'bg-amber-500/15 border-amber-400/40 text-amber-300'
                : 'bg-slate-900/80 border-slate-700/70 text-slate-300 hover:text-white'
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-current' : ''}`} />
            <span>Favoritos</span>
          </button>
        </div>

        {/* Filtros por Estilo */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-medium text-slate-500 mr-1">Estilo:</span>
          {(['Todos', ...DANCE_STYLES] as const).map((style) => {
            const active = selectedStyle === style;
            return (
              <button
                key={style}
                type="button"
                onClick={() => setSelectedStyle(style)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all cursor-pointer ${
                  active
                    ? 'bg-rose-500/20 border-rose-500/40 text-rose-200'
                    : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                }`}
              >
                {style}
              </button>
            );
          })}
        </div>

        {/* Filtros por Nivel */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-slate-500 mr-1">Nivel:</span>
            {(['Todos', ...DANCE_LEVELS] as const).map((level) => {
              const active = selectedLevel === level;
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => setSelectedLevel(level)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all cursor-pointer ${
                    active
                      ? 'bg-violet-500/20 border-violet-500/40 text-violet-200'
                      : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                  }`}
                >
                  {level}
                </button>
              );
            })}
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs text-rose-300 hover:text-rose-200 inline-flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Limpiar filtros</span>
            </button>
          )}
        </div>
      </section>

      {/* Grid de tarjetas */}
      {filteredSteps.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredSteps.map((step) => (
            <StepCard
              key={step.id}
              step={step}
              onOpen={onOpenStep}
              onEdit={onEditStep}
              onDelete={onDeleteStep}
              onToggleFavorite={onToggleFavorite}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-700/80 bg-[#131724]/60 p-10 flex flex-col items-center justify-center text-center gap-3">
          <div className="h-12 w-12 rounded-2xl bg-slate-800 flex items-center justify-center text-rose-400">
            <Sparkles className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-white">
              {hasFilters ? 'No hay pasos que coincidan' : 'Tu catálogo está vacío'}
            </h3>
            <p className="text-xs text-slate-400 max-w-sm">
              {hasFilters
                ? 'Prueba con otra búsqueda o limpia los filtros de estilo y nivel.'
                : 'Añade tu primera figura de baile de salón para empezar a estudiar con notas y vídeos.'}
            </p>
          </div>
          {hasFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white cursor-pointer"
            >
              Mostrar todos
            </button>
          ) : (
            <button
              type="button"
              onClick={onNewStep}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-violet-600 text-xs font-semibold text-white cursor-pointer"
            >
              Crear primer paso
            </button>
          )}
        </div>
      )}
    </div>
  );
}
