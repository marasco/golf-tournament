-- Torneos nuevos. Se puede correr más de una vez sin duplicar.
INSERT INTO tournaments (name, year, is_active)
SELECT t.name, 2027, t.is_active
FROM (VALUES
  ('Polla de Verano', true),
  ('Torneo Apertura', false),
  ('Torneo Clausura', false)
) AS t(name, is_active)
WHERE NOT EXISTS (
  SELECT 1 FROM tournaments x WHERE x.name = t.name AND x.year = 2027
);
