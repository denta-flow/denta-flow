-- C-29 v2-ingreso-completo-y-pacientes-ui: recuperación de contraseña y solicitudes de acceso del personal.
-- SQL válido en MySQL 8 (InnoDB) y en H2 MODE=MySQL. Archivo en UTF-8 (default de Flyway). Instantes en UTC.

-- design D3: instante (en segundos) del último cambio de credencial; los JWT con iat anterior dejan de valer.
-- NULL en los usuarios existentes: su comportamiento no cambia hasta el primer cambio de contraseña.
ALTER TABLE usuario ADD COLUMN credencial_cambiada_en DATETIME(6) NULL;

-- design D1: solo el hash SHA-256 (hex) del token del enlace; un solo uso y vencimiento a los 60 minutos.
CREATE TABLE tokens_recuperacion_contrasena (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    usuario_id  BIGINT      NOT NULL,
    token_hash  VARCHAR(64) NOT NULL,
    expira_en   DATETIME(6) NOT NULL,
    usado_en    DATETIME(6) NULL,
    creado_en   DATETIME(6) NOT NULL,
    CONSTRAINT uk_tokens_recuperacion_hash UNIQUE (token_hash),
    CONSTRAINT fk_tokens_recuperacion_usuario FOREIGN KEY (usuario_id) REFERENCES usuario (id)
) ENGINE=InnoDB;

CREATE INDEX ix_tokens_recuperacion_usuario ON tokens_recuperacion_contrasena (usuario_id, usado_en);

-- design D4: pedido de acceso del personal. No es un usuario: el administrador lo aprueba (y ahí se crea el usuario
-- con las reglas de C-04) o lo rechaza. Nunca guarda la contraseña, solo su hash.
CREATE TABLE solicitudes_de_acceso (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    nombre          VARCHAR(120) NOT NULL,
    email           VARCHAR(254) NOT NULL,
    credencial_hash VARCHAR(100) NOT NULL,
    rol_solicitado  VARCHAR(20)  NOT NULL,
    estado          VARCHAR(20)  NOT NULL,
    creada_en       DATETIME(6)  NOT NULL,
    resuelta_en     DATETIME(6)  NULL,
    resuelta_por    BIGINT       NULL,
    CONSTRAINT ck_solicitudes_rol CHECK (rol_solicitado IN ('recepcion', 'profesional')),
    CONSTRAINT ck_solicitudes_estado CHECK (estado IN ('pendiente', 'aprobada', 'rechazada')),
    CONSTRAINT fk_solicitudes_rol FOREIGN KEY (rol_solicitado) REFERENCES rol (codigo),
    CONSTRAINT fk_solicitudes_resuelta_por FOREIGN KEY (resuelta_por) REFERENCES usuario (id)
) ENGINE=InnoDB;

CREATE INDEX ix_solicitudes_email_estado ON solicitudes_de_acceso (email, estado);
