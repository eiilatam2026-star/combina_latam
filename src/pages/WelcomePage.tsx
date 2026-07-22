import React from 'react';
import { Link } from 'react-router';
import { UserPlus, BarChart2, Shield, Lock } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export function WelcomePage() {
  const { user } = useAuth();
  
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 relative h-[calc(100vh-64px)] sm:h-auto">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden mt-8">
        <div className="p-8 sm:p-10 text-center sm:text-left">
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-4 tracking-tight">
            Bienvenido a COMBINA-LATAM
          </h1>
          
          <div className="prose prose-slate max-w-none mb-10">
            <p className="text-lg text-slate-600 leading-relaxed">
              El Registro Clínico Multicéntrico Latinoamericano de EII (Enfermedad Inflamatoria Intestinal).
              Nuestra plataforma permite consolidar información epidemiológica y clínica de pacientes en toda Latinoamérica, 
              facilitando la investigación colaborativa y el entendimiento regional de la enfermedad.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 mb-10">
            <Link 
              to="/dashboard" 
              className="group flex flex-col items-center justify-center p-6 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl font-medium transition-all shadow-sm"
            >
              <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-sm mb-3 group-hover:scale-110 transition-transform">
                <BarChart2 className="h-6 w-6 text-cyan-600" />
              </div>
              Ver Dashboard
              <span className="text-xs font-normal text-slate-500 mt-1">Explora las estadísticas de la región</span>
            </Link>

            <Link 
              to="/register" 
              className="group flex flex-col items-center justify-center p-6 bg-cyan-600 hover:bg-cyan-700 text-white rounded-xl font-medium transition-all shadow-sm"
            >
              <div className="w-12 h-12 bg-cyan-500 rounded-full flex items-center justify-center shadow-sm mb-3 group-hover:scale-110 transition-transform">
                <UserPlus className="h-6 w-6 text-white" />
              </div>
              Registrar paciente
              <span className="text-xs font-normal text-cyan-100 mt-1">Acceso directo, sin crear una cuenta</span>
            </Link>
          </div>

          <div className="bg-blue-50 border border-blue-100 rounded-xl p-6 flex items-start text-left">
            <div className="flex-shrink-0 mt-1">
              <Shield className="h-6 w-6 text-cyan-600" />
            </div>
            <div className="ml-4">
              <h3 className="text-base font-semibold text-slate-900">Registro seguro y confidencial</h3>
              <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                La información registrada es almacenada de forma segura para investigación. 
                Los médicos pueden diligenciar y enviar el formulario sin iniciar sesión. El dashboard público muestra únicamente resultados agregados; la base detallada está disponible solo para la administración autorizada.
              </p>
            </div>
          </div>
        </div>
      </div>
      
      {/* Esquinita para acceso Admin / Personal */}
      {!user && (
        <div className="absolute bottom-4 right-4 sm:fixed sm:bottom-6 sm:right-6">
          <Link to="/auth" className="flex items-center text-xs text-slate-400 hover:text-slate-600 bg-white/80 px-3 py-1.5 rounded-full border border-slate-200 shadow-sm transition-colors">
            <Lock className="w-3 h-3 mr-1.5" />
            Acceso administrador
          </Link>
        </div>
      )}
    </div>
  );
}
