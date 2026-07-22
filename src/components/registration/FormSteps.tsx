import React from 'react';
import { Info } from 'lucide-react';

interface StepProps {
  data: Record<string, any>;
  update: (field: string, value: any) => void;
}

export function Step1_Identificacion({ data, update }: StepProps) {
  const getAge = (dob: string) => {
    if (!dob) return '';
    const diff = Date.now() - new Date(dob).getTime();
    if (diff < 0) return '';
    const ageDate = new Date(diff);
    return Math.abs(ageDate.getUTCFullYear() - 1970);
  };

  const getImc = (peso: string, talla: string) => {
    const p = parseFloat(peso);
    const t = parseFloat(talla);
    if (!p || !t) return '';
    return (p / Math.pow(t / 100, 2)).toFixed(2);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Tipo de identificación</label>
          <select value={data.tipoIdentificacion || ''} onChange={e => update('tipoIdentificacion', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500">
            <option value="">Seleccione...</option>
            {['CC', 'CE', 'RC', 'TI', 'PA', 'PE', 'PT'].map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Número de identificación</label>
          <input type="text" value={data.numeroIdentificacion || ''} onChange={e => update('numeroIdentificacion', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">País participante</label>
          <select value={data.country || ''} onChange={e => update('country', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500">
            <option value="">Seleccione país...</option>
            {["Argentina", "Bolivia", "Brasil", "Chile", "Colombia", "Costa Rica", "Cuba", "Ecuador", "El Salvador", "Guatemala", "Honduras", "México", "Nicaragua", "Panamá", "Paraguay", "Perú", "Puerto Rico", "República Dominicana", "Uruguay", "Venezuela"].map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Ciudad participante</label>
          <input type="text" value={data.city || ''} onChange={e => update('city', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500" placeholder="Ej: Bogotá" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Institución (IPS)</label>
          <input type="text" value={data.institucion || ''} onChange={e => update('institucion', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500" />
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-slate-700 mb-1">Nombre del médico</label>
          <input type="text" value={data.medicoResponsable || ''} onChange={e => update('medicoResponsable', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500" />
          <p className="mt-1 text-xs text-slate-500">Nombre del médico especialista a cargo del paciente.</p>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Fecha de nacimiento del paciente</label>
          <input type="date" value={data.fechaNacimiento || ''} onChange={e => update('fechaNacimiento', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Edad calculada (años)</label>
          <input type="text" readOnly value={getAge(data.fechaNacimiento)} className="w-full rounded-md border-slate-300 bg-slate-50 py-2 px-3 border text-slate-500 cursor-not-allowed" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Sexo al nacer</label>
          <select value={data.sexAtBirth || ''} onChange={e => update('sexAtBirth', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500">
            <option value="">Seleccione...</option>
            {['Masculino', 'Femenino'].map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <div></div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Peso (kg)</label>
          <input type="number" step="0.1" value={data.peso || ''} onChange={e => update('peso', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Talla (cm)</label>
          <input type="number" step="1" value={data.talla || ''} onChange={e => update('talla', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">IMC calculado (kg/m²)</label>
          <input type="text" readOnly value={getImc(data.peso, data.talla)} className="w-full rounded-md border-slate-300 bg-slate-50 py-2 px-3 border text-slate-500 cursor-not-allowed" />
        </div>
      </div>
    </div>
  );
}

export function Step2_Enfermedad({ data, update }: StepProps) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-slate-700 mb-1">Diagnóstico de EII</label>
          <select value={data.ibdType || ''} onChange={e => update('ibdType', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500">
            <option value="">Seleccione...</option>
            {['Colitis ulcerativa', 'Enfermedad de Crohn', 'EII no clasificable (EII-NC)'].map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Edad al diagnóstico de EII (años)</label>
          <input type="number" value={data.edadDiagnostico || ''} onChange={e => update('edadDiagnostico', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Edad al inicio de terapia combinada (años)</label>
          <input type="number" value={data.edadInicioACT || ''} onChange={e => update('edadInicioACT', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Duración de la enfermedad (años)</label>
          <input type="number" value={data.duracionEnfermedad || ''} onChange={e => update('duracionEnfermedad', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Enfermedad perianal</label>
          <select value={data.enfermedadPerianal || ''} onChange={e => update('enfermedadPerianal', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500">
            <option value="">Seleccione...</option>
            {['Sí', 'No', 'Sin dato'].map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-slate-700 mb-1">Manifestaciones extraintestinales</label>
          <select value={data.manifestaciones || ''} onChange={e => update('manifestaciones', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500">
            <option value="">Seleccione...</option>
            {['Sí', 'No', 'Sin dato'].map(o => <option key={o} value={o}>{o}</option>)}
          </select>
          {data.manifestaciones === 'Sí' && (
            <div className="mt-3">
              <label className="block text-sm font-medium text-slate-700 mb-1">Especifique manifestación extraintestinal</label>
              <input type="text" value={data.manifestacionesEsp || ''} onChange={e => update('manifestacionesEsp', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500" />
            </div>
          )}
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-slate-700 mb-1">Cirugía previa por EII</label>
          <select value={data.cirugiaPrevia || ''} onChange={e => update('cirugiaPrevia', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500">
            <option value="">Seleccione...</option>
            {['Sí', 'No', 'Sin dato'].map(o => <option key={o} value={o}>{o}</option>)}
          </select>
          {data.cirugiaPrevia === 'Sí' && (
            <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Número de cirugías previas</label>
                <input type="number" value={data.numeroCirugias || ''} onChange={e => update('numeroCirugias', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Especifique cirugías previas</label>
                <input type="text" value={data.cirugiaPreviaEsp || ''} onChange={e => update('cirugiaPreviaEsp', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500" />
              </div>
            </div>
          )}
        </div>
        
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Hospitalizaciones previas por EII</label>
          <input type="number" value={data.hospitalizacionesPrevias || ''} onChange={e => update('hospitalizacionesPrevias', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500" />
        </div>
      </div>
    </div>
  );
}
