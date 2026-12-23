import type { ReactNode } from 'react';
import {
  Archive,
  BookOpen,
  Compass,
  Disc3,
  HardDrive,
  Keyboard,
  LayoutGrid,
  Plus,
  Timer,
} from 'lucide-react';
import { formatBytes } from '../db/database';

export type ActiveRoute = 'catalog' | 'study' | 'metronome';

interface LayoutProps {
  route: ActiveRoute;
  onNavigate: (route: ActiveRoute) => void;
  onOpenBackup: () => void;
  onNewStep: () => void;
  onToggleMetronomeDrawer: () => void;
  isMetronomeRunning: boolean;
  hasActiveStep: boolean;
  stepsCount: number;
  videosSizeBytes: number;
  children: ReactNode;
}

export function Layout({
  route,
  onNavigate,
  onOpenBackup,
  onNewStep,
  onToggleMetronomeDrawer,
  isMetronomeRunning,
  hasActiveStep,
  stepsCount,
  videosSizeBytes,
  children,
}: LayoutProps) {
  return (
    <div className="min-h-screen bg-[#0b0d14] text-slate-100 flex flex-col lg:flex-row">
      {/* Sidebar escritorio */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-[#0f131f]/95 border-r border-slate-800/80 z-30">
        <div className="p-4 flex items-center gap-3 border-b border-slate-800/70">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-rose-500 via-pink-600 to-violet-600 flex items-center justify-center shadow-lg shadow-rose-500/20 shrink-0">
            <Disc3 className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <h1 className="font-bold text-lg tracking-tight text-white leading-none">Compás</h1>
            <p className="text-[11px] text-slate-400 mt-1 truncate">Estudio de Baile Offline</p>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          <button
            type="button"
            onClick={() => onNavigate('catalog')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
              route === 'catalog'
                ? 'bg-gradient-to-r from-rose-500/20 to-violet-500/10 text-white border border-rose-500/30 shadow-sm'
                : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50 border border-transparent'
            }`}
          >
            <LayoutGrid className="w-4 h-4 shrink-0" />
            <span>Catálogo</span>
            <span className="ml-auto text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
              {stepsCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('study')}
            disabled={!hasActiveStep}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
              route === 'study'
                ? 'bg-gradient-to-r from-rose-500/20 to-violet-500/10 text-white border border-rose-500/30 shadow-sm'
                : hasActiveStep
                ? 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50 border border-transparent'
                : 'text-slate-600 cursor-not-allowed border border-transparent'
            }`}
          >
            <BookOpen className="w-4 h-4 shrink-0" />
            <span>Ficha de estudio</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('metronome')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
              route === 'metronome'
                ? 'bg-gradient-to-r from-rose-500/20 to-violet-500/10 text-white border border-rose-500/30 shadow-sm'
                : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50 border border-transparent'
            }`}
          >
            <Timer className="w-4 h-4 shrink-0" />
            <span>Metrónomo</span>
            {isMetronomeRunning && (
              <span className="ml-auto flex h-2.5 w-2.5 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500" />
              </span>
            )}
          </button>

          <div className="pt-4 mt-4 border-t border-slate-800/70 space-y-1">
            <button
              type="button"
              onClick={onNewStep}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-rose-600 to-violet-600 hover:from-rose-500 hover:to-violet-500 transition-all shadow-lg shadow-rose-900/20 cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Nuevo paso</span>
            </button>

            <button
              type="button"
              onClick={onOpenBackup}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800/60 transition-all cursor-pointer"
            >
              <Archive className="w-4 h-4 shrink-0 text-sky-400" />
              <span>Copias de seguridad</span>
            </button>
          </div>
        </nav>

        {/* Footer info escritorio */}
        <div className="p-3 border-t border-slate-800/70 space-y-2">
          <div className="rounded-xl bg-slate-900/80 border border-slate-800/80 p-2.5 space-y-1">
            <div className="flex items-center gap-2 text-xs text-slate-300 font-medium">
              <HardDrive className="w-3.5 h-3.5 text-emerald-400" />
              <span>100% local (IndexedDB)</span>
            </div>
            <p className="text-[11px] text-slate-400">
              {stepsCount} {stepsCount === 1 ? 'paso' : 'pasos'} · Vídeos:{' '}
              <span className="text-slate-200">{formatBytes(videosSizeBytes)}</span>
            </p>
          </div>

          <div className="text-[11px] text-slate-500 space-y-1">
            <div className="flex items-center gap-1.5 text-slate-400 font-medium">
              <Keyboard className="w-3.5 h-3.5" />
              <span>Atajos en estudio</span>
            </div>
            <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 pl-5">
              <span>
                <kbd className="px-1 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px]">Espacio</kbd> Play
              </span>
              <span>
                <kbd className="px-1 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px]">M</kbd> Espejo
              </span>
              <span className="col-span-2">
                <kbd className="px-1 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px]">← / →</kbd> Saltar ±3s
              </span>
            </div>
          </div>
        </div>
      </aside>

      {/* Cabecera superior móvil */}
      <header className="lg:hidden sticky top-0 z-30 bg-[#0f131f]/90 backdrop-blur-md border-b border-slate-800/80 px-4 py-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onNavigate('catalog')}
          className="flex items-center gap-2.5 text-left"
        >
          <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-rose-500 to-violet-600 flex items-center justify-center shadow-md shadow-rose-500/20">
            <Disc3 className="w-4 h-4 text-white" />
          </div>
          <div>
            <span className="font-bold text-base text-white tracking-tight block leading-none">
              Compás
            </span>
            <span className="text-[10px] text-slate-400">Baile de salón</span>
          </div>
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenBackup}
            title="Copias de seguridad"
            className="p-2 rounded-xl bg-slate-800/70 text-sky-300 hover:bg-slate-700/80 border border-slate-700/60"
          >
            <Archive className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onNewStep}
            title="Nuevo paso"
            className="px-3 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-violet-600 text-white text-xs font-semibold flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Paso</span>
          </button>
        </div>
      </header>

      {/* Contenido principal */}
      <main className="flex-1 lg:pl-64 pb-24 lg:pb-8 min-w-0">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-5 lg:py-7">
          {children}
        </div>
      </main>

      {/* Botón flotante del metrónomo (cuando no estamos en la pestaña dedicada) */}
      {route !== 'metronome' && (
        <button
          type="button"
          onClick={onToggleMetronomeDrawer}
          aria-label="Abrir metrónomo"
          title="Metrónomo de baile"
          className={`fixed right-4 bottom-20 lg:right-6 lg:bottom-6 z-40 h-13 w-13 rounded-full flex items-center justify-center shadow-xl transition-all cursor-pointer border ${
            isMetronomeRunning
              ? 'bg-gradient-to-br from-rose-500 to-pink-600 border-rose-300/60 text-white shadow-rose-500/40 scale-105'
              : 'bg-[#171d2e] hover:bg-[#1f273d] border-slate-700 text-rose-300 shadow-black/50'
          }`}
        >
          <Timer className="w-6 h-6" />
          {isMetronomeRunning && (
            <span className="absolute -top-0.5 -right-0.5 h-3.5 w-3.5 rounded-full bg-emerald-400 border-2 border-[#0b0d14] animate-pulse" />
          )}
        </button>
      )}

      {/* Barra inferior móvil */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#0f131f]/95 backdrop-blur-lg border-t border-slate-800/80 safe-pb">
        <div className="grid grid-cols-4 h-16">
          <button
            type="button"
            onClick={() => onNavigate('catalog')}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${
              route === 'catalog' ? 'text-rose-400' : 'text-slate-400'
            }`}
          >
            <LayoutGrid className="w-5 h-5" />
            <span>Catálogo</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('study')}
            disabled={!hasActiveStep}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${
              route === 'study'
                ? 'text-rose-400'
                : hasActiveStep
                ? 'text-slate-400'
                : 'text-slate-600'
            }`}
          >
            <Compass className="w-5 h-5" />
            <span>Estudio</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('metronome')}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium relative ${
              route === 'metronome' ? 'text-rose-400' : 'text-slate-400'
            }`}
          >
            <Timer className="w-5 h-5" />
            <span>Metrónomo</span>
            {isMetronomeRunning && (
              <span className="absolute top-2 right-6 h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenBackup}
            className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-slate-400"
          >
            <Archive className="w-5 h-5" />
            <span>Backup</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
