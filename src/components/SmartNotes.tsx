import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Clock,
  Edit3,
  Eye,
  Plus,
  Users,
  User,
  Music2,
} from 'lucide-react';
import type { StepNotes } from '../types/dance';
import { countTimestamps, formatSeconds, parseNoteSegments } from '../utils/timeParser';

type NoteTab = 'leader' | 'follower' | 'counting';

interface SmartNotesProps {
  stepId: string;
  notes: StepNotes;
  onSaveNotes: (nextNotes: StepNotes) => Promise<void>;
  onSeek: (seconds: number) => void;
  getCurrentTime: () => number;
  lastSeekFeedback?: string | null;
}

const TABS: Array<{
  key: NoteTab;
  label: string;
  icon: typeof User;
  accent: string;
  placeholder: string;
}> = [
  {
    key: 'leader',
    label: 'Leader',
    icon: User,
    accent: 'text-rose-300 border-rose-500/40 bg-rose-500/15',
    placeholder:
      'Describe postura, frame, señal y desplazamientos del Leader.\nTip: usa marcas como [00:15] o [1:05] para saltar al vídeo.',
  },
  {
    key: 'follower',
    label: 'Follower',
    icon: Users,
    accent: 'text-violet-300 border-violet-500/40 bg-violet-500/15',
    placeholder:
      'Anota giros, conexión, disociación y adornos del Follower.\nTip: escribe [00:24] y en vista previa será un botón clicable.',
  },
  {
    key: 'counting',
    label: 'Conteo musical',
    icon: Music2,
    accent: 'text-amber-300 border-amber-500/40 bg-amber-500/15',
    placeholder:
      '1-2-3 (pausa 4): Preparación [00:10]\n5-6-7 (pausa 8): Figura principal [00:15]',
  },
];

export function SmartNotes({
  stepId,
  notes,
  onSaveNotes,
  onSeek,
  getCurrentTime,
  lastSeekFeedback,
}: SmartNotesProps) {
  const [activeTab, setActiveTab] = useState<NoteTab>('leader');
  const [draft, setDraft] = useState<StepNotes>(notes);
  const [mode, setMode] = useState<'preview' | 'edit'>('preview');
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'dirty'>('saved');
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const lastStepIdRef = useRef<string>(stepId);

  // Sincronizar al cambiar de paso
  useEffect(() => {
    if (lastStepIdRef.current !== stepId) {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      lastStepIdRef.current = stepId;
      setDraft(notes);
      setSaveState('saved');
      const hasAnyContent = Boolean(
        notes.leader.trim() || notes.follower.trim() || notes.counting.trim()
      );
      setMode(hasAnyContent ? 'preview' : 'edit');
    } else {
      setDraft(notes);
    }
  }, [stepId, notes]);

  // Limpiar timeout de autoguardado
  useEffect(() => {
    return () => {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  const scheduleSave = (next: StepNotes) => {
    setSaveState('dirty');
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(async () => {
      setSaveState('saving');
      await onSaveNotes(next);
      setSaveState('saved');
    }, 400);
  };

  const handleTextChange = (value: string) => {
    const next = { ...draft, [activeTab]: value };
    setDraft(next);
    scheduleSave(next);
  };

  const insertTimestampAtCursor = () => {
    const current = getCurrentTime();
    const stamp = formatSeconds(current, true);
    const el = textareaRef.current;
    const text = draft[activeTab];

    if (mode !== 'edit') {
      setMode('edit');
    }

    if (el) {
      const start = el.selectionStart ?? text.length;
      const end = el.selectionEnd ?? text.length;
      const prefix = start > 0 && !/\s/.test(text[start - 1]) ? ' ' : '';
      const suffix = end < text.length && !/\s/.test(text[end]) ? ' ' : '';
      const insertion = `${prefix}${stamp}${suffix}`;
      const nextText = text.slice(0, start) + insertion + text.slice(end);
      handleTextChange(nextText);
      requestAnimationFrame(() => {
        el.focus();
        const pos = start + insertion.length;
        el.setSelectionRange(pos, pos);
      });
    } else {
      const sep = text && !text.endsWith('\n') && !text.endsWith(' ') ? ' ' : '';
      handleTextChange(`${text}${sep}${stamp} `);
    }
  };

  const currentTabMeta = TABS.find((t) => t.key === activeTab)!;
  const activeText = draft[activeTab];
  const segments = parseNoteSegments(activeText);

  return (
    <section className="rounded-2xl bg-[#131724] border border-slate-800/80 overflow-hidden flex flex-col h-full">
      {/* Cabecera */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-white">Notas Inteligentes</h2>
          <p className="text-[11px] text-slate-400">
            Pulsa cualquier marca <span className="font-mono text-rose-300">[MM:SS]</span> para saltar en el vídeo
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`text-[11px] inline-flex items-center gap-1 px-2 py-1 rounded-full ${
              saveState === 'saved'
                ? 'bg-emerald-500/10 text-emerald-300'
                : 'bg-amber-500/10 text-amber-300'
            }`}
          >
            {saveState === 'saved' ? (
              <>
                <Check className="w-3 h-3" /> Guardado
              </>
            ) : (
              'Guardando...'
            )}
          </span>

          <div className="inline-flex p-0.5 rounded-xl bg-slate-900 border border-slate-800">
            <button
              type="button"
              onClick={() => setMode('preview')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                mode === 'preview'
                  ? 'bg-slate-700 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Lectura</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('edit')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                mode === 'edit'
                  ? 'bg-slate-700 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Editar</span>
            </button>
          </div>
        </div>
      </div>

      {/* Pestañas Leader / Follower / Conteo musical */}
      <div className="px-4 pt-3 flex flex-wrap gap-2">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          const stamps = countTimestamps(draft[tab.key]);
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border transition-all cursor-pointer ${
                isActive
                  ? tab.accent
                  : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              {stamps > 0 && (
                <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-black/30 text-[10px]">
                  {stamps}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Feedback opcional de salto */}
      {lastSeekFeedback && (
        <div className="mx-4 mt-3 px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs text-rose-200 flex items-center gap-2">
          <Clock className="w-3.5 h-3.5 shrink-0 text-rose-400" />
          <span>{lastSeekFeedback}</span>
        </div>
      )}

      {/* Cuerpo */}
      <div className="p-4 flex-1 flex flex-col min-h-[260px]">
        {mode === 'edit' ? (
          <div className="flex-1 flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-slate-400">
                Formato válido: <code className="text-rose-300">[00:15]</code> o{' '}
                <code className="text-rose-300">[1:05]</code>
              </span>
              <button
                type="button"
                onClick={insertTimestampAtCursor}
                className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-200 text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Insertar [{formatSeconds(getCurrentTime())}]</span>
              </button>
            </div>

            <textarea
              ref={textareaRef}
              value={activeText}
              onChange={(e) => handleTextChange(e.target.value)}
              placeholder={currentTabMeta.placeholder}
              className="flex-1 min-h-[220px] w-full rounded-xl bg-slate-900/90 border border-slate-700/80 p-3.5 text-sm text-slate-100 placeholder-slate-500 leading-relaxed focus:outline-none focus:ring-2 focus:ring-rose-500/40 focus:border-rose-500 resize-y font-sans"
            />
          </div>
        ) : activeText.trim() ? (
          <div className="flex-1 rounded-xl bg-slate-900/50 border border-slate-800/80 p-4 text-sm text-slate-200 leading-7 whitespace-pre-wrap break-words">
            {segments.map((seg, idx) =>
              seg.type === 'timestamp' && seg.seconds !== undefined ? (
                <button
                  key={`${idx}-${seg.value}`}
                  type="button"
                  onClick={() => onSeek(seg.seconds!)}
                  title={`Saltar a ${seg.value}`}
                  className="inline-flex items-center gap-1 mx-0.5 px-2 py-0.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 active:scale-95 border border-rose-500/40 text-rose-200 font-mono text-xs font-semibold align-baseline transition-all cursor-pointer"
                >
                  <Clock className="w-3 h-3 text-rose-300" />
                  {seg.value}
                </button>
              ) : (
                <span key={idx}>{seg.value}</span>
              )
            )}
          </div>
        ) : (
          <div className="flex-1 rounded-xl border border-dashed border-slate-700/80 bg-slate-900/30 p-6 flex flex-col items-center justify-center text-center gap-3">
            <p className="text-sm text-slate-400">
              No hay notas en <strong className="text-slate-200">{currentTabMeta.label}</strong> todavía.
            </p>
            <button
              type="button"
              onClick={() => setMode('edit')}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Escribir notas</span>
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
