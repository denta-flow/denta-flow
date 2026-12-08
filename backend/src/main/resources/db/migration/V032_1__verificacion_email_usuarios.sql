-- C-32 v2-verificacion-email-usuarios: verificación del email de los usuarios internos.
-- SQL válido en MySQL 8 (InnoDB) y en H2 MODE=MySQL. Archivo en UTF-8 (default de Flyway). Instantes en UTC.

-- design D1: estado de verificación y token pendiente en la misma fila (a lo sumo uno vigente por usuario).
-- design D2: solo el hash SHA-256 (hex) del token del enlace. Los dos motores admiten varios NULL en el índice único.
ALTER TABLE usuario ADD COLUMN email_verificado BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE usuario ADD COLUMN token_verificacion_email VARCHAR(64) NULL;
ALTER TABLE usuario ADD COLUMN token_verificacion_expira_en DATETIME(6) NULL;
ALTER TABLE usuario ADD CONSTRAINT uk_usuario_token_verificacion UNIQUE (token_verificacion_email);

-- Los usuarios que ya existían siguen pudiendo ingresar: quedan verificados.
UPDATE usuario SET email_verificado = TRUE;
