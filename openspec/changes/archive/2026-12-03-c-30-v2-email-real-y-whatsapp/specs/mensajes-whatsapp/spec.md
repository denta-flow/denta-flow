## ADDED Requirements

### Requirement: Textos de WhatsApp sin secretos ni datos clínicos
Los textos prearmados de WhatsApp de la agenda, la oferta de lista de espera, la portada y el comprobante de reserva MUST NOT incluir tokens de recuperación ni de aceptación de ofertas, credenciales, DNI, email ni datos de la historia clínica (Ley 25.326 y Ley 26.529). El único enlace personal admitido es el de confirmación del turno en el mensaje de la agenda, que va solo al teléfono del paciente.

#### Scenario: Oferta de lista de espera
- **WHEN** recepción prepara el WhatsApp de una oferta en curso
- **THEN** el texto no contiene el token ni el enlace de aceptación, y avisa que el enlace llegó por email

#### Scenario: Comprobante de reserva
- **WHEN** el paciente guarda el comprobante en WhatsApp
- **THEN** el texto lleva fecha, hora, prestación y profesional, sin DNI, teléfono, email ni enlaces con token

### Requirement: El panel solo abre enlaces de WhatsApp
El diálogo de WhatsApp del panel SHALL mostrar "Abrir WhatsApp" solo si el enlace recibido empieza con `https://wa.me/`. Cualquier otro valor MUST tratarse como si no hubiera teléfono utilizable.

#### Scenario: Enlace inesperado
- **WHEN** la API devuelve un enlace que no empieza con `https://wa.me/`
- **THEN** el diálogo no muestra "Abrir WhatsApp" y avisa que no hay un teléfono válido
