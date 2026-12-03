## MODIFIED Requirements

### Requirement: Botón flotante de WhatsApp en la portada

Cuando el consultorio configuró su número de WhatsApp, la portada SHALL mostrar un botón flotante con un enlace `wa.me` a ese número (sin API, RN-NO-04) y nombre accesible "Escribinos por WhatsApp". El número MUST normalizarse con las reglas del teléfono del paciente: quitar `+`, `00`, espacios, guiones, puntos y paréntesis, y pasar el formato nacional argentino a `549…`. Un número vacío o inválido MUST ocultar el botón sin errores.

#### Scenario: Número configurado

- **GIVEN** `VITE_WHATSAPP_CONSULTORIO` vale `5491100000000`
- **WHEN** un visitante abre `/`
- **THEN** ve el enlace "Escribinos por WhatsApp" hacia `https://wa.me/5491100000000`

#### Scenario: Número con signos y espacios

- **GIVEN** `VITE_WHATSAPP_CONSULTORIO` vale `+54 9 (11) 5555-0000`
- **WHEN** un visitante abre `/`
- **THEN** el enlace apunta a `https://wa.me/5491155550000`

#### Scenario: Número en formato nacional

- **GIVEN** `VITE_WHATSAPP_CONSULTORIO` vale `011 15 5555-0000`
- **WHEN** un visitante abre `/`
- **THEN** el enlace apunta a `https://wa.me/5491155550000`

#### Scenario: Sin número de WhatsApp configurado

- **GIVEN** `VITE_WHATSAPP_CONSULTORIO` está vacío
- **WHEN** un visitante abre `/`
- **THEN** no aparece el botón flotante de WhatsApp

#### Scenario: Número inválido

- **GIVEN** `VITE_WHATSAPP_CONSULTORIO` vale `consultar`
- **WHEN** un visitante abre `/`
- **THEN** no aparece el botón flotante de WhatsApp y la página no muestra errores
