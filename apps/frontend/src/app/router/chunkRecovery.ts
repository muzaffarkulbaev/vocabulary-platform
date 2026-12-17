const CHUNK_RELOAD_MARKER = 'vocabulary-platform:chunk-reload';

const CHUNK_LOAD_ERROR =
  /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Loading chunk [\w-]+ failed|ChunkLoadError/i;

interface ChunkRecoveryContext {
  href: string;
  storage: Pick<Storage, 'getItem' | 'setItem'>;
  reload: () => void;
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

export function isChunkLoadError(error: unknown) {
  return CHUNK_LOAD_ERROR.test(errorMessage(error));
}

export function recoverFromStaleChunk(
  error: unknown,
  context: ChunkRecoveryContext = {
    href: window.location.href,
    storage: window.sessionStorage,
    reload: () => window.location.reload()
  }
) {
  if (!isChunkLoadError(error)) {
    return false;
  }

  const marker = `${context.href}\n${errorMessage(error)}`;
  try {
    if (context.storage.getItem(CHUNK_RELOAD_MARKER) === marker) {
      return false;
    }
    context.storage.setItem(CHUNK_RELOAD_MARKER, marker);
  } catch {
    // Avoid a reload loop when sessionStorage is unavailable.
    return false;
  }

  context.reload();
  return true;
}
