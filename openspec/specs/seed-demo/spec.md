# seed-demo Specification

## Purpose

Dejar la base local de desarrollo lista para demostrar DentaFlow: limpiar los residuos de las pruebas contra MySQL y sembrar, de forma idempotente y solo con datos ficticios, prestaciones, profesionales, sillones, pacientes, turnos creados por el servicio transaccional y entradas de la lista de espera (CHANGES.md §C-26).

## Requirements

### Requirement: Limpieza de residuos de pruebas en la base de desarrollo
Al arrancar con los datos de demostración habilitados (perfil `dev`), el sistema SHALL borrar los registros que dejaron las pruebas contra MySQL en la base local y sus dependencias, identificados solo por patrones exclusivos de las pruebas. MUST NOT tocar otros registros.

#### Scenario: Base con residuos
- **WHEN** la aplicación arranca en `dev` y existen una prestación `Limpieza MySQL a1b2c3` con un turno, un sillón `Sillon MySQL a1b2c3`, una prestación `Prestacion-…` y un usuario `mysql-le-…@example.com`
- **THEN** se borran esos registros con sus turnos, historial, notificaciones, lista de espera, horarios, bloqueos y pacientes de prueba, y los recursos del consultorio quedan intactos

#### Scenario: Residuo todavía referenciado
- **WHEN** un usuario de prueba vinculado a un profesional de prueba firmó un parámetro del consultorio
- **THEN** ese usuario y su profesional quedan inactivos en vez de borrarse, y la aplicación arranca igual

### Requirement: Seed solo en desarrollo
La limpieza y el escenario de demostración MUST correr solo con los datos de demostración habilitados y nunca en los perfiles `test` ni `it-mysql`.

#### Scenario: Perfil de pruebas
- **WHEN** corren las pruebas en el perfil `test` o `it-mysql`
- **THEN** no se ejecuta ni la limpieza ni el seed

### Requirement: Recursos odontológicos de demostración
El seed SHALL asegurar 6 prestaciones activas (Consulta y Diagnóstico 30 min, Limpieza Dental y Profilaxis 30 min, Restauración con Resina 45 min, Endodoncia / Conducto 60 min, Blanqueamiento Dental 60 min y Control de Ortodoncia 30 min), los profesionales Laura Méndez, Martín Pereyra y Sofía Quiroga y dos sillones activos.

#### Scenario: Recursos presentes
- **WHEN** la aplicación arranca en `dev`
- **THEN** existen las 6 prestaciones activas con su duración, los 3 profesionales con prestaciones asignadas y los 2 sillones

#### Scenario: Horario de los profesionales
- **WHEN** un profesional de demostración no tiene horario cargado
- **THEN** recibe lunes a viernes de 09:00 a 13:00 y de 14:00 a 18:00

### Requirement: Pacientes, turnos y lista de espera de demostración
El seed SHALL registrar al menos 8 pacientes ficticios con turnos entre hoy y los próximos días hábiles, en estados `confirmado`, `pendiente` y `asistio`, y 2 entradas activas en la lista de espera. Los turnos MUST crearse por el servicio transaccional de turnos y los datos MUST ser ficticios (emails `example.com`, DNI 30.000.xxx, teléfonos 5555).

#### Scenario: Primer arranque
- **WHEN** la aplicación arranca en `dev` sobre una base sin el escenario
- **THEN** quedan 8 pacientes con turnos en los tres estados y 2 entradas activas en la lista de espera

#### Scenario: Fin de semana
- **WHEN** el seed corre un sábado o un domingo
- **THEN** los turnos "de hoy" se ubican en el lunes siguiente, dentro del horario de atención

### Requirement: Idempotencia del seed
Correr el seed varias veces MUST NOT duplicar prestaciones, profesionales, sillones, horarios, pacientes, turnos ni entradas de la lista de espera.

#### Scenario: Arranques siguientes
- **WHEN** la aplicación vuelve a arrancar en `dev`
- **THEN** la cantidad de cada registro de demostración no cambia

### Requirement: Solo el catálogo de demostración activo en desarrollo
Después de sembrar en la base de desarrollo, MUST quedar activo solo el catálogo de demostración. Cualquier otro profesional, sillón o prestación activo SHALL desactivarse, sin borrarse, para que las pantallas muestren únicamente los recursos de demostración.

#### Scenario: Solo el catálogo de demostración activo
- **WHEN** la base de desarrollo tiene además un sillón "Sillón prestado" activo o restos de pruebas con otras firmas (por ejemplo `prof-…@example.com`, `…-simultaneo-…@example.com` o la matrícula `MMY-…`)
- **THEN** los restos de pruebas se retiran y quedan activos solo los 3 profesionales, los 2 sillones y las 6 prestaciones de demostración

#### Scenario: Pacientes de las pruebas de concurrencia
- **WHEN** quedaron pacientes de pruebas cortadas a mitad de camino (`pacienteA@example.com`, `pacienteConcurrente@example.com`, `simultaneo@example.com`, `ana-<dni>@example.com`) o una profesional "Maria Lopez" sin firma reconocible
- **THEN** se retiran, y quedan solo los 8 pacientes de demostración

### Requirement: Historia clínica de demostración
En `dev`, el seed SHALL cargar antecedentes y evoluciones ficticias (con pieza FDI, diagnóstico, tratamiento e indicaciones) en los pacientes de demostración con turnos `asistio`, atribuidas al profesional que los atendió. MUST ser idempotente: un paciente que ya tiene antecedentes no recibe más datos.

#### Scenario: Primer arranque
- **WHEN** arranca el perfil `dev` con la base vacía
- **THEN** los pacientes atendidos de demostración tienen antecedentes y al menos una evolución

#### Scenario: Segundo arranque
- **WHEN** el perfil `dev` arranca otra vez
- **THEN** no se duplican antecedentes ni evoluciones

### Requirement: Usuario profesional de demostración
En `dev`, el seed SHALL crear `profesional@dentaflow.local`, vinculado a Laura Méndez y con el email verificado, solo si existe `APP_SEED_PROFESIONAL_PASSWORD`. Si falta la variable, el usuario ya existe o Laura ya tiene usuario, MUST omitirlo y avisarlo en el log sin la contraseña. La contraseña MUST NOT estar en el repositorio.

#### Scenario: Sin la variable
- **WHEN** arranca `dev` sin `APP_SEED_PROFESIONAL_PASSWORD`
- **THEN** no se crea el usuario y el log lo avisa

#### Scenario: Con la variable
- **WHEN** arranca `dev` con la variable definida
- **THEN** existe `profesional@dentaflow.local` con rol `profesional`, vinculado a Laura Méndez y verificado, que puede ingresar sin pasar por el correo de verificación
