# Auditoría de datos ficticios (Ley 25.326) — C-24 `manual-publico`

Fecha: 2026-11-30. Alcance: los textos del manual (`frontend/src/features/manual/`), las 14 capturas de
`frontend/public/manual/` y el generador `frontend/scripts/capturas-manual.mjs`.

## Origen de las capturas

Las capturas **no** salen de una base de datos (ni de desarrollo ni de demo). `npm run capturas-manual` recorre la
SPA real en Chrome e intercepta **todos** los pedidos a `/api/**` con `page.route`, respondiendo con datos escritos a
mano en el propio script. Un pedido no previsto responde 404 y se informa. Así ninguna captura puede contener un dato
que no esté en ese archivo, y cualquiera puede regenerarlas sin backend ni seed.

## Datos usados (todos ficticios)

| Tipo | Valores | Por qué son ficticios |
|---|---|---|
| Pacientes | Juan Pérez, Ana Gómez, María Rodríguez, Lucas Fernández, Sofía Martínez, Tomás Acosta, Carla Benítez, Pablo Herrera, Lucía Romero, Diego Suárez, Paula Castro | Nombres genéricos de ejemplo, sin vínculo con personas del consultorio |
| Profesionales | Valeria Blanco (MP-0001), Martín Silva (MP-0002) | Ficticios, los del design D4; matrículas de ejemplo |
| DNI | 20.000.001, 20.000.004, 30.000.005, 20.000.006, 30.000.007 | Serie de prueba `20.000.00X` / `30.000.00X` (design D4) |
| Teléfonos | 011 15 5555-0000, 011 15 5555-0001 (y `wa.me/5491155550001`) | Bloque `5555`, reservado para ejemplos |
| Emails | `*@example.com` (administrador, recepcion, valeria.blanco, martin.silva, juan.perez, consultorio) | `example.com` está reservado para documentación (RFC 2606) |
| Clínicos | Solo nombres de prestación (Consulta, Limpieza dental, Extracción, Blanqueamiento) | Sin historias clínicas, diagnósticos ni notas |
| Credenciales | Ninguna contraseña aparece en textos ni capturas; la sesión simulada usa el token `token-demo` | — |

## Verificación

- **Automática (texto del manual)**: `ManualPage.test.tsx` → "los ejemplos usan solo datos ficticios" recorre todo el
  texto renderizado y exige que cada email termine en `@example.com`, cada teléfono en `5555-XXXX` y cada DNI sea de la
  serie `20.000.00X`/`30.000.00X`.
- **Fuentes de las capturas**: búsqueda de emails, teléfonos y DNI en `capturas-manual.mjs` y en
  `src/features/manual/` (2026-11-30): solo aparecen los valores de la tabla.
- **Revisión visual**: se abrieron las 14 capturas una por una. Solo muestran los datos de la tabla, más los rótulos y
  botones de la interfaz.

Resultado: **ninguna captura ni texto contiene datos personales reales, teléfonos auténticos, correos verdaderos ni
información sensible.**
