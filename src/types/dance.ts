export type DanceStyle = 'Salsa' | 'Bachata' | 'Vals' | 'Tango' | 'Swing' | 'Otros';

export type DanceLevel = 'Iniciación' | 'Intermedio' | 'Avanzado';

export interface VideoRef {
  id: string;
  label: string;
  url: string;
  youtubeId: string;
  addedAt: number;
}

export interface StepNotes {
  leader: string;
  follower: string;
  counting: string;
}

export type ActiveVideoSource =
  | { type: 'local' }
  | { type: 'youtube'; refId: string }
  | { type: 'none' };

export interface DanceStep {
  id: string;
  title: string;
  style: DanceStyle;
  level: DanceLevel;
  notes: StepNotes;
  localVideoId?: string;
  localVideoName?: string;
  localVideoSize?: number;
  youtubeRefs: VideoRef[];
  activeSource: ActiveVideoSource;
  bpm?: number;
  timeSignature?: '3/4' | '4/4';
  favorite?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface LocalVideoRecord {
  id: string;
  stepId: string;
  name: string;
  mimeType: string;
  size: number;
  blob: Blob;
  createdAt: number;
}

export interface AppSetting {
  key: string;
  value: unknown;
}

export interface BackupPayload {
  version: number;
  app: 'compas-baile-pwa';
  exportedAt: string;
  steps: DanceStep[];
  settings: AppSetting[];
  videoFiles?: Array<{
    id: string;
    stepId: string;
    name: string;
    mimeType: string;
    size: number;
    filename: string;
    createdAt: number;
  }>;
}

export const DANCE_STYLES: DanceStyle[] = [
  'Salsa',
  'Bachata',
  'Vals',
  'Tango',
  'Swing',
  'Otros',
];

export const DANCE_LEVELS: DanceLevel[] = [
  'Iniciación',
  'Intermedio',
  'Avanzado',
];

export const STYLE_META: Record<
  DanceStyle,
  {
    color: string;
    bg: string;
    border: string;
    dot: string;
    gradient: string;
    defaultBpm: number;
    timeSignature: '3/4' | '4/4';
  }
> = {
  Salsa: {
    color: 'text-rose-300',
    bg: 'bg-rose-500/15',
    border: 'border-rose-500/30',
    dot: 'bg-rose-400',
    gradient: 'from-rose-600/30 via-orange-500/15 to-transparent',
    defaultBpm: 180,
    timeSignature: '4/4',
  },
  Bachata: {
    color: 'text-amber-300',
    bg: 'bg-amber-500/15',
    border: 'border-amber-500/30',
    dot: 'bg-amber-400',
    gradient: 'from-amber-500/30 via-rose-500/10 to-transparent',
    defaultBpm: 128,
    timeSignature: '4/4',
  },
  Vals: {
    color: 'text-violet-300',
    bg: 'bg-violet-500/15',
    border: 'border-violet-500/30',
    dot: 'bg-violet-400',
    gradient: 'from-violet-600/30 via-indigo-500/15 to-transparent',
    defaultBpm: 88,
    timeSignature: '3/4',
  },
  Tango: {
    color: 'text-red-300',
    bg: 'bg-red-500/15',
    border: 'border-red-500/30',
    dot: 'bg-red-400',
    gradient: 'from-red-700/35 via-rose-900/15 to-transparent',
    defaultBpm: 122,
    timeSignature: '4/4',
  },
  Swing: {
    color: 'text-emerald-300',
    bg: 'bg-emerald-500/15',
    border: 'border-emerald-500/30',
    dot: 'bg-emerald-400',
    gradient: 'from-emerald-600/30 via-teal-500/15 to-transparent',
    defaultBpm: 140,
    timeSignature: '4/4',
  },
  Otros: {
    color: 'text-sky-300',
    bg: 'bg-sky-500/15',
    border: 'border-sky-500/30',
    dot: 'bg-sky-400',
    gradient: 'from-sky-600/30 via-cyan-500/15 to-transparent',
    defaultBpm: 110,
    timeSignature: '4/4',
  },
};

export const LEVEL_META: Record<
  DanceLevel,
  { color: string; bg: string; border: string }
> = {
  Iniciación: {
    color: 'text-emerald-300',
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/25',
  },
  Intermedio: {
    color: 'text-amber-300',
    bg: 'bg-amber-500/10',
    border: 'border-amber-500/25',
  },
  Avanzado: {
    color: 'text-fuchsia-300',
    bg: 'bg-fuchsia-500/10',
    border: 'border-fuchsia-500/25',
  },
};
