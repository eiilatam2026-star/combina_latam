import React from 'react';

interface StepProps {
  data: Record<string, any>;
  update: (field: string, value: any) => void;
}

export function Step4_Historia({ data, update }: StepProps) {
  const options = ['Sí', 'No', 'Sin dato', 'No usó'];
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Número de biológicos previos</label>
          <input type="number" value={data.numeroBiologicosPrevios || ''} onChange={e => update('numeroBiologicosPrevios', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500" />
        </div>
        <div></div>
        
        {['Falla previa a anti-TNF', 'Falla previa a vedolizumab', 'Falla previa a ustekinumab', 'Falla previa a inhibidor JAK'].map((label, i) => {
          const fieldName = ['fallaPreviaAntiTNF', 'fallaPreviaVedolizumab', 'fallaPreviaUstekinumab', 'fallaPreviaInhibidorJAK'][i];
          return (
            <div key={fieldName}>
              <label className="block text-sm font-medium text-slate-700 mb-1">{label}</label>
              <select value={data[fieldName] || ''} onChange={e => update(fieldName, e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500">
                <option value="">Seleccione...</option>
                {options.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
          );
        })}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Dependencia de esteroides</label>
          <select value={data.dependenciaEsteroides || ''} onChange={e => update('dependenciaEsteroides', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500">
            <option value="">Seleccione...</option>
            {options.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
      </div>
    </div>
  );
}

export function Step5_Indicacion({ data, update }: StepProps) {
  const indicaciones = [
    'EII no estenosante, no fistulizante y no perianal refractaria',
    'Enfermedad fistulizante refractaria',
    'Enfermedad estenosante refractaria',
    'Enfermedad perianal compleja',
    'Manifestación extraintestinal severa',
    'Enfermedad inmunomediada concomitante',
    'EII de inicio muy temprano (VEO-IBD)',
    'Enfermedad monogénica',
    'Puente terapéutico',
    'Otra'
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-slate-700 mb-1">Indicación principal de terapia combinada</label>
          <select value={data.indicacionPrincipalACT || ''} onChange={e => update('indicacionPrincipalACT', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500">
            <option value="">Seleccione...</option>
            {indicaciones.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-slate-700 mb-1">Descripción específica de la indicación</label>
          <textarea 
            rows={2} 
            value={data.descripcionIndicacion || ''} 
            onChange={e => update('descripcionIndicacion', e.target.value)} 
            className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500" 
            placeholder="Describa la indicación clínica (por ejemplo, artritis asociada, pioderma gangrenoso, etc.)"
          />
        </div>
      </div>
    </div>
  );
}

export function Step6_Esquema({ data, update }: StepProps) {
  const esquemas = [
    'Anti-TNF + antiintegrina',
    'Anti-TNF + inhibidor JAK',
    'Anti-TNF + anti-IL-12/23',
    'Anti-TNF + anti-IL-23',
    'Inhibidor JAK + antiintegrina',
    'Inhibidor JAK + anti-IL-12/23',
    'Inhibidor JAK + anti-IL-23',
    'Antiintegrina + anti-IL-12/23',
    'Antiintegrina + anti-IL-23',
    'Otro'
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-slate-700 mb-1">Esquema terapéutico (mecanismos de acción)</label>
          <select value={data.esquemaMecanismo || ''} onChange={e => update('esquemaMecanismo', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500">
            <option value="">Seleccione...</option>
            {esquemas.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-slate-700 mb-1">Especifique cuáles biológicos o moléculas pequeñas fueron utilizados</label>
          <input type="text" placeholder="Ej: Infliximab + Vedolizumab" value={data.esquemaEspecifico || ''} onChange={e => update('esquemaEspecifico', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500" />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Fecha de inicio de terapia combinada</label>
          <input type="date" value={data.fechaInicioACT || ''} onChange={e => update('fechaInicioACT', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Duración de terapia combinada (meses)</label>
          <input type="number" value={data.duracionACT || ''} onChange={e => update('duracionACT', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Optimización previa</label>
          <select value={data.optimizacionPrevia || ''} onChange={e => update('optimizacionPrevia', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500">
            <option value="">Seleccione...</option>
            {['Sí', 'No', 'Sin dato'].map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
      </div>
    </div>
  );
}
