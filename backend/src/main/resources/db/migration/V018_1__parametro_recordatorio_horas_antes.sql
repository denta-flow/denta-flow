-- C-18 recordatorios-programados: antelación del recordatorio por email (design D2, spec parametros-consultorio,
-- PA-07: un recordatorio por turno, 24 h antes, configurable de 1 a 168 h). Dato de referencia, provisorio hasta
-- que el administrador lo confirme. La tabla notificacion de V014_1 ya trae lo que C-18 necesita (design D1): no
-- hay ALTER. SQL válido en MySQL 8 y en H2 MODE=MySQL. Archivo en UTF-8 (default de Flyway).

INSERT INTO parametro (clave, valor, provisorio) VALUES ('recordatorio-horas-antes', '24', TRUE);
