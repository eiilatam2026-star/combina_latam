import React from 'react';

interface StepProps {
  data: Record<string, any>;
  update: (field: string, value: any) => void;
}

export function Step7_Laboratorio({ data, update }: StepProps) {
  return (
    <div className="space-y-6">
      <p className="text-sm text-slate-500 mb-4">Ningún campo es obligatorio si el dato no está disponible.</p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[
          { id: 'pcr', label: 'PCR (mg/L)' },
          { id: 'calprotectinaFecal', label: 'Calprotectina fecal (µg/g)' },
          { id: 'albumina', label: 'Albúmina (g/dL)' },
          { id: 'hemoglobina', label: 'Hemoglobina (g/dL)' },
          { id: 'plaquetas', label: 'Plaquetas (x10³/mm³)' }
        ].map(field => (
          <div key={field.id}>
            <label className="block text-sm font-medium text-slate-700 mb-1">{field.label}</label>
            <input type="number" step="any" value={data[field.id] || ''} onChange={e => update(field.id, e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function Step8_Indices({ data, update }: StepProps) {
  return (
    <div className="space-y-6">
      <p className="text-sm text-slate-500 mb-4">Ningún campo es obligatorio si el dato no está disponible.</p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[
          { id: 'pucaiBasal', label: 'PUCAI basal (0–85)' },
          { id: 'pcdaiBasal', label: 'PCDAI basal' },
          { id: 'cdaiBasal', label: 'CDAI basal (EC)' },
          { id: 'mayoParcialBasal', label: 'Mayo parcial basal (CU)' }
        ].map(field => (
          <div key={field.id}>
            <label className="block text-sm font-medium text-slate-700 mb-1">{field.label}</label>
            <input type="number" step="any" value={data[field.id] || ''} onChange={e => update(field.id, e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function Step9_Endoscopia({ data, update }: StepProps) {
  return (
    <div className="space-y-6">
      <p className="text-sm text-slate-500 mb-4">Ningún campo es obligatorio si el dato no está disponible.</p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">SES-CD basal (EC)</label>
          <input type="number" value={data.sesCdBasal || ''} onChange={e => update('sesCdBasal', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Subpuntaje endoscópico de Mayo basal (CU)</label>
          <select value={data.subpuntajeEndoscopicoMayoBasal || ''} onChange={e => update('subpuntajeEndoscopicoMayoBasal', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500">
            <option value="">Seleccione...</option>
            {['normal', 'leve', 'moderado', 'severo', 'Sin dato'].map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">UCEIS basal (CU)</label>
          <input type="number" value={data.uceisBasal || ''} onChange={e => update('uceisBasal', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Úlceras profundas</label>
          <select value={data.ulcerasProfundas || ''} onChange={e => update('ulcerasProfundas', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500">
            <option value="">Seleccione...</option>
            {['Sí', 'No', 'Sin dato'].map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
      </div>
    </div>
  );
}
