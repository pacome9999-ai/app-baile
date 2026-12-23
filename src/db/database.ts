import Dexie, { type Table } from 'dexie';
import type { AppSetting, DanceStep, LocalVideoRecord } from '../types/dance';

export class BaileDatabase extends Dexie {
  steps!: Table<DanceStep, string>;
  videos!: Table<LocalVideoRecord, string>;
  settings!: Table<AppSetting, string>;

  constructor() {
    super('BaileSalonDB');
    this.version(1).stores({
      steps: 'id, title, style, level, favorite, createdAt, updatedAt',
      videos: 'id, stepId, createdAt',
      settings: 'key',
    });
  }
}

export const db = new BaileDatabase();

const INITIAL_STEPS: DanceStep[] = [
  {
    id: 'demo-enchufla-exhibela',
    title: 'Enchufla y Exhibela',
    style: 'Salsa',
    level: 'Intermedio',
    bpm: 180,
    timeSignature: '4/4',
    favorite: true,
    notes: {
      leader:
        'Comienza desde posición abierta en [00:10] tras la base cubana.\nEn [00:15] marca el paso de cruce hacia la izquierda, levanta la mano derecha sin tirar y cede el espacio para que el Follower pase.\nEn [00:24] realiza el giro propio hacia la derecha en 5-6-7 y cambia de mano para preparar el Exhibela.\nEn [00:32] mantén el brazo en marco firme a la altura de la frente del Follower.',
      follower:
        'En [00:15] avanza en línea recta pasando por delante del Leader con pivote natural en 3.\nMantén la conexión ligera en la palma derecha hasta [00:22] y evita anticipar la vuelta.\nEn [00:32] completa el giro en el eje propio con pasos compactos debajo de la cadera y finaliza mirando al frente en [00:38].',
      counting:
        '1-2-3 (pausa 4): Entrada y preparación [00:10]\n5-6-7 (pausa 8): Enchufla y cruce [00:15]\n1-2-3 (pausa 4): Cierre y conexión [00:24]\n5-6-7 (pausa 8): Vuelta de Exhibela [00:32]\n\nConsejo: practica primero a 0.75x y marca el bucle A-B entre [00:15] y [00:32].',
    },
    youtubeRefs: [],
    activeSource: { type: 'none' },
    createdAt: Date.now() - 1000 * 60 * 60 * 72,
    updatedAt: Date.now() - 1000 * 60 * 60 * 2,
  },
  {
    id: 'demo-giro-natural-vals',
    title: 'Giro Natural (6 tiempos)',
    style: 'Vals',
    level: 'Intermedio',
    bpm: 88,
    timeSignature: '3/4',
    favorite: false,
    notes: {
      leader:
        'Arranca en posición cerrada con diagonal a pared.\nEn [00:08] sale con pie derecho adelante de talón a metatarso; eleva progresivamente al final del tiempo 1.\nEn [00:18] gira la cadera hacia la derecha en el tiempo 2 y junta suavemente en el 3 manteniendo la cabeza a la izquierda.\nEn [00:28] sale con pie izquierdo atrás iniciando el descenso controlado.',
      follower:
        'Mantén el contacto de lado derecho y el arco del cuello amplio.\nEn [00:08] retrocede con pie izquierdo absorbiendo el desplazamiento del Leader.\nEn [00:18] aprovecha la subida del compás para girar sobre la punta y bajar suavemente en [00:28] preparando el paso adelante.',
      counting:
        '1 (fuerte, abajo) - 2 (subida lateral) - 3 (cierre arriba) [00:08]\n4 (descenso atrás) - 5 (pivote suave) - 6 (cierre y balanceo) [00:28]\n\nUsa el metrónomo en compás 3/4 (preset Vals lento, 88 BPM).',
    },
    youtubeRefs: [],
    activeSource: { type: 'none' },
    createdAt: Date.now() - 1000 * 60 * 60 * 48,
    updatedAt: Date.now() - 1000 * 60 * 60 * 5,
  },
  {
    id: 'demo-ocho-adelante-tango',
    title: 'Ocho Adelante con Pausa',
    style: 'Tango',
    level: 'Iniciación',
    bpm: 122,
    timeSignature: '4/4',
    favorite: true,
    notes: {
      leader:
        'Desde abrazo cerrado o abierto, marca una ligera apertura en [00:12].\nDisocia el torso antes de cada pivote en [00:20] sin desplazar el hombro hacia atrás.\nMantén el eje firme en [00:35] para esperar que el Follower complete la transferencia de peso.',
      follower:
        'Proyecta primero la pierna libre y mantén rodillas juntas en el cruce de [00:12].\nEn [00:20] el torso gira primero (disociación) y la cadera sigue en espiral al pisar.\nAprovecha la pausa de [00:35] para proyectar el adorno sutil si la música lo pide.',
      counting:
        'Paso lento (1-2): Apertura y primera proyección [00:12]\nPivote y cruce (3-4): Primer ocho [00:20]\nPivote y cruce (5-6): Segundo ocho [00:30]\nPausa dramática (7-8): Cierre en eje [00:35]',
    },
    youtubeRefs: [],
    activeSource: { type: 'none' },
    createdAt: Date.now() - 1000 * 60 * 60 * 36,
    updatedAt: Date.now() - 1000 * 60 * 60 * 12,
  },
  {
    id: 'demo-basica-onda-bachata',
    title: 'Básica Lateral y Onda Corporal',
    style: 'Bachata',
    level: 'Iniciación',
    bpm: 128,
    timeSignature: '4/4',
    favorite: false,
    notes: {
      leader:
        'Marca los primeros 4 tiempos en posición cerrada suave en [00:06].\nEn [00:15] inicia la onda desde el pecho hacia adelante usando tu frame derecho sin presionar la espalda.\nFinaliza la onda en el tap del tiempo 8 [00:24] preparando el siguiente desplazamiento lateral.',
      follower:
        'Mantén las rodillas flexibles para el movimiento de cadera en el tap [00:06].\nEn [00:15] deja fluir la energía de pecho -> abdomen -> cadera -> rodilla.\nRecupera la postura erguida en [00:24] con peso listo para salir hacia tu derecha.',
      counting:
        '1-2-3-Tap(4): Básica lateral a la izquierda [00:06]\n5-6-7-Tap(8): Básica lateral de regreso [00:12]\n1-2-3-4: Descenso suave de onda [00:15]\n5-6-7-8: Recuperación y salida [00:24]',
    },
    youtubeRefs: [],
    activeSource: { type: 'none' },
    createdAt: Date.now() - 1000 * 60 * 60 * 24,
    updatedAt: Date.now() - 1000 * 60 * 60 * 18,
  },
];

let initPromise: Promise<void> | null = null;

export async function initializeDatabase(): Promise<void> {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    const seeded = await db.settings.get('seeded_v1');
    if (!seeded) {
      const count = await db.steps.count();
      if (count === 0) {
        await db.steps.bulkAdd(INITIAL_STEPS);
      }
      await db.settings.put({ key: 'seeded_v1', value: true });
    }
  })();
  return initPromise;
}

export async function deleteStepWithVideos(stepId: string): Promise<void> {
  await db.transaction('rw', db.steps, db.videos, async () => {
    await db.videos.where('stepId').equals(stepId).delete();
    await db.steps.delete(stepId);
  });
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let value = bytes;
  let idx = 0;
  while (value >= 1024 && idx < units.length - 1) {
    value /= 1024;
    idx += 1;
  }
  return `${value.toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}
