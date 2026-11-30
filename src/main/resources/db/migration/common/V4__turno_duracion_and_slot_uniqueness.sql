-- Phase 2 booking & schedule integrity migration (H2 + PostgreSQL compatible, idempotent)

ALTER TABLE turnos ADD COLUMN IF NOT EXISTS duracion_minutos INTEGER DEFAULT 30;
UPDATE turnos SET duracion_minutos = 30 WHERE duracion_minutos IS NULL;

-- Deduplicate any legacy duplicate slots at the same (doctor_id, fecha, hora_inicio) before enforcing uniqueness
DELETE FROM slots_horario
WHERE id NOT IN (
    SELECT MIN(id)
    FROM slots_horario
    GROUP BY doctor_id, fecha, hora_inicio
);

CREATE UNIQUE INDEX IF NOT EXISTS uk_slots_horario_doctor_fecha_hora
    ON slots_horario (doctor_id, fecha, hora_inicio);
