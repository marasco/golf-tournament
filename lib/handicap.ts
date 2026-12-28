export const HANDICAP_ALLOWANCES = [100, 85, 80, 75, 70];

export const DEFAULT_ALLOWANCE = 100;

// HCP de juego: porcentaje del HCP cargado, redondeado al entero (.5 hacia arriba)
export function playingHandicap(handicap: number, allowance?: number | null) {
  return Math.round((handicap * (allowance ?? DEFAULT_ALLOWANCE)) / 100);
}

export function netScore(
  gross: number,
  handicap: number,
  allowance?: number | null
) {
  return gross - playingHandicap(handicap, allowance);
}
