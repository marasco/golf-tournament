-- Porcentaje de HCP que se usa para calcular el neto de cada torneo
ALTER TABLE tournaments
  ADD COLUMN IF NOT EXISTS handicap_allowance INTEGER NOT NULL DEFAULT 100
  CHECK (handicap_allowance IN (100, 85, 80, 75, 70));

-- La app ya usa esta columna; faltaba en las migraciones
ALTER TABLE hole_scores
  ADD COLUMN IF NOT EXISTS scorer_strokes INTEGER CHECK (scorer_strokes > 0);
