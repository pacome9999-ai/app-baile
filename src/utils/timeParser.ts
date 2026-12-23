export interface ParsedSegment {
  type: 'text' | 'timestamp';
  value: string;
  seconds?: number;
}

const TIMESTAMP_REGEX = /\[(\d{1,2}):([0-5]\d)\]/g;

/**
 * Convierte una cadena como "[00:15]" o "[1:05]" o "1:05" en segundos.
 * Devuelve null si el formato no es válido.
 */
export function parseTimestampToSeconds(input: string): number | null {
  const cleaned = input.trim().replace(/^\[|\]$/g, '');
  const match = /^(\d{1,2}):([0-5]\d)$/.exec(cleaned);
  if (!match) return null;
  const minutes = Number.parseInt(match[1], 10);
  const seconds = Number.parseInt(match[2], 10);
  return minutes * 60 + seconds;
}

/**
 * Formatea segundos a "[MM:SS]" (o "MM:SS" si includeBrackets=false).
 */
export function formatSeconds(totalSeconds: number, includeBrackets = false): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  return includeBrackets ? `[${formatted}]` : formatted;
}

/**
 * Divide un texto de notas en fragmentos de texto plano y marcas de tiempo clicables.
 */
export function parseNoteSegments(text: string): ParsedSegment[] {
  const segments: ParsedSegment[] = [];
  let lastIndex = 0;

  TIMESTAMP_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = TIMESTAMP_REGEX.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({
        type: 'text',
        value: text.slice(lastIndex, match.index),
      });
    }

    const minutes = Number.parseInt(match[1], 10);
    const seconds = Number.parseInt(match[2], 10);
    segments.push({
      type: 'timestamp',
      value: match[0],
      seconds: minutes * 60 + seconds,
    });

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    segments.push({
      type: 'text',
      value: text.slice(lastIndex),
    });
  }

  return segments;
}

/**
 * Cuenta cuántas marcas de tiempo válidas existen en un texto.
 */
export function countTimestamps(text: string): number {
  const matches = text.match(TIMESTAMP_REGEX);
  return matches ? matches.length : 0;
}
