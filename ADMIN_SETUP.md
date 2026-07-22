# Configuración del administrador

La autenticación administrativa no usa Firebase. Funciona con una sesión segura HttpOnly creada por la función de Vercel.

## Variables obligatorias

En `Project > Settings > Environment Variables` agregue:

- `ADMIN_EMAIL`: correo único autorizado.
- `ADMIN_PASSWORD`: contraseña administrativa de al menos 14 caracteres.
- `APP_SECRET`: cadena aleatoria de al menos 32 caracteres.
- `VITE_ADMIN_EMAIL`: correo que se muestra en la pantalla de ingreso.

Marque las variables para **Production**, **Preview** y **Development** y después ejecute **Redeploy**.

## Comportamiento

- El formulario de pacientes es público.
- Solo el administrador puede ingresar a `/auth` y `/admin`.
- La contraseña nunca se guarda en GitHub ni se envía por correo.
- La sesión se conserva en una cookie `HttpOnly`, `SameSite=Lax` y `Secure` en producción.
- La sesión vence después de 8 horas.
