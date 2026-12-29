/**
 * Résolution de conflits local-first.
 *
 * Règles, dans l'ordre :
 * 1. La révision la plus élevée gagne (horloge logique incrémentée à chaque écriture).
 * 2. À révision égale, le `updated_at` le plus récent gagne (dernier écrivain).
 * 3. À égalité parfaite, le serveur tranche : la copie distante est conservée.
 *
 * Les suppressions sont des tombstones (`deleted_at` renseigné) : elles suivent
 * les mêmes règles, ce qui évite qu'une ligne locale « ressuscite » après un pull.
 */

export interface Versioned {
  revision?: number;
  updated_at?: string;
}

export type ConflictWinner = 'local' | 'remote';

export function resolveConflict(local: Versioned, remote: Versioned): ConflictWinner {
  const localRev = local.revision ?? 0;
  const remoteRev = remote.revision ?? 0;

  if (remoteRev > localRev) {
    return 'remote';
  }
  if (localRev > remoteRev) {
    return 'local';
  }

  const localTime = Date.parse(local.updated_at ?? '') || 0;
  const remoteTime = Date.parse(remote.updated_at ?? '') || 0;

  if (remoteTime > localTime) {
    return 'remote';
  }
  if (localTime > remoteTime) {
    return 'local';
  }

  // Égalité : le serveur est l'arbitre pour converger tous les appareils.
  return 'remote';
}
