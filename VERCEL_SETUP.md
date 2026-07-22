# Puesta en marcha en Vercel — versión 3.1

Esta versión usa **una sola función de Vercel** en `/api`. El parámetro `action` identifica la operación. Esto evita que las rutas del SPA intercepten accidentalmente las solicitudes de autenticación, dashboard o registro.

## 1. Variables obligatorias

En **Vercel > Project > Settings > Environment Variables**, configure:

```env
DATABASE_URL=postgresql://...
DATABASE_SSL=true
DATABASE_POOL_MAX=3
ADMIN_EMAIL=eiilatam2026@gmail.com
ADMIN_PASSWORD=SU_CONTRASENA_DE_14_O_MAS_CARACTERES
APP_SECRET=SU_SECRETO_ALEATORIO_DE_32_O_MAS_CARACTERES
VITE_ADMIN_EMAIL=eiilatam2026@gmail.com
```

Aplique las variables a **Production**, **Preview** y **Development**. Después use **Deployments > Redeploy**.

## 2. Base de datos persistente

Conecte una base PostgreSQL, preferiblemente Neon desde Vercel Marketplace. Use la cadena de conexión **pooled** como `DATABASE_URL`.

La aplicación crea automáticamente las tablas requeridas en la primera solicitud. El archivo `database/init.sql` queda como respaldo para ejecutarlo manualmente en Neon SQL Editor.

## 3. Verificación técnica

Abra estas direcciones usando el dominio final de la aplicación:

- `/api?action=health`: confirma que la función de Vercel responde en JSON.
- `/api?action=ready`: confirma variables y prueba PostgreSQL.
- `/dashboard`: con una base vacía debe mostrar indicadores en cero.
- `/register`: permite registrar un paciente ficticio.
- `/auth`: acceso administrativo.
- `/admin`: consulta, descarga y eliminación.

### Respuesta esperada de health

```json
{
  "status": "ok",
  "service": "combina-latam-api",
  "version": "3.1.0"
}
```

### Respuesta esperada de ready

```json
{
  "status": "ready",
  "configuration": {
    "databaseUrl": true,
    "adminEmail": true,
    "adminPassword": true,
    "appSecret": true
  },
  "database": {
    "status": "ready",
    "patients": 0
  }
}
```

## 4. Interpretación de errores

- Si `/api?action=health` devuelve una página HTML, todavía está desplegada una versión anterior o las reglas de Vercel no se actualizaron.
- `DATABASE_NOT_CONFIGURED`: falta `DATABASE_URL`.
- `DATABASE_CONNECTION_ERROR`: la URL es incorrecta o la base no permite conexión.
- `APP_SECRET_NOT_CONFIGURED`: falta `APP_SECRET`.
- `ADMIN_PASSWORD_NOT_CONFIGURED`: falta `ADMIN_PASSWORD`.
- `INVALID_CREDENTIALS`: correo o contraseña incorrectos.

## 5. Importante

Una base sin pacientes **no debe producir error**. Debe mostrar todos los indicadores en cero. Si el dashboard informa que la función no respondió, el problema es de despliegue/ruta API; si muestra un error de base de datos, el problema es `DATABASE_URL` o la conexión con Neon.
