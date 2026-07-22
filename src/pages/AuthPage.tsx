import React, { useEffect, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, LockKeyhole, Mail, ShieldAlert } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../hooks/useAuth';

const configuredAdminEmail =
  String(import.meta.env.VITE_ADMIN_EMAIL || 'eiilatam2026@gmail.com').trim().toLowerCase();

export function AuthPage() {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loadingAction, setLoadingAction] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { authorized, loading, syncError, loginWithPassword } = useAuth();

  useEffect(() => {
    if (!loading && authorized) navigate('/admin', { replace: true });
  }, [authorized, loading, navigate]);

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoadingAction(true);
    setError('');
    try {
      await loginWithPassword(configuredAdminEmail, password);
      navigate('/admin', { replace: true });
    } catch (loginError: any) {
      setError(loginError?.message || 'No fue posible iniciar sesión.');
    } finally {
      setLoadingAction(false);
    }
  };

  const visibleError = error || syncError;

  return (
    <div className="min-h-[calc(100vh-64px)] bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <Link to="/" className="inline-flex items-center text-sm font-medium text-slate-500 hover:text-slate-900 mb-6">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Volver al portal público
        </Link>
        <div className="flex justify-center text-cyan-700">
          <div className="h-16 w-16 rounded-full bg-slate-900 flex items-center justify-center">
            <ShieldAlert className="h-8 w-8 text-cyan-400" />
          </div>
        </div>
        <h2 className="mt-4 text-center text-3xl font-bold tracking-tight text-slate-900">Acceso administrador</h2>
        <p className="mt-2 text-center text-sm text-slate-600">
          Acceso privado para consultar, descargar y depurar la base de datos.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow-sm sm:rounded-xl sm:px-10 border border-slate-200">
          <form className="space-y-5" onSubmit={handleLogin}>
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-slate-700">Correo administrador</label>
              <div className="mt-1 relative">
                <Mail className="absolute left-3 top-2.5 h-5 w-5 text-slate-400" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  value={configuredAdminEmail}
                  readOnly
                  autoComplete="username"
                  className="block w-full pl-10 rounded-md border border-slate-300 bg-slate-50 py-2.5 pr-3 text-sm text-slate-600"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-slate-700">Contraseña</label>
              <div className="mt-1 relative">
                <LockKeyhole className="absolute left-3 top-2.5 h-5 w-5 text-slate-400" />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  className="block w-full pl-10 rounded-md border border-slate-300 py-2.5 pr-11 text-sm focus:border-cyan-500 focus:ring-cyan-500"
                  placeholder="Ingrese su contraseña"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700"
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            {visibleError && (
              <p className="text-sm text-red-700 bg-red-50 border border-red-200 p-3 rounded-md">{visibleError}</p>
            )}

            <button
              type="submit"
              disabled={loadingAction || loading}
              className="w-full py-2.5 px-4 rounded-md text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50"
            >
              {loadingAction ? 'Validando...' : 'Ingresar al panel'}
            </button>

            <p className="text-xs text-slate-500 text-center">
              No depende de Firebase Authentication. La cuenta se configura de forma segura en las variables de Vercel.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
