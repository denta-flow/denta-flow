# Tasks — C-31 `v2-org-y-despliegue-nube`

## 1. Configuración de producción

- [x] 1.1 Rojo y verde: `PerfilProdTest` arranca con todas las variables de la nube (salud, administrador, SMTP y CORS con `APP_CORS_ORIGINS`).
- [x] 1.2 Rojo y verde: `it-mysql` fuerza el correo simulado (`PerfilItMysqlTest`).
- [x] 1.3 Rojo y verde: `render.yaml` sin secretos (`BlueprintDeRenderTest`).
- [x] 1.4 Cubrir en `vercel.test.ts` las rutas profundas de la SPA.
- [x] 1.5 Revisar `backend/Dockerfile` y medir la memoria de la API con el límite de 512 MB.

## 2. Documentación

- [x] 2.1 Guía `docs/despliegue-nube-paso-a-paso.md`, portada de la organización y `README.md`.
- [x] 2.2 Actualizar las variables y decisiones de la base de conocimiento y la guía de correo.

## 3. Cierre

- [x] 3.1 Verificación completa, evidencia, `CHANGES.md` y `CLAUDE.md`.
