const key = 'vocabulary.activeWorkspaceId';

export function getActiveWorkspace() {
  return window.localStorage.getItem(key);
}

export function saveActiveWorkspace(workspaceId: string) {
  window.localStorage.setItem(key, workspaceId);
}

export function clearActiveWorkspace() {
  window.localStorage.removeItem(key);
}
