# Puesta en marcha en Vercel

## 1. Variables obligatorias

Configure en Vercel:

```env
DATABASE_URL=postgresql://...
DATABASE_SSL=true
DATABASE_POOL_MAX=3
ADMIN_EMAIL=eiilatam2026@gmail.com
ADMIN_PASSWORD=SU_CONTRASENA
APP_SECRET=SU_SECRETO_ALEATORIO
VITE_ADMIN_EMAIL=eiilatam2026@gmail.com
```

Después de modificar variables, use **Deployments > Redeploy**.

## 2. Base de datos

Conecte una base PostgreSQL, preferiblemente Neon desde Vercel Marketplace. Use la cadena de conexión pooled como `DATABASE_URL`.

No es obligatorio ejecutar SQL manualmente: la aplicación crea las tablas requeridas en la primera solicitud. También puede ejecutar `database/init.sql` desde el editor SQL de Neon.

## 3. Verificación

Abra, en este orden:

- `/api/health`: confirma que las funciones de Vercel responden.
- `/api/ready`: informa qué variable falta y prueba la base de datos.
- `/dashboard`: con una base vacía debe mostrar indicadores en cero.
- `/register`: registra un paciente ficticio.
- `/auth`: permite iniciar sesión con el correo y contraseña de Vercel.
- `/admin`: permite descargar y eliminar registros.

## 4. Interpretación de errores

- `DATABASE_NOT_CONFIGURED`: falta `DATABASE_URL`.
- `DATABASE_CONNECTION_ERROR`: la URL es incorrecta o la base no permite conexión.
- `APP_SECRET_NOT_CONFIGURED`: falta `APP_SECRET`.
- `ADMIN_PASSWORD_NOT_CONFIGURED`: falta `ADMIN_PASSWORD`.
- `INVALID_CREDENTIALS`: correo o contraseña incorrectos.
