import { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileJson,
  FolderArchive,
  Upload,
  X,
} from 'lucide-react';
import { formatBytes } from '../db/database';
import {
  exportJsonBackup,
  exportZipBackup,
  importBackupFile,
  type ImportMode,
} from '../utils/backup';

interface BackupModalProps {
  open: boolean;
  onClose: () => void;
  stepsCount: number;
  videosCount: number;
  videosSizeBytes: number;
}

export function BackupModal({
  open,
  onClose,
  stepsCount,
  videosCount,
  videosSizeBytes,
}: BackupModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importMode, setImportMode] = useState<ImportMode>('merge');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusLabel, setStatusLabel] = useState('');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  if (!open) return null;

  const handleExportJson = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const res = await exportJsonBackup();
      setMessage({
        type: 'success',
        text: `Copia JSON exportada (${res.stepsCount} pasos): ${res.filename}`,
      });
    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Error al exportar JSON.',
      });
    } finally {
      setBusy(false);
      setProgress(0);
      setStatusLabel('');
    }
  };

  const handleExportZip = async (includeVideos: boolean) => {
    setBusy(true);
    setMessage(null);
    setProgress(5);
    try {
      const res = await exportZipBackup(includeVideos, (pct, label) => {
        setProgress(pct);
        setStatusLabel(label);
      });
      setMessage({
        type: 'success',
        text: `Archivo ZIP generado (${res.stepsCount} pasos, ${res.videosCount} vídeos): ${res.filename}`,
      });
    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Error al exportar ZIP.',
      });
    } finally {
      setBusy(false);
      setStatusLabel('');
    }
  };

  const handleImportPicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setBusy(true);
    setMessage(null);
    setProgress(10);
    try {
      const res = await importBackupFile(file, importMode, (pct, label) => {
        setProgress(pct);
        setStatusLabel(label);
      });
      setMessage({
        type: 'success',
        text: `Importados ${res.stepsImported} pasos y ${res.videosImported} vídeos locales.`,
      });
    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Error al importar la copia de seguridad.',
      });
    } finally {
      setBusy(false);
      setStatusLabel('');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-[#131826] border border-slate-700/80 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-white">Copias de seguridad</h2>
            <p className="text-xs text-slate-400">
              Pasa tus datos fácilmente entre Android, macOS y Linux
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Resumen local */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-3 text-center">
              <div className="text-xl font-bold text-white">{stepsCount}</div>
              <div className="text-[11px] text-slate-400">Pasos</div>
            </div>
            <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-3 text-center">
              <div className="text-xl font-bold text-emerald-300">{videosCount}</div>
              <div className="text-[11px] text-slate-400">Vídeos locales</div>
            </div>
            <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-3 text-center">
              <div className="text-lg font-bold text-sky-300">{formatBytes(videosSizeBytes)}</div>
              <div className="text-[11px] text-slate-400">Tamaño</div>
            </div>
          </div>

          {/* Exportar */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Exportar Backup
            </h3>
            <div className="grid sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={handleExportJson}
                className="p-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-left transition-all disabled:opacity-50 cursor-pointer"
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <FileJson className="w-4 h-4 text-sky-400" />
                  <span>Solo JSON (rápido)</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Ligero: pasos, notas, enlaces YouTube y ajustes.
                </p>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => handleExportZip(true)}
                className="p-3.5 rounded-xl bg-gradient-to-br from-rose-600/20 to-violet-600/20 hover:from-rose-600/30 hover:to-violet-600/30 border border-rose-500/35 text-left transition-all disabled:opacity-50 cursor-pointer"
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <FolderArchive className="w-4 h-4 text-rose-400" />
                  <span>ZIP completo</span>
                </div>
                <p className="text-[11px] text-slate-300/80 mt-1">
                  Incluye <code className="text-rose-200">data.json</code> + carpeta de vídeos locales.
                </p>
              </button>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleExportZip(false)}
              className="text-xs text-slate-400 hover:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar ZIP sin vídeos</span>
            </button>
          </div>

          {/* Importar */}
          <div className="pt-4 border-t border-slate-800 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Importar Backup (.json o .zip)
            </h3>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setImportMode('merge')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                  importMode === 'merge'
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                    : 'bg-slate-900 border-slate-800 text-slate-400'
                }`}
              >
                Combinar / Actualizar
              </button>
              <button
                type="button"
                onClick={() => setImportMode('replace')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                  importMode === 'replace'
                    ? 'bg-rose-500/15 border-rose-500/40 text-rose-200'
                    : 'bg-slate-900 border-slate-800 text-slate-400'
                }`}
              >
                Reemplazar todo
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.zip,application/json,application/zip"
              className="hidden"
              onChange={handleImportPicked}
            />

            <button
              type="button"
              disabled={busy}
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-dashed border-slate-600 text-sm font-semibold text-white inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Upload className="w-4 h-4 text-sky-400" />
              <span>Seleccionar archivo .json o .zip</span>
            </button>
          </div>

          {/* Progreso */}
          {busy && progress > 0 && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-slate-300">
                <span>{statusLabel || 'Procesando...'}</span>
                <span>{progress}%</span>
              </div>
              <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-rose-500 to-violet-500 transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {/* Mensaje resultado */}
          {message && (
            <div
              className={`rounded-xl p-3 text-xs flex items-start gap-2 border ${
                message.type === 'success'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-200'
              }`}
            >
              {message.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              )}
              <span>{message.text}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
