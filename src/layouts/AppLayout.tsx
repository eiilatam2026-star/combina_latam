import React, { useState } from 'react';
import { Outlet, Link, useLocation } from 'react-router';
import { useAuth } from '../hooks/useAuth';
import { 
  Home, 
  BarChart2, 
  UserPlus, 
  Files, 
  Info, 
  ShieldCheck, 
  HelpCircle, 
  LogOut,
  Menu,
  X,
  Database
} from 'lucide-react';
import { cn } from '../lib/utils';

export function AppLayout() {
  const { user, authorized, isAdmin, logout } = useAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navigation = [
    { name: 'Inicio', href: '/', icon: Home, roles: ['ALL'] },
    { name: 'Dashboard', href: '/dashboard', icon: BarChart2, roles: ['ALL'] },
    { name: 'Registrar paciente', href: '/register', icon: UserPlus, roles: ['AUTH'] },
    { name: 'Mis registros', href: '/records', icon: Files, roles: ['USER'] },
    { name: 'Base de Datos', href: '/admin', icon: Database, roles: ['ADMIN'] },
    { name: 'Privacidad y datos', href: '/privacy', icon: ShieldCheck, roles: ['ALL'] },
  ];

  const filteredNavigation = navigation.filter(item => {
    if (item.roles.includes('ALL')) return true;
    if ((item.roles.includes('USER') || item.roles.includes('AUTH')) && user && authorized) return true;
    if (item.roles.includes('ADMIN') && isAdmin) return true;
    return false;
  });

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <div className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-slate-900 border-r border-slate-800 shrink-0">
        <div className="flex-1 flex flex-col min-h-0">
          <Link to="/" className="p-6 border-b border-slate-800 block hover:bg-slate-800/50 transition-colors">
            <h1 className="text-xl font-bold tracking-tight text-cyan-400">COMBINA-LATAM</h1>
            <p className="text-[10px] uppercase tracking-widest text-slate-400 font-semibold mt-1">Registro Clínico EII</p>
          </Link>
          <div className="flex-1 flex flex-col overflow-y-auto">
            <nav className="flex-1 py-4 space-y-1">
              {filteredNavigation.map((item) => {
                const isActive = location.pathname === item.href;
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    className={cn(
                      isActive ? 'bg-cyan-600/10 text-cyan-400 border-r-4 border-cyan-400 font-medium' : 'text-slate-400 hover:bg-slate-800 transition-colors',
                      'group flex items-center px-6 py-3 text-sm'
                    )}
                  >
                    <item.icon
                      className={cn(
                        isActive ? 'text-cyan-400 opacity-80' : 'text-slate-400 opacity-50',
                        'mr-3 flex-shrink-0 h-5 w-5'
                      )}
                      aria-hidden="true"
                    />
                    {item.name}
                  </Link>
                );
              })}
            </nav>
          </div>
          
          {user ? (
            <div className="p-4 border-t border-slate-800 bg-slate-950/50">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-full bg-cyan-600 flex items-center justify-center font-bold text-sm uppercase text-white">
                  {user.email?.charAt(0) || 'U'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-white truncate">
                    {user.email?.split('@')[0]}
                  </p>
                  <p className="text-[10px] text-slate-500 truncate">
                    {isAdmin ? 'Administrador' : 'Médico Investigador'}
                  </p>
                </div>
                <button onClick={logout} className="ml-auto text-slate-400 hover:text-white" title="Cerrar sesión">
                  <LogOut className="h-5 w-5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="p-4 border-t border-slate-800 bg-slate-950/50">
               <Link to="/auth" className="flex items-center justify-center w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium rounded transition-colors">
                  Acceso investigadores
               </Link>
            </div>
          )}
        </div>
      </div>

      {/* Mobile header */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-10 bg-slate-900 h-16 flex items-center justify-between px-6 border-b border-slate-800">
        <div>
          <h1 className="text-lg font-bold tracking-tight text-cyan-400">COMBINA-LATAM</h1>
        </div>
        <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="text-slate-300 hover:text-white">
          {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-20 bg-slate-900 pt-16">
          <nav className="px-2 py-4 space-y-1">
            {filteredNavigation.map((item) => {
              const isActive = location.pathname === item.href;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    isActive ? 'bg-cyan-600/10 text-cyan-400' : 'text-slate-300 hover:bg-slate-800',
                    'group flex items-center px-6 py-4 text-base font-medium rounded-md'
                  )}
                >
                  <item.icon className="mr-4 h-6 w-6 opacity-70" />
                  {item.name}
                </Link>
              );
            })}
            
            {user ? (
              <button
                onClick={() => { setMobileMenuOpen(false); logout(); }}
                className="w-full text-left group flex items-center px-6 py-4 text-base font-medium rounded-md text-red-400 hover:bg-slate-800"
              >
                <LogOut className="mr-4 h-6 w-6 opacity-70" />
                Cerrar sesión
              </button>
            ) : (
              <Link
                to="/auth"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-left group flex items-center px-6 py-4 text-base font-medium rounded-md text-slate-300 hover:bg-slate-800"
              >
                <ShieldCheck className="mr-4 h-6 w-6 opacity-70" />
                Acceso investigadores
              </Link>
            )}
          </nav>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 md:pl-64 flex flex-col mt-16 md:mt-0">
        <main className="flex-1 overflow-x-hidden relative">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
