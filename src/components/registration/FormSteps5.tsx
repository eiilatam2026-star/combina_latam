import React, { useState } from 'react';
import { Info } from 'lucide-react';

interface StepProps {
  data: Record<string, any>;
  update: (field: string, value: any) => void;
}

const DefinitionTooltip = ({ title, desc }: { title: string, desc: string }) => (
  <div className="group relative inline-block ml-1">
    <Info className="w-4 h-4 text-cyan-600 cursor-help" />
    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden w-64 p-3 bg-slate-900 text-white text-xs rounded-lg shadow-lg group-hover:block z-10">
      <strong className="block mb-1 text-cyan-300">{title}</strong>
      {desc}
      <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-900"></div>
    </div>
  </div>
);

const tooltips: Record<string, { title: string, desc: string }> = {
  respuestaClinica: {
    title: 'Respuesta Clínica',
    desc: 'CU: Disminución ≥30% y ≥2 pts en Mayo modificado, con sangrado rectal 0-1. EC: Disminución ≥100 pts en CDAI o ≥3 pts en HBI.'
  },
  remisionClinicaEsteroides: {
    title: 'Remisión Libre de Esteroides',
    desc: 'Cumplir criterios de remisión clínica sin uso de corticosteroides por ≥8 semanas antes de la evaluación.'
  },
  respuestaBioquimica: {
    title: 'Respuesta Bioquímica',
    desc: 'PCR con disminución significativa. Calprotectina fecal disminución ≥50%.'
  },
  remisionBioquimica: {
    title: 'Remisión Bioquímica',
    desc: 'PCR ≤3 mg/L. Calprotectina: CU <150 μg/g, EC <250 μg/g.'
  },
  respuestaEndoscopica: {
    title: 'Respuesta Endoscópica',
    desc: 'CU: Disminución ≥1 punto en MES. EC: Disminución ≥50% en SES-CD.'
  },
  curacionMucosa: {
    title: 'Curación Mucosa',
    desc: 'CU: MES 0-1 sin friabilidad. EC: SES-CD ≤2 (o ausencia de úlceras).'
  },
  curacionHistologica: {
    title: 'Curación Histológica',
    desc: 'CU: Geboes ≤2B.0, o normalización con ausencia de neutrófilos en epitelio.'
  },
  curacionTransmural: {
    title: 'Curación Transmural',
    desc: 'EC: Resolución de la inflamación en todo el espesor de la pared evaluada por imagen transversal (RM/ECO).'
  }
};

export function Step10_Desenlaces({ data, update }: StepProps) {
  const [tab, setTab] = useState('ind');
  const isCU = data.ibdType === 'Colitis ulcerativa';
  const isEC = data.ibdType === 'Enfermedad de Crohn';

  const renderSection = (prefix: string) => {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
        {[
          { id: 'RespuestaClinica', label: 'Respuesta clínica', tooltip: tooltips.respuestaClinica },
          { id: 'RemisionClinicaEsteroides', label: 'Remisión libre de esteroides', tooltip: tooltips.remisionClinicaEsteroides },
          { id: 'RespuestaBioquimica', label: 'Respuesta bioquímica', tooltip: tooltips.respuestaBioquimica },
          { id: 'RemisionBioquimica', label: 'Remisión bioquímica', tooltip: tooltips.remisionBioquimica },
          { id: 'RespuestaEndoscopica', label: 'Respuesta endoscópica', tooltip: tooltips.respuestaEndoscopica },
          { id: 'CuracionMucosa', label: 'Curación mucosa', tooltip: tooltips.curacionMucosa },
          ...(isCU ? [{ id: 'CuracionHistologica', label: 'Curación histológica (CU)', tooltip: tooltips.curacionHistologica }] : []),
          ...(isEC ? [{ id: 'CuracionTransmural', label: 'Curación transmural (EC)', tooltip: tooltips.curacionTransmural }] : []),
          { id: 'Hospitalizacion', label: 'Hospitalización' },
          { id: 'CirugiaEII', label: 'Cirugía relacionada con EII' },
          { id: 'CierreFistula', label: 'Cierre de fístula' },
          { id: 'MejoriaFistula', label: 'Mejoría de la fístula' }
        ].map(field => (
          <div key={field.id}>
            <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center">
              {field.label}
              {field.tooltip && <DefinitionTooltip title={field.tooltip.title} desc={field.tooltip.desc} />}
            </label>
            <select value={data[`${prefix}${field.id}`] || ''} onChange={e => update(`${prefix}${field.id}`, e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500">
              <option value="">Seleccione...</option>
              {['Sí', 'No', 'Sin dato'].map(o => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex space-x-1 border-b border-slate-200">
        {[
          { id: 'ind', label: 'Inducción (12-16 sem)' },
          { id: 'm6', label: 'Mantenimiento (6 meses)' },
          { id: 'm12', label: 'Mantenimiento (12 meses)' }
        ].map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 text-sm font-medium rounded-t-lg border-b-2 transition-colors ${tab === t.id ? 'border-cyan-600 text-cyan-600' : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
        {tab === 'ind' && renderSection('ind_')}
        {tab === 'm6' && renderSection('m6_')}
        {tab === 'm12' && (
          <>
            {renderSection('m12_')}
            <div className="mt-8 pt-6 border-t border-slate-300 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">En la última evaluación, ¿continúa con terapia combinada?</label>
                <select value={data.continuaTerapia || ''} onChange={e => update('continuaTerapia', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500">
                  <option value="">Seleccione...</option>
                  {['Sí', 'No', 'Sin dato'].map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
              {data.continuaTerapia === 'No' && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Especificar causa de suspensión</label>
                  <input type="text" value={data.causaSuspensionTerapia || ''} onChange={e => update('causaSuspensionTerapia', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500" />
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function Step11_Seguridad({ data, update }: StepProps) {
  const eventos = [
    'Evento adverso serio',
    'Infección leve',
    'Infección grave',
    'Herpes zóster',
    'Tuberculosis',
    'Infección por CMV',
    'Evento tromboembólico',
    'Neoplasia',
    'Suspensión por toxicidad',
    'Suspensión por falta de respuesta al tratamiento combinado',
    'Muerte'
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">¿Presentó algún evento adverso?</label>
          <select value={data.eventoAdversoCualquiera || ''} onChange={e => update('eventoAdversoCualquiera', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500">
            <option value="">Seleccione...</option>
            {['Sí', 'No', 'Sin dato'].map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <div></div>

        {data.eventoAdversoCualquiera === 'Sí' && eventos.map((ev, i) => (
          <div key={i}>
            <label className="block text-sm font-medium text-slate-700 mb-1">{ev}</label>
            <select value={data[`evento_${i}`] || ''} onChange={e => update(`evento_${i}`, e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500">
              <option value="">Seleccione...</option>
              {['Sí', 'No', 'Sin dato'].map(o => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>
        ))}
        
        {data.eventoAdversoCualquiera === 'Sí' && (
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1">Otra causa (Especifique)</label>
            <input type="text" value={data.eventoAdversoOtraCausa || ''} onChange={e => update('eventoAdversoOtraCausa', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500" />
          </div>
        )}
      </div>
    </div>
  );
}
