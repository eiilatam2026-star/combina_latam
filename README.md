# COMBINA-LATAM

Registro clínico multicéntrico latinoamericano para pacientes con enfermedad inflamatoria intestinal.

## Flujo funcional

- **Formulario público:** el profesional entra directamente a `/register`, diligencia el caso, lo envía y finaliza. No crea una cuenta ni inicia sesión.
- **Persistencia:** cada envío se guarda en PostgreSQL. Los registros permanecen aunque se cierre el navegador o se vuelva a desplegar la aplicación.
- **Dashboard público:** presenta únicamente estadísticas agregadas y no expone registros individuales.
- **Administración protegida:** una cuenta única de Firebase Email/Password puede consultar la base completa, buscar, descargar un CSV compatible con Excel y eliminar registros de prueba.
- **Seudonimización:** el número de identificación se usa solo para generar una huella HMAC-SHA-256 y no se almacena en texto legible.

## Arquitectura

```text
Formulario React/Vite
        ↓ POST /api/patients
Vercel Function / Express
        ↓
PostgreSQL / Neon (memoria persistente)

Administrador
        ↓ Firebase Email/Password
Panel /admin
        ↓
Consultar · descargar · eliminar
```

## Requisitos

- Node.js 22
- PostgreSQL, recomendado Neon conectado a Vercel
- Proyecto Firebase con Authentication habilitado para Email/Password
- Cuenta de servicio de Firebase para verificar los tokens del administrador

## Configuración del administrador

1. Abra Firebase Console y seleccione el proyecto de la aplicación.
2. Vaya a **Authentication → Sign-in method**.
3. Habilite **Email/Password**. No es necesario habilitar Email Link.
4. Vaya a **Authentication → Users → Add user**.
5. Cree únicamente el usuario administrador con:
   - Correo: el mismo valor de `ADMIN_EMAILS` y `VITE_ADMIN_EMAIL`.
   - Contraseña: una contraseña fuerte que no debe subirse al repositorio.
6. En Vercel configure:

```env
ADMIN_EMAILS=eiilatam2026@gmail.com
VITE_ADMIN_EMAIL=eiilatam2026@gmail.com
```

El servidor valida tanto el token de Firebase como la lista `ADMIN_EMAILS`; conocer solamente la contraseña no autoriza otro correo.

## Configuración de la base de datos persistente

1. En Vercel abra **Storage / Marketplace** y cree o conecte una base PostgreSQL de Neon.
2. Conecte la base al proyecto de Vercel.
3. Copie la cadena de conexión pooled en `DATABASE_URL` si la integración no la crea automáticamente.
4. Abra el SQL Editor de Neon y ejecute todo el archivo:

```text
database/init.sql
```

5. Compruebe la conexión después del despliegue visitando:

```text
/api/ready
```

Debe responder `status: ready`.

## Variables obligatorias en Vercel

```text
DATABASE_URL
DATABASE_SSL
DATABASE_POOL_MAX
FIREBASE_PROJECT_ID
FIREBASE_CLIENT_EMAIL
FIREBASE_PRIVATE_KEY o FIREBASE_PRIVATE_KEY_BASE64
ADMIN_EMAILS
VITE_ADMIN_EMAIL
PATIENT_HASH_SECRET
```

Para generar `PATIENT_HASH_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## Ejecución local

1. Copie `.env.example` como `.env.local` y complete las variables.
2. Instale dependencias:

```bash
npm ci
```

3. Cree la estructura de la base:

```bash
npm run db:push
```

También puede ejecutar `database/init.sql` en Neon.

4. Inicie la aplicación:

```bash
npm run dev
```

5. Abra `http://localhost:3000`.

## Despliegue en Vercel

- Framework: `Vite`
- Build command: `npm run build`
- Output directory: `dist`
- Install command: `npm ci`
- Root directory: `./`

Después de agregar o modificar variables de entorno, genere un nuevo deployment.

## Eliminación de pruebas

El administrador puede eliminar pacientes desde `/admin`. La eliminación es permanente y elimina las tablas relacionadas dentro de una transacción. No utilice esta función sobre registros reales sin una política formal de corrección, auditoría y retención de datos.

## Seguridad

Nunca suba a GitHub:

- `.env.local`
- contraseñas
- claves de cuenta de servicio
- exportaciones con datos clínicos

Antes de usar información real, configure controles antiabuso para el formulario público, revise el protocolo ético y valide la política de tratamiento de datos aplicable.
