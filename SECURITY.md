# Seguridad

- No suba `.env`, `.env.local`, credenciales, contraseñas ni cadenas de conexión a GitHub.
- Mantenga el repositorio privado.
- La identificación del paciente no se almacena literalmente. Se utiliza como entrada para una huella HMAC-SHA-256 firmada con `APP_SECRET`.
- La sesión administrativa se guarda en una cookie HttpOnly, Secure en producción y SameSite=Strict.
- Cambie `ADMIN_PASSWORD` y `APP_SECRET` si sospecha exposición.
- Antes de usar datos reales, valide el cumplimiento ético, jurídico y de protección de datos aplicable.
