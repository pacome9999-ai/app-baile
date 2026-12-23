import JSZip from 'jszip';
import { db } from '../db/database';
import type { BackupPayload, DanceStep, LocalVideoRecord } from '../types/dance';

const BACKUP_VERSION = 1;

function getDateStamp(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getExtensionFromMime(mimeType: string, fallbackName: string): string {
  const fromName = fallbackName.split('.').pop()?.toLowerCase();
  if (fromName && /^[a-z0-9]{2,5}$/.test(fromName)) return fromName;
  if (mimeType.includes('mp4')) return 'mp4';
  if (mimeType.includes('webm')) return 'webm';
  if (mimeType.includes('quicktime') || mimeType.includes('mov')) return 'mov';
  if (mimeType.includes('ogg')) return 'ogv';
  return 'mp4';
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportJsonBackup(): Promise<{ stepsCount: number; filename: string }> {
  const [steps, settings] = await Promise.all([db.steps.toArray(), db.settings.toArray()]);

  const payload: BackupPayload = {
    version: BACKUP_VERSION,
    app: 'compas-baile-pwa',
    exportedAt: new Date().toISOString(),
    steps,
    settings,
  };

  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const filename = `compas-backup-${getDateStamp()}.json`;
  triggerDownload(blob, filename);
  return { stepsCount: steps.length, filename };
}

export async function exportZipBackup(
  includeVideos: boolean,
  onProgress?: (percent: number, label: string) => void
): Promise<{ stepsCount: number; videosCount: number; filename: string }> {
  onProgress?.(5, 'Leyendo datos locales...');
  const [steps, settings, videos] = await Promise.all([
    db.steps.toArray(),
    db.settings.toArray(),
    includeVideos ? db.videos.toArray() : Promise.resolve([] as LocalVideoRecord[]),
  ]);

  const zip = new JSZip();
  const videoFilesMeta: NonNullable<BackupPayload['videoFiles']> = [];

  if (includeVideos && videos.length > 0) {
    const folder = zip.folder('videos');
    for (let i = 0; i < videos.length; i += 1) {
      const video = videos[i];
      const ext = getExtensionFromMime(video.mimeType, video.name);
      const filename = `videos/${video.id}.${ext}`;
      videoFilesMeta.push({
        id: video.id,
        stepId: video.stepId,
        name: video.name,
        mimeType: video.mimeType,
        size: video.size,
        filename,
        createdAt: video.createdAt,
      });
      folder?.file(`${video.id}.${ext}`, video.blob);
      const pct = 10 + Math.round(((i + 1) / videos.length) * 40);
      onProgress?.(pct, `Empaquetando vídeo ${i + 1} de ${videos.length}...`);
    }
  }

  const payload: BackupPayload = {
    version: BACKUP_VERSION,
    app: 'compas-baile-pwa',
    exportedAt: new Date().toISOString(),
    steps,
    settings,
    videoFiles: videoFilesMeta,
  };

  zip.file('data.json', JSON.stringify(payload, null, 2));

  onProgress?.(55, 'Comprimiendo archivo ZIP...');
  const blob = await zip.generateAsync(
    {
      type: 'blob',
      compression: 'DEFLATE',
      compressionOptions: { level: 3 },
    },
    (metadata) => {
      const pct = 55 + Math.round(metadata.percent * 0.42);
      onProgress?.(pct, `Generando ZIP (${Math.round(metadata.percent)}%)...`);
    }
  );

  const filename = includeVideos
    ? `compas-completo-${getDateStamp()}.zip`
    : `compas-datos-${getDateStamp()}.zip`;

  triggerDownload(blob, filename);
  onProgress?.(100, '¡Copia completada!');
  return { stepsCount: steps.length, videosCount: videos.length, filename };
}

export type ImportMode = 'merge' | 'replace';

export async function importBackupFile(
  file: File,
  mode: ImportMode,
  onProgress?: (percent: number, label: string) => void
): Promise<{ stepsImported: number; videosImported: number }> {
  const isZip =
    file.name.toLowerCase().endsWith('.zip') ||
    file.type === 'application/zip' ||
    file.type === 'application/x-zip-compressed';

  let payload: BackupPayload;
  const videoRecords: LocalVideoRecord[] = [];

  if (isZip) {
    onProgress?.(10, 'Abriendo archivo ZIP...');
    const zip = await JSZip.loadAsync(file);
    const dataFile = zip.file('data.json');
    if (!dataFile) {
      throw new Error('El archivo ZIP no contiene data.json válido.');
    }
    const rawText = await dataFile.async('string');
    payload = validatePayload(JSON.parse(rawText));

    if (payload.videoFiles && payload.videoFiles.length > 0) {
      for (let i = 0; i < payload.videoFiles.length; i += 1) {
        const meta = payload.videoFiles[i];
        const entry = zip.file(meta.filename);
        if (entry) {
          const blob = await entry.async('blob');
          const typedBlob = new Blob([blob], { type: meta.mimeType || 'video/mp4' });
          videoRecords.push({
            id: meta.id,
            stepId: meta.stepId,
            name: meta.name,
            mimeType: meta.mimeType || 'video/mp4',
            size: typedBlob.size,
            blob: typedBlob,
            createdAt: meta.createdAt || Date.now(),
          });
        }
        const pct = 20 + Math.round(((i + 1) / payload.videoFiles.length) * 55);
        onProgress?.(pct, `Extrayendo vídeo ${i + 1} de ${payload.videoFiles.length}...`);
      }
    }
  } else {
    onProgress?.(25, 'Leyendo copia JSON...');
    const rawText = await file.text();
    payload = validatePayload(JSON.parse(rawText));
  }

  onProgress?.(82, 'Guardando en IndexedDB...');

  await db.transaction('rw', db.steps, db.videos, db.settings, async () => {
    if (mode === 'replace') {
      await db.steps.clear();
      await db.videos.clear();
    }

    if (payload.steps.length > 0) {
      // Si se importa solo JSON sin vídeos y ya hay vídeo local en un paso en modo merge,
      // mantenemos la referencia local si no viene reemplazada.
      const existingStepsMap = new Map<string, DanceStep>();
      if (mode === 'merge') {
        const existing = await db.steps.toArray();
        existing.forEach((s) => existingStepsMap.set(s.id, s));
      }

      const videosToSaveIds = new Set(videoRecords.map((v) => v.id));
      const existingVideoIds = new Set((await db.videos.toCollection().primaryKeys()) as string[]);

      const normalizedSteps = payload.steps.map((step) => {
        const current = existingStepsMap.get(step.id);
        const hasIncomingVideo =
          step.localVideoId &&
          (videosToSaveIds.has(step.localVideoId) || existingVideoIds.has(step.localVideoId));

        if (!hasIncomingVideo && current?.localVideoId && existingVideoIds.has(current.localVideoId)) {
          return {
            ...step,
            localVideoId: current.localVideoId,
            localVideoName: current.localVideoName,
            localVideoSize: current.localVideoSize,
          };
        }

        if (step.localVideoId && !hasIncomingVideo) {
          return {
            ...step,
            localVideoId: undefined,
            localVideoName: undefined,
            localVideoSize: undefined,
            activeSource:
              step.activeSource?.type === 'local'
                ? step.youtubeRefs?.length
                  ? { type: 'youtube' as const, refId: step.youtubeRefs[0].id }
                  : { type: 'none' as const }
                : step.activeSource || { type: 'none' as const },
          };
        }

        return step;
      });

      await db.steps.bulkPut(normalizedSteps);
    }

    if (videoRecords.length > 0) {
      await db.videos.bulkPut(videoRecords);
    }

    if (payload.settings && payload.settings.length > 0) {
      await db.settings.bulkPut(payload.settings);
    }
    await db.settings.put({ key: 'seeded_v1', value: true });
  });

  onProgress?.(100, '¡Importación completada!');
  return {
    stepsImported: payload.steps.length,
    videosImported: videoRecords.length,
  };
}

function validatePayload(data: unknown): BackupPayload {
  if (!data || typeof data !== 'object') {
    throw new Error('El archivo no tiene un formato JSON válido.');
  }
  const obj = data as Partial<BackupPayload>;
  if (!Array.isArray(obj.steps)) {
    throw new Error('No se encontró la lista de pasos ("steps") en la copia.');
  }
  return {
    version: obj.version || 1,
    app: 'compas-baile-pwa',
    exportedAt: obj.exportedAt || new Date().toISOString(),
    steps: obj.steps,
    settings: Array.isArray(obj.settings) ? obj.settings : [],
    videoFiles: Array.isArray(obj.videoFiles) ? obj.videoFiles : [],
  };
}
