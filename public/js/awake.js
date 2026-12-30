// Garde l'écran allumé pendant une partie (le téléphone reste posé sur la table).

let lock = null;
let wanted = false;

async function acquire() {
  if (!wanted || lock || document.visibilityState !== 'visible' || !navigator.wakeLock) return;
  try {
    lock = await navigator.wakeLock.request('screen');
    lock.addEventListener('release', () => (lock = null));
  } catch {
    lock = null; // refusé (économie d'énergie) : le jeu continue
  }
}

export function keepAwake(on) {
  wanted = on;
  if (on) acquire();
  else lock?.release().catch(() => {});
}

document.addEventListener('visibilitychange', acquire);
