import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { BackupModal } from './components/BackupModal';
import { Layout, type ActiveRoute } from './components/Layout';
import { Metronome, useMetronome } from './components/Metronome';
import { StepFormModal } from './components/StepFormModal';
import { db, deleteStepWithVideos, initializeDatabase } from './db/database';
import { CatalogPage } from './pages/CatalogPage';
import { StudyPage } from './pages/StudyPage';
import type { DanceLevel, DanceStep, DanceStyle } from './types/dance';

export default function App() {
  const [ready, setReady] = useState(false);
  const [route, setRoute] = useState<ActiveRoute>('catalog');
  const [activeStepId, setActiveStepId] = useState<string | null>(null);
  const [backupOpen, setBackupOpen] = useState(false);
  const [stepModalOpen, setStepModalOpen] = useState(false);
  const [editingStep, setEditingStep] = useState<DanceStep | null>(null);
  const [metronomeDrawerOpen, setMetronomeDrawerOpen] = useState(false);

  const metronome = useMetronome();

  useEffect(() => {
    initializeDatabase().then(() => setReady(true));
  }, []);

  const steps = useLiveQuery(() => db.steps.toArray(), [], []);
  const videoStats = useLiveQuery(
    async () => {
      const videos = await db.videos.toArray();
      const totalBytes = videos.reduce((acc, v) => acc + (v.size || 0), 0);
      return { count: videos.length, totalBytes };
    },
    [],
    { count: 0, totalBytes: 0 }
  );

  const activeStep = activeStepId
    ? steps.find((s) => s.id === activeStepId) ?? null
    : null;

  const handleOpenStep = (step: DanceStep) => {
    setActiveStepId(step.id);
    setRoute('study');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNewStep = () => {
    setEditingStep(null);
    setStepModalOpen(true);
  };

  const handleEditStep = (step: DanceStep) => {
    setEditingStep(step);
    setStepModalOpen(true);
  };

  const handleSaveStep = async (data: {
    id?: string;
    title: string;
    style: DanceStyle;
    level: DanceLevel;
    bpm?: number;
    timeSignature: '3/4' | '4/4';
  }) => {
    const now = Date.now();
    if (data.id) {
      await db.steps.update(data.id, {
        title: data.title,
        style: data.style,
        level: data.level,
        bpm: data.bpm,
        timeSignature: data.timeSignature,
        updatedAt: now,
      });
    } else {
      const newStep: DanceStep = {
        id: `step-${now}-${Math.random().toString(36).slice(2, 7)}`,
        title: data.title,
        style: data.style,
        level: data.level,
        bpm: data.bpm,
        timeSignature: data.timeSignature,
        favorite: false,
        notes: {
          leader: '',
          follower: '',
          counting: '',
        },
        youtubeRefs: [],
        activeSource: { type: 'none' },
        createdAt: now,
        updatedAt: now,
      };
      await db.steps.add(newStep);
      setActiveStepId(newStep.id);
      setRoute('study');
    }
  };

  const handleDeleteStep = async (step: DanceStep) => {
    if (!window.confirm(`¿Eliminar "${step.title}" y sus vídeos locales asociados?`)) {
      return;
    }
    await deleteStepWithVideos(step.id);
    if (activeStepId === step.id) {
      setActiveStepId(null);
      setRoute('catalog');
    }
  };

  const handleToggleFavorite = async (step: DanceStep) => {
    await db.steps.update(step.id, {
      favorite: !step.favorite,
      updatedAt: Date.now(),
    });
  };

  const handleApplyToMetronome = (bpm: number, sig: '3/4' | '4/4') => {
    metronome.applyPreset(bpm, sig);
    setMetronomeDrawerOpen(true);
  };

  if (!ready) {
    return (
      <div className="min-h-screen bg-[#0b0d14] flex items-center justify-center text-slate-400 text-sm">
        Cargando base de datos local...
      </div>
    );
  }

  return (
    <Layout
      route={route}
      onNavigate={(next) => {
        if (next === 'study' && !activeStep) return;
        setRoute(next);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
      onOpenBackup={() => setBackupOpen(true)}
      onNewStep={handleNewStep}
      onToggleMetronomeDrawer={() => setMetronomeDrawerOpen((prev) => !prev)}
      isMetronomeRunning={metronome.isPlaying}
      hasActiveStep={Boolean(activeStep)}
      stepsCount={steps.length}
      videosSizeBytes={videoStats.totalBytes}
    >
      {route === 'catalog' && (
        <CatalogPage
          steps={steps}
          onOpenStep={handleOpenStep}
          onNewStep={handleNewStep}
          onEditStep={handleEditStep}
          onDeleteStep={handleDeleteStep}
          onToggleFavorite={handleToggleFavorite}
          onOpenBackup={() => setBackupOpen(true)}
        />
      )}

      {route === 'study' && activeStep && (
        <StudyPage
          step={activeStep}
          onBack={() => setRoute('catalog')}
          onEditStep={handleEditStep}
          onDeleteStep={handleDeleteStep}
          onToggleFavorite={handleToggleFavorite}
          onApplyToMetronome={handleApplyToMetronome}
        />
      )}

      {route === 'metronome' && (
        <div className="py-2 sm:py-6 space-y-5">
          <div className="text-center max-w-md mx-auto">
            <p className="text-xs font-semibold uppercase tracking-widest text-rose-400">
              Herramienta de práctica
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1">
              Metrónomo de baile
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Temporización exacta con Web Audio API, acento en el tiempo 1 y presets por estilo.
            </p>
          </div>
          <Metronome controller={metronome} />
        </div>
      )}

      {/* Drawer flotante de metrónomo accesible desde cualquier vista */}
      {metronomeDrawerOpen && route !== 'metronome' && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:justify-end p-4 sm:p-6 bg-black/50 backdrop-blur-[2px]"
          onClick={() => setMetronomeDrawerOpen(false)}
        >
          <div
            className="w-full max-w-sm"
            onClick={(e) => e.stopPropagation()}
          >
            <Metronome
              controller={metronome}
              compact
              onClose={() => setMetronomeDrawerOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Modal crear / editar paso */}
      <StepFormModal
        open={stepModalOpen}
        editingStep={editingStep}
        onClose={() => setStepModalOpen(false)}
        onSave={handleSaveStep}
      />

      {/* Modal Backup JSON / ZIP */}
      <BackupModal
        open={backupOpen}
        onClose={() => setBackupOpen(false)}
        stepsCount={steps.length}
        videosCount={videoStats.count}
        videosSizeBytes={videoStats.totalBytes}
      />
    </Layout>
  );
}
