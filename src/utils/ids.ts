import * as Crypto from 'expo-crypto';

/** Identifiant UUID v4 généré localement, utilisable hors ligne. */
export function createId(): string {
  return Crypto.randomUUID();
}

/** Horodatage ISO-8601 UTC, utilisé pour la résolution de conflits. */
export function nowIso(): string {
  return new Date().toISOString();
}
