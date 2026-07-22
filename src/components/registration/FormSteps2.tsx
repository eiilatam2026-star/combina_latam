import React from 'react';

interface StepProps {
  data: Record<string, any>;
  update: (field: string, value: any) => void;
}

export function Step3_Fenotipo({ data, update }: StepProps) {
  const getAge = (dob: string) => {
    if (!dob) return null;
    const diff = Date.now() - new Date(dob).getTime();
    if (diff < 0) return null;
    const ageDate = new Date(diff);
    return Math.abs(ageDate.getUTCFullYear() - 1970);
  };

  const age = getAge(data.fechaNacimiento);
  const isPediatric = age !== null && age < 18;
  const isAdult = age !== null && age >= 18;
  const isEC = data.ibdType === 'Enfermedad de Crohn';
  const isCU = data.ibdType === 'Colitis ulcerativa';
  const isNC = data.ibdType === 'EII no clasificable (EII-NC)';

  if (age === null || !data.ibdType) {
    return (
      <div className="p-8 text-center bg-slate-50 rounded-lg border border-slate-200">
        <p className="text-slate-500">Por favor, complete primero la Fecha de Nacimiento y el Diagnóstico de EII para ver la clasificación correspondiente.</p>
      </div>
    );
  }

  if (isNC) {
    return (
      <div className="p-8 text-center bg-slate-50 rounded-lg border border-slate-200">
        <p className="text-slate-500">No aplica clasificación específica para EII no clasificable.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="mb-4 p-4 bg-blue-50 text-blue-800 rounded-lg border border-blue-100 flex items-center">
        <span>Clasificación seleccionada automáticamente: <strong>{isAdult ? 'Montreal' : 'París'}</strong> para <strong>{isEC ? 'Enfermedad de Crohn' : 'Colitis Ulcerativa'}</strong> (Paciente {isAdult ? 'Adulto' : 'Pediátrico'}).</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {isAdult && isEC && (
          <>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Edad al diagnóstico de EC (A)</label>
              <select value={data.edadDiagnosticoEC || ''} onChange={e => update('edadDiagnosticoEC', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500">
                <option value="">Seleccione...</option>
                {['A1 (16 años o menos)', 'A2 (17-40 años)', 'A3 (>40 años)', 'No aplica'].map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Localización de EC (L)</label>
              <select value={data.localizacionEC || ''} onChange={e => update('localizacionEC', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500">
                <option value="">Seleccione...</option>
                {['L1 (íleon terminal)', 'L2 (colon)', 'L3 (ileocolon)', 'L4 (aislada GI alto)', 'No aplica'].map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Comportamiento de EC (B)</label>
              <select value={data.comportamientoEC || ''} onChange={e => update('comportamientoEC', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500">
                <option value="">Seleccione...</option>
                {['B1 (inflamatorio)', 'B2 (estenosante)', 'B3 (penetrante)', 'No aplica'].map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Modificador perianal (P)</label>
              <select value={data.modificadorPerianalEC || ''} onChange={e => update('modificadorPerianalEC', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500">
                <option value="">Seleccione...</option>
                {['Sí', 'No', 'No aplica'].map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
          </>
        )}

        {isPediatric && isEC && (
          <>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Edad al diagnóstico de EC (A)</label>
              <select value={data.edadDiagnosticoEC || ''} onChange={e => update('edadDiagnosticoEC', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500">
                <option value="">Seleccione...</option>
                {['A1a (0–9 años)', 'A1b (10–17 años)', 'No aplica'].map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Localización de EC (L)</label>
              <select value={data.localizacionEC || ''} onChange={e => update('localizacionEC', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500">
                <option value="">Seleccione...</option>
                {['L1 (íleon terminal)', 'L2 (colon)', 'L3 (ileocolon)', 'L4a (GI alto prox. Treitz)', 'L4b (GI alto distal Treitz)', 'No aplica'].map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Comportamiento de EC (B)</label>
              <select value={data.comportamientoEC || ''} onChange={e => update('comportamientoEC', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500">
                <option value="">Seleccione...</option>
                {['B1 (inflamatorio)', 'B2 (estenosante)', 'B3 (penetrante)', 'B2B3 (estenosante y penetrante)', 'No aplica'].map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Retraso del crecimiento (G)</label>
              <select value={data.retrasoCrecimientoEC || ''} onChange={e => update('retrasoCrecimientoEC', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500">
                <option value="">Seleccione...</option>
                {['G0 (sin retraso)', 'G1 (con retraso)', 'No aplica'].map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
          </>
        )}

        {isAdult && isCU && (
          <>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Extensión de CU (E)</label>
              <select value={data.extensionCU || ''} onChange={e => update('extensionCU', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500">
                <option value="">Seleccione...</option>
                {['E1 (proctitis)', 'E2 (colitis izquierda)', 'E3 (colitis extensa/pancolitis)', 'No aplica'].map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Severidad de CU (S)</label>
              <select value={data.severidadCU || ''} onChange={e => update('severidadCU', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500">
                <option value="">Seleccione...</option>
                {['S0 (nunca severa)', 'S1 (alguna vez severa)', 'No aplica'].map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
          </>
        )}

        {isPediatric && isCU && (
          <>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Extensión de CU (E)</label>
              <select value={data.extensionCU || ''} onChange={e => update('extensionCU', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500">
                <option value="">Seleccione...</option>
                {['E1 (proctitis)', 'E2 (colitis izquierda)', 'E3 (colitis extensa)', 'E4 (pancolitis)', 'No aplica'].map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Severidad de CU (S)</label>
              <select value={data.severidadCU || ''} onChange={e => update('severidadCU', e.target.value)} className="w-full rounded-md border-slate-300 py-2 px-3 border focus:border-cyan-500 focus:ring-cyan-500">
                <option value="">Seleccione...</option>
                {['S0 (nunca severa)', 'S1 (alguna vez severa)', 'No aplica'].map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
