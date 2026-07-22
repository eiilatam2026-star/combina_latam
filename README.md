# COMBINA-LATAM

Registro clínico multicéntrico para pacientes con enfermedad inflamatoria intestinal.

## Flujo funcional

- Los investigadores acceden directamente al formulario público y envían el registro sin crear una cuenta.
- Los datos se guardan de forma persistente en PostgreSQL.
- El administrador ingresa con un único correo y contraseña.
- El administrador puede consultar, buscar, descargar en CSV compatible con Excel y eliminar registros de prueba.

## Arquitectura

- Frontend: React + Vite.
- Hosting: Vercel.
- API: una única Vercel Function en `api/index.js`, llamada mediante `/api?action=...`.
- Base de datos: PostgreSQL/Neon.
- Autenticación administrativa: sesión firmada en cookie HttpOnly; no depende de Firebase.

## Desarrollo local

1. Instale Node.js 22.
2. Ejecute `npm install`.
3. Copie `.env.example` a `.env.local` y complete las variables.
4. Ejecute `npm run dev`.

## Despliegue

Consulte `VERCEL_SETUP.md` y `ADMIN_SETUP.md`.
