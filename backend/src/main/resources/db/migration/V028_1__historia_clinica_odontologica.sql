-- C-28 v2-historia-clinica-y-navegacion: historia clínica odontológica (Ley 26.529).
-- SQL válido en MySQL 8 (InnoDB) y en H2 MODE=MySQL. Archivo en UTF-8 (default de Flyway).
-- Instantes en UTC (DATETIME(6)); fecha_atencion es la fecha local del consultorio.
-- La historia clínica es íntegra e inalterable: las tablas *_versiones son solo-inserción y guardan el contenido
-- anterior a cada edición (design D2). Nada se borra, tampoco al anonimizar al paciente (design D4).

CREATE TABLE fichas_clinicas (
    paciente_id                     BIGINT        NOT NULL PRIMARY KEY,
    alergias                        VARCHAR(1000) NULL,
    medicacion_actual               VARCHAR(1000) NULL,
    antecedentes_medicos            VARCHAR(2000) NULL,
    observaciones_generales         VARCHAR(2000) NULL,
    actualizado_por_profesional_id  BIGINT        NOT NULL,
    actualizado_en                  DATETIME(6)   NOT NULL,
    CONSTRAINT fk_fichas_clinicas_paciente    FOREIGN KEY (paciente_id)                    REFERENCES paciente (id),
    CONSTRAINT fk_fichas_clinicas_profesional FOREIGN KEY (actualizado_por_profesional_id) REFERENCES profesional (id)
) ENGINE=InnoDB;

CREATE TABLE fichas_clinicas_versiones (
    id                          BIGINT AUTO_INCREMENT PRIMARY KEY,
    paciente_id                 BIGINT        NOT NULL,
    alergias                    VARCHAR(1000) NULL,
    medicacion_actual           VARCHAR(1000) NULL,
    antecedentes_medicos        VARCHAR(2000) NULL,
    observaciones_generales     VARCHAR(2000) NULL,
    escrito_por_profesional_id  BIGINT        NOT NULL,
    escrito_en                  DATETIME(6)   NOT NULL,
    reemplazado_en              DATETIME(6)   NOT NULL,
    CONSTRAINT fk_fichas_versiones_ficha       FOREIGN KEY (paciente_id)                REFERENCES fichas_clinicas (paciente_id),
    CONSTRAINT fk_fichas_versiones_profesional FOREIGN KEY (escrito_por_profesional_id) REFERENCES profesional (id)
) ENGINE=InnoDB;

CREATE INDEX ix_fichas_versiones_paciente ON fichas_clinicas_versiones (paciente_id, reemplazado_en);

CREATE TABLE evoluciones_clinicas (
    id                            BIGINT AUTO_INCREMENT PRIMARY KEY,
    paciente_id                   BIGINT        NOT NULL,
    profesional_id                BIGINT        NOT NULL,
    turno_id                      BIGINT        NULL,
    fecha_atencion                DATE          NOT NULL,
    pieza_dental                  VARCHAR(10)   NOT NULL,
    diagnostico                   VARCHAR(2000) NOT NULL,
    tratamiento_realizado         VARCHAR(2000) NOT NULL,
    indicaciones_postoperatorias  VARCHAR(2000) NULL,
    observaciones                 VARCHAR(2000) NULL,
    creado_en                     DATETIME(6)   NOT NULL,
    actualizado_en                DATETIME(6)   NOT NULL,
    CONSTRAINT ck_evoluciones_pieza CHECK (pieza_dental IN (
        '11', '12', '13', '14', '15', '16', '17', '18',
        '21', '22', '23', '24', '25', '26', '27', '28',
        '31', '32', '33', '34', '35', '36', '37', '38',
        '41', '42', '43', '44', '45', '46', '47', '48',
        'general')),
    CONSTRAINT fk_evoluciones_paciente    FOREIGN KEY (paciente_id)    REFERENCES paciente (id),
    CONSTRAINT fk_evoluciones_profesional FOREIGN KEY (profesional_id) REFERENCES profesional (id),
    CONSTRAINT fk_evoluciones_turno       FOREIGN KEY (turno_id)       REFERENCES turno (id)
) ENGINE=InnoDB;

CREATE INDEX ix_evoluciones_paciente_fecha ON evoluciones_clinicas (paciente_id, fecha_atencion);

CREATE TABLE evoluciones_clinicas_versiones (
    id                            BIGINT AUTO_INCREMENT PRIMARY KEY,
    evolucion_id                  BIGINT        NOT NULL,
    turno_id                      BIGINT        NULL,
    fecha_atencion                DATE          NOT NULL,
    pieza_dental                  VARCHAR(10)   NOT NULL,
    diagnostico                   VARCHAR(2000) NOT NULL,
    tratamiento_realizado         VARCHAR(2000) NOT NULL,
    indicaciones_postoperatorias  VARCHAR(2000) NULL,
    observaciones                 VARCHAR(2000) NULL,
    escrito_en                    DATETIME(6)   NOT NULL,
    reemplazado_en                DATETIME(6)   NOT NULL,
    CONSTRAINT fk_evoluciones_versiones_evolucion FOREIGN KEY (evolucion_id) REFERENCES evoluciones_clinicas (id),
    CONSTRAINT fk_evoluciones_versiones_turno     FOREIGN KEY (turno_id)     REFERENCES turno (id)
) ENGINE=InnoDB;

CREATE INDEX ix_evoluciones_versiones_evolucion ON evoluciones_clinicas_versiones (evolucion_id, reemplazado_en);
