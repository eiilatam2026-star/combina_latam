import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Mail, ShieldAlert } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../hooks/useAuth';

export function AuthPage() {
  const [email, setEmail] = useState('');
  const [linkSent, setLinkSent] = useState(false);
  const [needsEmailConfirmation, setNeedsEmailConfirmation] = useState(false);
  const [loadingAction, setLoadingAction] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const {
    user,
    authorized,
    loading,
    syncError,
    loginWithGoogle,
    sendEmailLoginLink,
    completeEmailLogin,
    isEmailLoginLink,
    logout,
  } = useAuth();

  useEffect(() => {
    if (!loading && authorized) navigate('/dashboard', { replace: true });
  }, [authorized, loading, navigate]);

  useEffect(() => {
    if (!isEmailLoginLink()) return;

    setLoadingAction(true);
    completeEmailLogin()
      .catch((loginError: any) => {
        if (String(loginError?.message || '').includes('Confirme el correo')) {
          setNeedsEmailConfirmation(true);
        } else {
          setError(loginError?.message || 'No fue posible completar el acceso.');
        }
      })
      .finally(() => setLoadingAction(false));
  }, []);

  const handleSendLink = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoadingAction(true);
    setError('');
    try {
      await sendEmailLoginLink(email);
      setLinkSent(true);
    } catch (sendError: any) {
      setError(sendError?.message || 'No fue posible enviar el enlace.');
    } finally {
      setLoadingAction(false);
    }
  };

  const handleConfirmEmail = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoadingAction(true);
    setError('');
    try {
      await completeEmailLogin(email);
      setNeedsEmailConfirmation(false);
    } catch (confirmError: any) {
      setError(confirmError?.message || 'No fue posible completar el acceso.');
    } finally {
      setLoadingAction(false);
    }
  };

  const handleGoogle = async () => {
    setLoadingAction(true);
    setError('');
    try {
      await loginWithGoogle();
    } catch (googleError: any) {
      setError(googleError?.message || 'No fue posible ingresar con Google.');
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
        <h2 className="mt-4 text-center text-3xl font-bold tracking-tight text-slate-900">Acceso restringido</h2>
        <p className="mt-2 text-center text-sm text-slate-600">
          Portal para administradores e investigadores autorizados.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow-sm sm:rounded-xl sm:px-10 border border-slate-200">
          {user && !loading && !authorized ? (
            <div className="space-y-5 text-center">
              <ShieldAlert className="w-10 h-10 text-amber-500 mx-auto" />
              <div>
                <h3 className="font-semibold text-slate-900">Cuenta sin autorización</h3>
                <p className="mt-2 text-sm text-slate-600">
                  {visibleError || 'El correo autenticado no está habilitado para registrar información.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => logout()}
                className="w-full py-2.5 px-4 rounded-md text-sm font-medium text-white bg-slate-900 hover:bg-slate-800"
              >
                Usar otra cuenta
              </button>
            </div>
          ) : needsEmailConfirmation ? (
            <form className="space-y-6" onSubmit={handleConfirmEmail}>
              <div>
                <label htmlFor="confirm-email" className="block text-sm font-medium text-slate-700">
                  Confirme su correo
                </label>
                <input
                  id="confirm-email"
                  type="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="mt-2 block w-full rounded-md border border-slate-300 py-2.5 px-3 text-sm focus:border-cyan-500 focus:ring-cyan-500"
                  placeholder="medico@institucion.org"
                />
              </div>
              {visibleError && <p className="text-sm text-red-700 bg-red-50 p-3 rounded-md">{visibleError}</p>}
              <button
                type="submit"
                disabled={loadingAction}
                className="w-full py-2.5 px-4 rounded-md text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50"
              >
                {loadingAction ? 'Validando...' : 'Completar acceso'}
              </button>
            </form>
          ) : linkSent ? (
            <div className="space-y-5 text-center">
              <CheckCircle2 className="w-12 h-12 text-green-600 mx-auto" />
              <div>
                <h3 className="font-semibold text-slate-900">Revise su correo</h3>
                <p className="mt-2 text-sm text-slate-600">
                  Enviamos un enlace de acceso a <strong>{email}</strong>. Ábralo en este mismo navegador.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLinkSent(false)}
                className="text-sm font-medium text-cyan-700 hover:text-cyan-800"
              >
                Cambiar correo
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              <form className="space-y-5" onSubmit={handleSendLink}>
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-slate-700">
                    Correo institucional
                  </label>
                  <div className="mt-1 relative">
                    <Mail className="absolute left-3 top-2.5 h-5 w-5 text-slate-400" />
                    <input
                      id="email"
                      name="email"
                      type="email"
                      required
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      className="block w-full pl-10 rounded-md border border-slate-300 py-2.5 pr-3 text-sm focus:border-cyan-500 focus:ring-cyan-500"
                      placeholder="medico@institucion.org"
                    />
                  </div>
                </div>

                {visibleError && <p className="text-sm text-red-700 bg-red-50 p-3 rounded-md">{visibleError}</p>}

                <button
                  type="submit"
                  disabled={loadingAction}
                  className="w-full py-2.5 px-4 rounded-md text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50"
                >
                  {loadingAction ? 'Enviando...' : 'Enviar enlace de acceso'}
                </button>
              </form>

              <div className="relative">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200" /></div>
                <div className="relative flex justify-center text-xs uppercase"><span className="bg-white px-2 text-slate-400">o</span></div>
              </div>

              <button
                type="button"
                disabled={loadingAction}
                onClick={handleGoogle}
                className="w-full py-2.5 px-4 rounded-md border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Continuar con Google
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
