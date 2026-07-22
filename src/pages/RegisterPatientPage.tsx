import React, { useState } from 'react';
import { Check, ChevronRight, AlertCircle, Loader2 } from 'lucide-react';
import { cn } from '../lib/utils';
import { useNavigate } from 'react-router';

import { formSectionsDef } from '../components/registration/FormStepsRegistry';

export function RegisterPatientPage() {
  const [currentStep, setCurrentStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [patientCode, setPatientCode] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  
  const [formData, setFormData] = useState<Record<string, any>>({});
  const navigate = useNavigate();

  const validateCurrentStep = () => {
    const requiredByStep: Record<number, Array<[string, string]>> = {
      0: [
        ['tipoIdentificacion', 'tipo de identificación'],
        ['numeroIdentificacion', 'número de identificación'],
        ['country', 'país participante'],
        ['city', 'ciudad participante'],
        ['institucion', 'institución'],
        ['medicoResponsable', 'nombre del médico'],
        ['fechaNacimiento', 'fecha de nacimiento'],
        ['sexAtBirth', 'sexo al nacer'],
      ],
      1: [
        ['ibdType', 'diagnóstico de EII'],
        ['edadDiagnostico', 'edad al diagnóstico'],
      ],
    };

    const missing = (requiredByStep[currentStep] || []).filter(([field]) => !String(formData[field] || '').trim());
    if (missing.length > 0) {
      setErrorMsg(`Complete los campos obligatorios: ${missing.map(([, label]) => label).join(', ')}.`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return false;
    }

    setErrorMsg('');
    return true;
  };

  const handleNext = () => {
    if (!validateCurrentStep()) return;

    if (currentStep < formSectionsDef.length - 1) {
      setCurrentStep(curr => curr + 1);
      window.scrollTo(0, 0);
    } else {
      handleSubmitData();
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(curr => curr - 1);
      window.scrollTo(0, 0);
    }
  };

  const handleInputChange = (name: string, value: any) => {
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmitData = async () => {
    setIsSubmitting(true);
    setErrorMsg('');
    try {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 30000);
      const res = await fetch('/api?action=register-patient', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
        signal: controller.signal,
      });
      window.clearTimeout(timeout);

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error('La función de guardado no respondió correctamente. Revise el despliegue de las funciones API en Vercel.');
      }
      const resData = await res.json();
      if (!res.ok) throw new Error(resData.error || 'Error al registrar en la base de datos.');
      if (!resData.code) throw new Error('El servidor no devolvió el código del paciente.');
      setPatientCode(resData.code);
      setSuccess(true);
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        setErrorMsg('La solicitud tardó demasiado. Verifique la conexión de la base de datos en Vercel.');
      } else {
        setErrorMsg(err?.message || 'Error desconocido');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 sm:p-12 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Check className="w-8 h-8 text-green-600" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-2">¡Registro Exitoso!</h2>
          <p className="text-slate-500 mb-6 max-w-md mx-auto">
            El paciente ha sido registrado correctamente en la plataforma.
          </p>
          
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 mb-8 inline-block text-left">
            <p className="text-sm font-medium text-slate-500 mb-1">Código de identificación generado:</p>
            <p className="text-3xl font-bold text-cyan-600 tracking-wider font-mono">{patientCode}</p>
            <p className="text-xs text-slate-400 mt-2">Este código confirma que el registro fue recibido correctamente.</p>
          </div>
          
          <div className="flex flex-col sm:flex-row justify-center gap-3">
            <button
              onClick={() => {
                setSuccess(false);
                setCurrentStep(0);
                setFormData({});
                setPatientCode('');
              }}
              className="px-6 py-2.5 bg-cyan-600 text-white rounded-lg text-sm font-medium hover:bg-cyan-700"
            >
              Registrar otro paciente
            </button>
            <button
              onClick={() => navigate('/')}
              className="px-6 py-2.5 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Volver al inicio
            </button>
          </div>
        </div>
      </div>
    );
  }

  const CurrentStepComponent = formSectionsDef[currentStep].component;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Registrar Nuevo Paciente</h1>
        <p className="mt-1 text-sm text-slate-500">
          Complete el formulario y envíelo. No necesita crear una cuenta ni iniciar sesión. Los datos identificables del paciente no se almacenan.
        </p>
      </div>

      <div className="mb-8 overflow-x-auto">
        <nav aria-label="Progress">
          <ol role="list" className="flex items-center min-w-max pb-4">
            {formSectionsDef.map((section, stepIdx) => (
              <li key={section.title} className={cn(stepIdx !== formSectionsDef.length - 1 ? "pr-8 sm:pr-12" : "", "relative")}>
                <div className="absolute inset-0 flex items-center" aria-hidden="true">
                  <div className={cn("h-0.5 w-full", stepIdx < currentStep ? "bg-cyan-600" : "bg-slate-200")} />
                </div>
                <div 
                  className={cn(
                    "relative flex h-8 w-8 items-center justify-center rounded-full border-2",
                    stepIdx < currentStep ? "border-cyan-600 bg-cyan-600" : 
                    stepIdx === currentStep ? "border-cyan-600 bg-white" : "border-slate-300 bg-white"
                  )}
                  title={section.title}
                >
                  {stepIdx < currentStep ? (
                    <Check className="h-5 w-5 text-white" aria-hidden="true" />
                  ) : (
                    <span className={cn("text-xs font-medium", stepIdx === currentStep ? "text-cyan-600" : "text-slate-500")}>
                      {stepIdx + 1}
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </nav>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        {errorMsg && (
          <div className="m-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start">
            <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 mr-3 flex-shrink-0" />
            <p className="text-sm text-red-800">{errorMsg}</p>
          </div>
        )}
        
        <div className="p-6 sm:p-10">
          <h2 className="text-lg font-medium text-slate-900 mb-6">{formSectionsDef[currentStep].title}</h2>
          
          <CurrentStepComponent data={formData} update={handleInputChange} />

          <div className="absolute -left-[10000px] h-px w-px overflow-hidden" aria-hidden="true">
            <label htmlFor="website">No complete este campo</label>
            <input
              id="website"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={formData.website || ''}
              onChange={(event) => handleInputChange('website', event.target.value)}
            />
          </div>

          <div className="mt-10 flex justify-between pt-6 border-t border-slate-100">
            <button
              type="button"
              onClick={handlePrev}
              disabled={currentStep === 0 || isSubmitting}
              className="px-4 py-2 border border-slate-300 rounded-md shadow-sm text-sm font-medium text-slate-700 bg-white hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-cyan-500 disabled:opacity-50"
            >
              Anterior
            </button>
            <button
              type="button"
              onClick={handleNext}
              disabled={isSubmitting}
              className="inline-flex items-center px-6 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-cyan-600 hover:bg-cyan-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-cyan-500 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Guardando...
                </>
              ) : currentStep === formSectionsDef.length - 1 ? (
                'Finalizar Registro'
              ) : (
                <>
                  Siguiente
                  <ChevronRight className="w-4 h-4 ml-2" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
