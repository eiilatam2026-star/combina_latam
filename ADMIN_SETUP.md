# Activación del acceso único de administración

## Cuenta autorizada

Use el correo configurado en estas dos variables de Vercel:

```env
ADMIN_EMAILS="eiilatam2026@gmail.com"
VITE_ADMIN_EMAIL="eiilatam2026@gmail.com"
```

## Firebase

1. Firebase Console → Authentication → Sign-in method.
2. Active **Email/Password**.
3. Authentication → Users → Add user.
4. Ingrese el correo administrador y una contraseña fuerte.
5. No active Email Link si no lo va a utilizar.

## Comprobación

1. Abra `/auth`.
2. Ingrese la contraseña.
3. Debe redirigir a `/admin`.
4. Si aparece “cuenta sin autorización”, verifique `ADMIN_EMAILS` y vuelva a desplegar.
5. Si aparece `auth/operation-not-allowed`, habilite Email/Password en Firebase.

La contraseña se administra en Firebase y no debe quedar escrita en el repositorio, en `.env` ni en Vercel.
