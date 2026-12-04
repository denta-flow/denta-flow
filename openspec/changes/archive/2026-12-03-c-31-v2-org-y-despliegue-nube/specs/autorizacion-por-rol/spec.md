## MODIFIED Requirements

### Requirement: Origen del frontend permitido
La API SHALL aceptar requests de navegador con el header `Authorization` solo desde los orígenes configurados del frontend: `APP_BASE_URL` y, si está definida, la lista separada por comas de `APP_CORS_ORIGINS`. MUST no habilitar cookies ni credenciales de navegador entre sitios.

#### Scenario: Origen del frontend
- **WHEN** el navegador hace una consulta previa (preflight) desde el origen configurado del frontend pidiendo el header `Authorization`
- **THEN** la API la autoriza

#### Scenario: Origen adicional
- **GIVEN** `APP_BASE_URL=https://turnos.example` y `APP_CORS_ORIGINS=https://vista-previa.example`
- **WHEN** el navegador hace una consulta previa desde cualquiera de los dos
- **THEN** la API la autoriza

#### Scenario: Origen desconocido
- **WHEN** el navegador hace una consulta previa desde un origen que no está configurado
- **THEN** la API no la autoriza
