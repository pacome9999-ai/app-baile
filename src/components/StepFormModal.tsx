import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  DANCE_LEVELS,
  DANCE_STYLES,
  STYLE_META,
  type DanceLevel,
  type DanceStep,
  type DanceStyle,
} from '../types/dance';

interface StepFormModalProps {
  open: boolean;
  editingStep: DanceStep | null;
  onClose: () => void;
  onSave: (data: {
    id?: string;
    title: string;
    style: DanceStyle;
    level: DanceLevel;
    bpm?: number;
    timeSignature: '3/4' | '4/4';
  }) => Promise<void>;
}

export function StepFormModal({
  open,
  editingStep,
  onClose,
  onSave,
}: StepFormModalProps) {
  const [title, setTitle] = useState('');
  const [style, setStyle] = useState<DanceStyle>('Salsa');
  const [level, setLevel] = useState<DanceLevel>('Iniciación');
  const [bpm, setBpm] = useState<string>('180');
  const [timeSignature, setTimeSignature] = useState<'3/4' | '4/4'>('4/4');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingStep) {
      setTitle(editingStep.title);
      setStyle(editingStep.style);
      setLevel(editingStep.level);
      setBpm(editingStep.bpm ? String(editingStep.bpm) : String(STYLE_META[editingStep.style].defaultBpm));
      setTimeSignature(editingStep.timeSignature || STYLE_META[editingStep.style].timeSignature);
    } else {
      setTitle('');
      setStyle('Salsa');
      setLevel('Iniciación');
      setBpm(String(STYLE_META.Salsa.defaultBpm));
      setTimeSignature(STYLE_META.Salsa.timeSignature);
    }
  }, [open, editingStep]);

  if (!open) return null;

  const handleStyleChange = (nextStyle: DanceStyle) => {
    setStyle(nextStyle);
    if (!editingStep) {
      setBpm(String(STYLE_META[nextStyle].defaultBpm));
      setTimeSignature(STYLE_META[nextStyle].timeSignature);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) return;
    setSaving(true);
    try {
      const parsedBpm = Number.parseInt(bpm, 10);
      await onSave({
        id: editingStep?.id,
        title: cleanTitle,
        style,
        level,
        bpm: Number.isFinite(parsedBpm) && parsedBpm >= 40 && parsedBpm <= 220 ? parsedBpm : undefined,
        timeSignature,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-[#131826] border border-slate-700/80 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">
            {editingStep ? 'Editar paso / secuencia' : 'Nuevo paso / secuencia'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label htmlFor="step-title" className="block text-xs font-medium text-slate-300 mb-1.5">
              Nombre de la figura o secuencia *
            </label>
            <input
              id="step-title"
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. Enchufla doble, Giro natural, Sacada..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/90 border border-slate-700 text-slate-100 placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/50 focus:border-rose-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="step-style" className="block text-xs font-medium text-slate-300 mb-1.5">
                Estilo
              </label>
              <select
                id="step-style"
                value={style}
                onChange={(e) => handleStyleChange(e.target.value as DanceStyle)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900/90 border border-slate-700 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/50"
              >
                {DANCE_STYLES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="step-level" className="block text-xs font-medium text-slate-300 mb-1.5">
                Nivel
              </label>
              <select
                id="step-level"
                value={level}
                onChange={(e) => setLevel(e.target.value as DanceLevel)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900/90 border border-slate-700 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/50"
              >
                {DANCE_LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="step-bpm" className="block text-xs font-medium text-slate-300 mb-1.5">
                BPM recomendado (40–220)
              </label>
              <input
                id="step-bpm"
                type="number"
                min={40}
                max={220}
                value={bpm}
                onChange={(e) => setBpm(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900/90 border border-slate-700 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/50"
              />
            </div>

            <div>
              <label htmlFor="step-sig" className="block text-xs font-medium text-slate-300 mb-1.5">
                Compás
              </label>
              <select
                id="step-sig"
                value={timeSignature}
                onChange={(e) => setTimeSignature(e.target.value as '3/4' | '4/4')}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900/90 border border-slate-700 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/50"
              >
                <option value="4/4">4/4 (Latinos / Estándar)</option>
                <option value="3/4">3/4 (Vals)</option>
              </select>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-medium text-slate-300 hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving || !title.trim()}
              className="px-5 py-2 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-rose-600 to-violet-600 hover:from-rose-500 hover:to-violet-500 disabled:opacity-50 transition-all shadow-lg shadow-rose-900/25 cursor-pointer"
            >
              {saving ? 'Guardando...' : editingStep ? 'Guardar cambios' : 'Crear paso'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
