-- PostgreSQL-specific partial unique index to prevent concurrent patient double-booking across different doctors

CREATE UNIQUE INDEX IF NOT EXISTS uk_turnos_paciente_fecha_activos
    ON turnos (paciente_id, fecha_hora)
    WHERE estado != 'CANCELADO';
