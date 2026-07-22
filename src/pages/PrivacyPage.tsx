import React from 'react';
import { EyeOff, FileText, Lock, Shield } from 'lucide-react';

export function PrivacyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900 flex items-center">
          <Shield className="w-6 h-6 mr-2 text-cyan-600" />
          Privacidad y datos
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Principios de confidencialidad y tratamiento de la información en COMBINA-LATAM.
        </p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-6 sm:p-10">
          <div className="prose prose-slate max-w-none">
            <h2 className="text-xl font-semibold text-slate-900 mb-4">Seudonimización desde el registro</h2>
            <p className="text-slate-600 mb-6 leading-relaxed">
              El profesional ingresa el número de identificación exclusivamente para generar un código estable de trazabilidad.
              <strong> El documento original no se almacena en la base de datos.</strong> El servidor combina ese valor con un
              secreto criptográfico y produce un código seudonimizado mediante HMAC-SHA-256. La plataforma tampoco solicita
              nombres, teléfonos ni correos electrónicos del paciente.
            </p>

            <div className="grid sm:grid-cols-2 gap-6 mb-8">
              <div className="bg-slate-50 p-5 rounded-xl border border-slate-100">
                <Lock className="w-6 h-6 text-cyan-600 mb-3" />
                <h3 className="font-semibold text-slate-900 mb-2">Datos protegidos</h3>
                <p className="text-sm text-slate-600">
                  Cada registro utiliza un código como COL-BOG-A1B2C3D4E5F6. Los registros individuales y la descarga de la base
                  están disponibles únicamente en el área administrativa autenticada.
                </p>
              </div>
              <div className="bg-slate-50 p-5 rounded-xl border border-slate-100">
                <EyeOff className="w-6 h-6 text-cyan-600 mb-3" />
                <h3 className="font-semibold text-slate-900 mb-2">Dashboard público</h3>
                <p className="text-sm text-slate-600">
                  El dashboard presenta únicamente estadísticas agregadas. No muestra el código del paciente ni registros
                  clínicos individuales.
                </p>
              </div>
            </div>

            <h2 className="text-xl font-semibold text-slate-900 mb-4 mt-8">Responsabilidad del profesional que diligencia</h2>
            <p className="text-slate-600 mb-4 leading-relaxed">
              El profesional que registra la información debe contar con las autorizaciones éticas, institucionales y de
              consentimiento que correspondan según el protocolo y la normativa aplicable en cada país.
            </p>

            <div className="bg-blue-50 border border-blue-100 rounded-xl p-5 flex items-start mt-8">
              <FileText className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
              <p className="text-sm text-blue-800 ml-3">
                Los datos seudonimizados continúan sujetos a medidas de seguridad y gobierno de datos. Ningún usuario debe
                intentar reidentificar pacientes ni compartir información fuera de los fines autorizados del registro.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
