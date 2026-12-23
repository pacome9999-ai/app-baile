import { useEffect, useRef, useState } from 'react';
import { Minus, Pause, Play, Plus, Timer, Volume2, VolumeX, X } from 'lucide-react';

export interface MetronomePreset {
  name: string;
  bpm: number;
  timeSignature: '3/4' | '4/4';
}

export const METRONOME_PRESETS: MetronomePreset[] = [
  { name: 'Vals lento', bpm: 88, timeSignature: '3/4' },
  { name: 'Vals vienés', bpm: 174, timeSignature: '3/4' },
  { name: 'Bachata', bpm: 128, timeSignature: '4/4' },
  { name: 'Salsa', bpm: 180, timeSignature: '4/4' },
  { name: 'Tango', bpm: 122, timeSignature: '4/4' },
  { name: 'Swing', bpm: 140, timeSignature: '4/4' },
];

export interface MetronomeController {
  isPlaying: boolean;
  bpm: number;
  timeSignature: '3/4' | '4/4';
  currentBeat: number; // 1-based while playing, 0 when stopped
  muted: boolean;
  toggle: () => void;
  start: () => void;
  stop: () => void;
  setBpm: (bpm: number) => void;
  setTimeSignature: (sig: '3/4' | '4/4') => void;
  setMuted: (muted: boolean) => void;
  applyPreset: (bpm: number, sig: '3/4' | '4/4') => void;
}

const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD_SEC = 0.1;

/**
 * Hook de metrónomo de alta precisión basado en Web Audio API con lookahead scheduling.
 */
export function useMetronome(): MetronomeController {
  const [isPlaying, setIsPlaying] = useState(false);
  const [bpm, setBpmState] = useState(120);
  const [timeSignature, setTimeSignatureState] = useState<'3/4' | '4/4'>('4/4');
  const [currentBeat, setCurrentBeat] = useState(0);
  const [muted, setMutedState] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);
  const uiTimersRef = useRef<number[]>([]);
  const nextNoteTimeRef = useRef(0);
  const beatIndexRef = useRef(0);

  const bpmRef = useRef(bpm);
  const beatsPerMeasureRef = useRef(timeSignature === '3/4' ? 3 : 4);
  const mutedRef = useRef(muted);

  useEffect(() => {
    bpmRef.current = bpm;
  }, [bpm]);

  useEffect(() => {
    beatsPerMeasureRef.current = timeSignature === '3/4' ? 3 : 4;
  }, [timeSignature]);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  const ensureAudioContext = (): AudioContext => {
    if (!audioCtxRef.current) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audioCtxRef.current = new Ctx();
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  };

  const scheduleClick = (ctx: AudioContext, time: number, isAccent: boolean, beatNumber: number) => {
    if (!mutedRef.current) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isAccent ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(isAccent ? 1280 : 840, time);
      osc.frequency.exponentialRampToValueAtTime(isAccent ? 880 : 520, time + 0.045);

      const peak = isAccent ? 0.55 : 0.3;
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(peak, time + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.055);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(time);
      osc.stop(time + 0.06);
    }

    const delayMs = Math.max(0, (time - ctx.currentTime) * 1000);
    const uiTimer = window.setTimeout(() => {
      setCurrentBeat(beatNumber);
      uiTimersRef.current = uiTimersRef.current.filter((id) => id !== uiTimer);
    }, delayMs);
    uiTimersRef.current.push(uiTimer);
  };

  const schedulerTick = () => {
    const ctx = audioCtxRef.current;
    if (!ctx) return;

    while (nextNoteTimeRef.current < ctx.currentTime + SCHEDULE_AHEAD_SEC) {
      const beatsPerMeasure = beatsPerMeasureRef.current;
      const beatInMeasure = (beatIndexRef.current % beatsPerMeasure) + 1;
      scheduleClick(ctx, nextNoteTimeRef.current, beatInMeasure === 1, beatInMeasure);

      const secondsPerBeat = 60.0 / bpmRef.current;
      nextNoteTimeRef.current += secondsPerBeat;
      beatIndexRef.current += 1;
    }
  };

  const start = () => {
    if (timerRef.current !== null) return;
    const ctx = ensureAudioContext();
    beatIndexRef.current = 0;
    nextNoteTimeRef.current = ctx.currentTime + 0.04;
    setIsPlaying(true);
    schedulerTick();
    timerRef.current = window.setInterval(schedulerTick, LOOKAHEAD_MS);
  };

  const stop = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    uiTimersRef.current.forEach((id) => window.clearTimeout(id));
    uiTimersRef.current = [];
    setIsPlaying(false);
    setCurrentBeat(0);
  };

  const toggle = () => {
    if (timerRef.current !== null) stop();
    else start();
  };

  const setBpm = (next: number) => {
    const clamped = Math.min(220, Math.max(40, Math.round(next)));
    setBpmState(clamped);
  };

  const applyPreset = (nextBpm: number, sig: '3/4' | '4/4') => {
    setBpm(nextBpm);
    setTimeSignatureState(sig);
    beatIndexRef.current = 0;
  };

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
      uiTimersRef.current.forEach((id) => window.clearTimeout(id));
      audioCtxRef.current?.close().catch(() => {});
    };
  }, []);

  return {
    isPlaying,
    bpm,
    timeSignature,
    currentBeat,
    muted,
    toggle,
    start,
    stop,
    setBpm,
    setTimeSignature: (sig) => {
      setTimeSignatureState(sig);
      beatIndexRef.current = 0;
    },
    setMuted: setMutedState,
    applyPreset,
  };
}

interface MetronomeProps {
  controller: MetronomeController;
  compact?: boolean;
  onClose?: () => void;
}

export function Metronome({ controller, compact = false, onClose }: MetronomeProps) {
  const {
    isPlaying,
    bpm,
    timeSignature,
    currentBeat,
    muted,
    toggle,
    setBpm,
    setTimeSignature,
    setMuted,
    applyPreset,
  } = controller;

  const tapTimesRef = useRef<number[]>([]);
  const beatsCount = timeSignature === '3/4' ? 3 : 4;

  const handleTapTempo = () => {
    const now = performance.now();
    const history = tapTimesRef.current.filter((t) => now - t < 2500);
    history.push(now);
    tapTimesRef.current = history.slice(-5);
    if (history.length >= 2) {
      let sum = 0;
      for (let i = 1; i < history.length; i += 1) {
        sum += history[i] - history[i - 1];
      }
      const avgMs = sum / (history.length - 1);
      if (avgMs > 0) {
        setBpm(60000 / avgMs);
      }
    }
  };

  return (
    <div
      className={`rounded-2xl bg-[#131724] border border-slate-700/80 shadow-2xl overflow-hidden ${
        compact ? 'w-full max-w-sm' : 'w-full max-w-xl mx-auto'
      }`}
    >
      {/* Cabecera */}
      <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
            <Timer className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-white leading-none">Metrónomo</h3>
            <p className="text-[11px] text-slate-400 mt-1">Web Audio API · Lookahead preciso</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMuted(!muted)}
            title={muted ? 'Activar sonido' : 'Silenciar'}
            className={`p-2 rounded-xl border transition-colors cursor-pointer ${
              muted
                ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:text-white'
            }`}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="p-5 space-y-5">
        {/* Indicadores visuales de pulso */}
        <div className="flex items-center justify-center gap-3.5 py-2">
          {Array.from({ length: beatsCount }).map((_, idx) => {
            const beatNum = idx + 1;
            const isActive = isPlaying && currentBeat === beatNum;
            const isFirst = beatNum === 1;
            return (
              <div
                key={beatNum}
                className={`flex flex-col items-center gap-1.5`}
              >
                <div
                  className={`h-11 w-11 sm:h-12 sm:w-12 rounded-full flex items-center justify-center font-bold text-sm border transition-all duration-100 ${
                    isActive
                      ? isFirst
                        ? 'bg-rose-500 border-rose-200 text-white shadow-lg shadow-rose-500/50 animate-beat-pulse scale-110'
                        : 'bg-violet-500 border-violet-200 text-white shadow-lg shadow-violet-500/40 animate-beat-pulse scale-105'
                      : isFirst
                      ? 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                      : 'bg-slate-900 border-slate-700/80 text-slate-400'
                  }`}
                >
                  {beatNum}
                </div>
                <span className="text-[10px] text-slate-500">
                  {isFirst ? 'Acento' : 'Pulso'}
                </span>
              </div>
            );
          })}
        </div>

        {/* Display de BPM y controles finos */}
        <div className="flex items-center justify-center gap-4">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setBpm(bpm - 5)}
              className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              -5
            </button>
            <button
              type="button"
              onClick={() => setBpm(bpm - 1)}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
              aria-label="Bajar 1 BPM"
            >
              <Minus className="w-4 h-4" />
            </button>
          </div>

          <div className="text-center min-w-[96px]">
            <div className="text-5xl font-extrabold tracking-tight text-white tabular-nums">
              {bpm}
            </div>
            <div className="text-[11px] uppercase tracking-widest text-slate-400 font-semibold">
              BPM
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setBpm(bpm + 1)}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
              aria-label="Subir 1 BPM"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setBpm(bpm + 5)}
              className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              +5
            </button>
          </div>
        </div>

        {/* Slider BPM */}
        <div className="space-y-1.5">
          <input
            type="range"
            min={40}
            max={220}
            value={bpm}
            onChange={(e) => setBpm(Number(e.target.value))}
            className="w-full compas-slider"
            aria-label="Velocidad en BPM"
          />
          <div className="flex justify-between text-[11px] text-slate-500 font-mono">
            <span>40 BPM</span>
            <span>220 BPM</span>
          </div>
        </div>

        {/* Compás + Tap Tempo + Play */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex p-1 rounded-xl bg-slate-900 border border-slate-800">
            <button
              type="button"
              onClick={() => setTimeSignature('3/4')}
              className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                timeSignature === '3/4'
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              3/4 Vals
            </button>
            <button
              type="button"
              onClick={() => setTimeSignature('4/4')}
              className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                timeSignature === '4/4'
                  ? 'bg-rose-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              4/4 Latino
            </button>
          </div>

          <button
            type="button"
            onClick={handleTapTempo}
            className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            Tap
          </button>

          <button
            type="button"
            onClick={toggle}
            className={`ml-auto flex-1 sm:flex-none px-6 py-2.5 rounded-xl font-semibold text-sm inline-flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg ${
              isPlaying
                ? 'bg-slate-800 hover:bg-slate-700 text-rose-300 border border-rose-500/40'
                : 'bg-gradient-to-r from-rose-600 to-violet-600 hover:from-rose-500 hover:to-violet-500 text-white shadow-rose-900/30'
            }`}
          >
            {isPlaying ? (
              <>
                <Pause className="w-4 h-4" />
                <span>Detener</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                <span>Iniciar</span>
              </>
            )}
          </button>
        </div>

        {/* Presets por estilo */}
        <div className="pt-3 border-t border-slate-800/80 space-y-2">
          <p className="text-[11px] font-medium text-slate-400">
            Velocidades recomendadas por estilo
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {METRONOME_PRESETS.map((preset) => {
              const selected = bpm === preset.bpm && timeSignature === preset.timeSignature;
              return (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => applyPreset(preset.bpm, preset.timeSignature)}
                  className={`px-3 py-2 rounded-xl text-left border transition-all cursor-pointer ${
                    selected
                      ? 'bg-rose-500/15 border-rose-500/40 text-white'
                      : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <div className="text-xs font-semibold truncate">{preset.name}</div>
                  <div className="text-[10px] text-slate-400 font-mono">
                    {preset.bpm} BPM · {preset.timeSignature}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
