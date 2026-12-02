## MODIFIED Requirements

### Requirement: Datos de demostración
El sistema SHALL poder cargar datos de demostración con 3 profesionales, 2 sillones y 6 prestaciones odontológicas con su duración, todos ficticios (Ley 25.326). La carga MUST ocurrir solo cuando se habilita explícitamente, MUST NOT ocurrir en el perfil `test` ni con la configuración por defecto, MUST ser idempotente y MUST NOT modificar una base cuyos recursos no son de demostración.

#### Scenario: Carga en desarrollo
- **WHEN** el backend arranca en el perfil `dev` con la carga de demostración habilitada sobre una base sin recursos
- **THEN** quedan registrados 3 profesionales, 2 sillones y 6 prestaciones activos, y cada profesional realiza al menos una prestación

#### Scenario: Arranque repetido
- **WHEN** el backend vuelve a arrancar con la carga habilitada sobre una base que ya tiene los recursos de demostración
- **THEN** no se duplica ningún recurso; los profesionales de demostración se renombran a Laura Méndez, Martín Pereyra y Sofía Quiroga y las prestaciones de demostración anteriores se desactivan sin borrarse

#### Scenario: Base con recursos propios
- **WHEN** la carga está habilitada y la base tiene recursos pero ninguno de los profesionales de demostración
- **THEN** no se crea ni se modifica ningún recurso

#### Scenario: Perfil de pruebas y configuración por defecto
- **WHEN** el backend arranca en el perfil `test`, o en cualquier perfil sin habilitar la carga
- **THEN** no se carga ningún dato de demostración

#### Scenario: Datos ficticios
- **WHEN** se revisan los datos de demostración
- **THEN** los nombres son ficticios y los emails usan un dominio reservado para ejemplos, sin datos personales reales
