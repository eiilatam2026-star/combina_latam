# Seguridad

COMBINA-LATAM procesa información clínica seudonimizada. No publique vulnerabilidades, credenciales o datos de pacientes en Issues de GitHub.

## Reglas mínimas

- Mantener el repositorio privado.
- No confirmar archivos `.env*` salvo `.env.example`.
- No confirmar cuentas de servicio de Firebase.
- Configurar `ADMIN_EMAILS` antes de usar datos reales. Solo esos correos pueden abrir el panel administrativo y descargar la base.
- Rotar inmediatamente cualquier credencial expuesta.
- Restringir la API key pública de Firebase a los dominios y APIs necesarias desde Google Cloud Console.
- Utilizar una base PostgreSQL con cifrado en tránsito, pooling y copias de seguridad.
- No cambiar `PATIENT_HASH_SECRET` sin un plan de migración documentado.

## Reporte

Las vulnerabilidades deben comunicarse de manera privada al responsable técnico del proyecto y no mediante un Issue público.
