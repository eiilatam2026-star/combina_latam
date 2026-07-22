# Correcciones v2.0.0

- Se reemplazó Firebase Authentication por acceso administrativo con correo y contraseña configurados en Vercel.
- Se implementó sesión segura mediante cookie HttpOnly firmada.
- Se separaron las rutas API en funciones individuales de Vercel para evitar errores de invocación.
- Se agregó creación automática de tablas PostgreSQL al primer uso.
- Se mejoraron los mensajes de error de conexión, configuración y validación.
- El dashboard ya no queda cargando indefinidamente: muestra ceros con una base vacía y un diagnóstico si la base falla.
- El formulario público informa si falta DATABASE_URL o APP_SECRET.
- Se mantuvo la descarga CSV para Excel y la eliminación administrativa de pacientes.
