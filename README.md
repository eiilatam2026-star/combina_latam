# COMBINA-LATAM

Registro clínico multicéntrico latinoamericano para pacientes con enfermedad inflamatoria intestinal.

Esta versión fue adaptada para funcionar como un único repositorio en **GitHub + Vercel**:

- Frontend: React 19 + Vite.
- API: Express ejecutado mediante Vercel Functions.
- Autenticación: Firebase Authentication con Google y enlace de acceso por correo.
- Autorización: administradores, correos permitidos y dominios institucionales configurables.
- Base de datos: PostgreSQL + Drizzle ORM.
- Seudonimización: HMAC-SHA-256 ejecutado exclusivamente en el servidor.
- Validación automática: GitHub Actions ejecuta TypeScript y el build de Vite.

## 1. Requisitos

- Node.js 22.22 o superior dentro de la rama 22.x.
- Cuenta de GitHub.
- Cuenta de Vercel.
- Proyecto de Firebase.
- Base de datos PostgreSQL; se recomienda Neon mediante Vercel Marketplace.

## 2. Ejecución local

```bash
npm ci
cp .env.example .env.local
```

Complete `.env.local` y después ejecute:

```bash
npm run db:push
npm run dev
```

La aplicación estará disponible en `http://localhost:3000`.

Para validar el proyecto:

```bash
npm run lint
npm run build
```

## 3. Configuración de PostgreSQL

La aplicación utiliza `DATABASE_URL`:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require"
DATABASE_SSL="true"
DATABASE_POOL_MAX="3"
```

Después de configurar la URL, cree o actualice las tablas con una de estas rutas:

```bash
npm run db:push
```

O abra el SQL Editor de Neon y ejecute `database/init.sql` para una base nueva. No ejecute migraciones sin revisar los cambios cuando la base ya contenga información de producción.

## 4. Configuración de Firebase Authentication

En Firebase Console:

1. Abra **Authentication → Sign-in method**.
2. Active **Google**.
3. Active **Email/Password** y habilite **Email link (passwordless sign-in)**.
4. Abra **Authentication → Settings → Authorized domains**.
5. Agregue `localhost`, el dominio de producción de Vercel y cualquier dominio personalizado.

La configuración pública del Web SDK puede cargarse mediante variables `VITE_FIREBASE_*`. Si se dejan vacías, el frontend usa `firebase-applet-config.json`.

## 5. Firebase Admin

En Firebase Console abra **Project settings → Service accounts → Generate new private key**.

Nunca suba el JSON de la cuenta de servicio a GitHub. Copie sus valores a Vercel:

```env
FIREBASE_PROJECT_ID="..."
FIREBASE_CLIENT_EMAIL="..."
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
```

También puede codificar la clave en Base64 y usar:

```env
FIREBASE_PRIVATE_KEY_BASE64="..."
```

## 6. Control de acceso

```env
ADMIN_EMAILS="admin1@institucion.org,admin2@institucion.org"
ALLOWED_EMAILS="investigador1@institucion.org"
ALLOWED_EMAIL_DOMAINS="institucion.org,universidad.edu"
```

Reglas:

- `ADMIN_EMAILS`: usuarios con acceso al panel administrativo.
- `ALLOWED_EMAILS`: investigadores autorizados individualmente.
- `ALLOWED_EMAIL_DOMAINS`: dominios institucionales autorizados.
- Si `ALLOWED_EMAILS` y `ALLOWED_EMAIL_DOMAINS` están vacíos, cualquier usuario autenticado podrá ingresar como investigador.

## 7. Secreto para códigos de pacientes

Genere un secreto independiente de Firebase y PostgreSQL:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Guárdelo como:

```env
PATIENT_HASH_SECRET="..."
```

Debe mantenerse estable. Cambiarlo ocasionará que el mismo documento produzca un código diferente en registros futuros.

## 8. Publicación en GitHub

1. Cree un repositorio **privado**.
2. Suba el contenido de esta carpeta, no una carpeta contenedora adicional.
3. Verifique que `package.json`, `src`, `api`, `vercel.json` e `index.html` estén en la raíz.
4. No suba `.env`, `.env.local`, archivos de cuentas de servicio ni respaldos de la base de datos.

El workflow `.github/workflows/ci.yml` validará cada cambio enviado a `main`.

## 9. Publicación en Vercel

1. En Vercel, seleccione **Add New → Project**.
2. Importe el repositorio de GitHub.
3. Vercel detectará Vite.
4. Mantenga:
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Install Command: `npm ci`
5. Configure todas las variables de `.env.example` en **Settings → Environment Variables**.
6. Aplique las variables a Production y Preview según corresponda.
7. Despliegue.

La carpeta `api` se publica como Vercel Functions y `vercel.json` conserva el enrutamiento de la SPA.

## 10. Verificación posterior al despliegue

Compruebe:

```text
https://SU-DOMINIO/api/health
https://SU-DOMINIO/api/ready
```

Resultados esperados:

```json
{ "status": "ok", "service": "combina-latam-api" }
```

```json
{ "status": "ready" }
```

Luego pruebe:

1. Inicio de sesión con Google.
2. Inicio por enlace enviado al correo.
3. Registro de un paciente de prueba no real.
4. Consulta en “Mis registros”.
5. Acceso administrativo con un correo incluido en `ADMIN_EMAILS`.
6. Eliminación del registro de prueba.

## 11. Consideraciones de producción

Antes de almacenar información clínica real, el responsable del proyecto debe validar al menos:

- aprobación ética y protocolo de investigación;
- consentimiento o base jurídica aplicable en cada país;
- acuerdo de tratamiento de datos con los proveedores;
- política de retención y eliminación;
- copias de seguridad y recuperación;
- revisión de roles y dominios autorizados;
- supresión o agrupación de celdas pequeñas en estadísticas públicas;
- registro de incidentes y trazabilidad de accesos.

La transformación criptográfica del documento es **seudonimización**, no anonimización absoluta.
