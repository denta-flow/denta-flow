## MODIFIED Requirements

### Requirement: Estructura por actor del sistema
El manual SHALL presentarse como una guía interactiva por rol (Paciente, Área de Recepción, Profesional y Administrador del Sistema). Cada recorrido muestra pasos con barra de progreso, la captura real de la pantalla con puntos de atención numerados y la acción a realizar. El usuario MUST poder avanzar, retroceder y cambiar de rol en cualquier momento, con el rol y el paso reflejados en la URL.

#### Scenario: Selector de rol
- **WHEN** un usuario abre `/manual`
- **THEN** ve las cuatro tarjetas de rol y todavía ningún recorrido

#### Scenario: Sección del paciente
- **WHEN** elige "Paciente"
- **THEN** recorre la reserva online paso a paso, la confirmación desde el email, la cancelación o reprogramación dentro de la anticipación mínima y el aviso de privacidad (Ley 25.326)

#### Scenario: Sección de recepción
- **WHEN** elige "Área de Recepción"
- **THEN** recorre la agenda (vistas diaria y semanal con filtros), la carga manual de turnos y sobreturnos, el registro de asistencia, la lista de espera y el recordatorio por WhatsApp

#### Scenario: Sección del profesional
- **WHEN** elige "Profesional"
- **THEN** recorre su agenda personal y la marcación de asistencia de sus pacientes

#### Scenario: Sección del administrador
- **WHEN** elige "Administrador del Sistema"
- **THEN** recorre los recursos, los horarios y bloqueos, los usuarios con su rol, la auditoría y la configuración de parámetros

#### Scenario: Progreso y cambio de rol
- **WHEN** el usuario está en el paso 2 de 5 y elige otra tarjeta de rol
- **THEN** la barra indica el paso 1 del nuevo rol y la URL refleja el rol y el paso

#### Scenario: Puntos de atención con mensaje flotante
- **WHEN** el usuario ve la captura de un paso
- **THEN** un aviso visible le indica que toque los números pulsantes; al tocar uno se abre junto al marcador un mensaje con "Punto N de M", su explicación y "Siguiente punto →" (o "Cerrar" en el último), que queda dentro de la tarjeta en celular y escritorio, se cierra con Escape devolviendo el foco al número y marca el mismo punto en la lista de texto

#### Scenario: Fin del recorrido
- **WHEN** el usuario está en el último paso
- **THEN** en lugar de "Siguiente" ve el botón primario "✓ Finalizar recorrido", y al tocarlo aparece un cierre de éxito con "Ir a probar esta sección" (Paciente → `/reservar`, Recepción y Profesional → `/panel/agenda`, Administrador → `/panel/horarios`), "Repetir recorrido" y "Elegir otro rol"

### Requirement: Accesibilidad y navegación responsive
La guía MUST cumplir las pautas WCAG 2.1 nivel AA:
- un único `<h1>` y una jerarquía de encabezados sin saltos;
- contraste mínimo de 4.5:1 en modo claro y oscuro;
- texto alternativo descriptivo en cada captura;
- tarjetas de rol como botones con estado seleccionado;
- barra de progreso con valor accesible;
- puntos de atención con una lista equivalente en texto;
- operación completa por teclado con foco visible.

#### Scenario: Navegación completa por teclado
- **WHEN** un usuario recorre la guía solo con Tab, Shift+Tab, Enter y Espacio
- **THEN** puede elegir el rol, avanzar y retroceder pasos y activar cada punto de atención, y siempre ve el foco

#### Scenario: Soporte para lectores de pantalla
- **WHEN** un lector de pantalla procesa la guía
- **THEN** anuncia el rol elegido, "Paso N de M", el título del paso, la captura con su texto alternativo y la lista de puntos de atención
