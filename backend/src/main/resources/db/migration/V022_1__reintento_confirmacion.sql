-- C-22 reintento-confirmacion (design D1 y D2, spec recordatorios-turnos y parametros-consultorio, PA-08).
-- 1) Segundo aviso de confirmación como tipo de notificación propio: una fila por turno gracias a
--    uk_notificacion_turno_tipo. Se reemplaza el CHECK de V014_1 (DROP CONSTRAINT: MySQL 8.0.19+ y H2 MODE=MySQL).
-- 2) Plazo del segundo aviso (X de RN-NO-03): 6 h desde el envío del recordatorio, provisorio hasta que el
--    administrador lo confirme.
-- SQL válido en MySQL 8 y en H2 MODE=MySQL. Archivo en UTF-8 (default de Flyway).

ALTER TABLE notificacion DROP CONSTRAINT ck_notificacion_tipo;
ALTER TABLE notificacion ADD CONSTRAINT ck_notificacion_tipo
    CHECK (tipo IN ('confirmacion', 'recordatorio', 'reintento'));

INSERT INTO parametro (clave, valor, provisorio) VALUES ('reintento-confirmacion-horas', '6', TRUE);
