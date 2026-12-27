type LogLevel = 'info' | 'warn' | 'error';

/** Writes one JSON object per line, so logs can be searched by field instead of by guessing at text. */
export function log(level: LogLevel, event: string, details: Record<string, unknown> = {}): void {
  const { error, ...rest } = details;
  const entry = {
    time: new Date().toISOString(),
    level,
    event,
    ...rest,
    ...(error === undefined
      ? {}
      : { error: error instanceof Error ? `${error.name}: ${error.message}` : String(error) }),
  };
  console[level](JSON.stringify(entry));
}
