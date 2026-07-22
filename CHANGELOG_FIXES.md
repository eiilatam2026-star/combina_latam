# Correcciones de la versión 3.1

- Se reemplazaron múltiples funciones anidadas por una sola función estable en `/api`.
- Se eliminaron las reglas de rutas globales que podían devolver `index.html` en solicitudes de API.
- Se cambiaron todas las llamadas del frontend a `/api?action=...`.
- Se mantuvo el formulario público y el acceso exclusivo del administrador.
- Se mantuvo la persistencia en PostgreSQL/Neon.
- Se corrigió el dashboard para diferenciar base vacía, base no configurada y API no desplegada.
- Se dejó el acceso por correo y contraseña sin dependencia de Firebase.
- Se conservaron consulta, exportación CSV y eliminación administrativa.
