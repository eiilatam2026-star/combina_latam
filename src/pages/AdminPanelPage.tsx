import React, { useEffect, useMemo, useState } from 'react';
import { Download, Trash2, Database, AlertCircle, Search } from 'lucide-react';
import { auth } from '../lib/firebase';

type PatientRecord = {
  id: number;
  code: string;
  country?: string | null;
  city?: string | null;
  yearOfBirth?: number | null;
  sexAtBirth?: string | null;
  ibdType?: string | null;
  diagnosisYear?: number | null;
  clinicalData?: Record<string, unknown> | null;
  createdAt: string;
};

const baseHeaders: Array<[string, keyof PatientRecord]> = [
  ['ID', 'id'],
  ['Código', 'code'],
  ['País', 'country'],
  ['Ciudad', 'city'],
  ['Año de nacimiento', 'yearOfBirth'],
  ['Sexo al nacer', 'sexAtBirth'],
  ['Tipo de EII', 'ibdType'],
  ['Año de diagnóstico', 'diagnosisYear'],
  ['Fecha de registro', 'createdAt'],
];

function excelSafe(value: unknown): string {
  if (value === null || value === undefined) return '';
  const raw = typeof value === 'object' ? JSON.stringify(value) : String(value);
  const protectedValue = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
  return `"${protectedValue.replace(/"/g, '""')}"`;
}

export function AdminPanelPage() {
  const [patients, setPatients] = useState<PatientRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const fetchPatients = async () => {
    try {
      setLoading(true);
      setError('');
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('La sesión administrativa no está disponible.');
      const res = await fetch('/api/admin/patients', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.error || 'Error al cargar datos.');
      setPatients(payload);
    } catch (err: any) {
      setError(err.message || 'No fue posible cargar la base de datos.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPatients();
  }, []);

  const filteredPatients = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return patients;
    return patients.filter((patient) => {
      const clinical = patient.clinicalData || {};
      return [
        patient.code,
        patient.country,
        patient.city,
        patient.ibdType,
        clinical.institucion,
        clinical.medicoResponsable,
      ].some((value) => String(value || '').toLowerCase().includes(term));
    });
  }, [patients, search]);

  const handleDelete = async (id: number) => {
    if (!window.confirm('¿Está seguro de eliminar permanentemente este registro? Esta acción no se puede deshacer.')) return;
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('La sesión administrativa no está disponible.');
      const res = await fetch(`/api/admin/patients/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.error || 'Error al eliminar.');
      setPatients((current) => current.filter((patient) => patient.id !== id));
    } catch (err: any) {
      window.alert(err.message || 'No fue posible eliminar el registro.');
    }
  };

  const downloadExcelCsv = () => {
    if (patients.length === 0) return;

    const clinicalKeys = Array.from(
      new Set(
        patients.flatMap((patient) => Object.keys(patient.clinicalData || {})),
      ),
    ).sort((a, b) => a.localeCompare(b, 'es'));

    const headers = [...baseHeaders.map(([label]) => label), ...clinicalKeys];
    const rows = patients.map((patient) => {
      const clinical = patient.clinicalData || {};
      const baseValues = baseHeaders.map(([, key]) => {
        if (key === 'createdAt') return new Date(patient.createdAt).toLocaleString('es-CO');
        return patient[key];
      });
      return [...baseValues, ...clinicalKeys.map((key) => clinical[key])];
    });

    const delimiter = ';';
    const csv = [
      headers.map(excelSafe).join(delimiter),
      ...rows.map((row) => row.map(excelSafe).join(delimiter)),
    ].join('\r\n');

    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `COMBINA_LATAM_base_completa_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="mb-6 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center">
            <Database className="w-6 h-6 mr-2 text-cyan-600" />
            Base de Datos Maestra
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Panel exclusivo de administración. Los médicos que diligencian el formulario no tienen acceso a esta información.
          </p>
        </div>
        <button
          onClick={downloadExcelCsv}
          disabled={patients.length === 0}
          className="flex items-center justify-center px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 disabled:opacity-50"
        >
          <Download className="w-4 h-4 mr-2" />
          Descargar base para Excel
        </button>
      </div>

      <div className="mb-4 relative max-w-md">
        <Search className="absolute left-3 top-2.5 h-5 w-5 text-slate-400" />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar por código, país, institución o médico"
          className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm focus:border-cyan-500 focus:ring-cyan-500"
        />
      </div>

      {error && (
        <div className="mb-4 bg-red-50 text-red-700 p-4 rounded-lg flex items-center border border-red-200">
          <AlertCircle className="w-5 h-5 mr-2" />
          {error}
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Código</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">País / Ciudad</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Institución / Médico</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Diagnóstico</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Fecha</th>
                <th className="px-6 py-3 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">Acciones</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-200">
              {loading ? (
                <tr><td colSpan={6} className="px-6 py-10 text-center text-slate-500">Cargando base de datos...</td></tr>
              ) : filteredPatients.length === 0 ? (
                <tr><td colSpan={6} className="px-6 py-10 text-center text-slate-500">No se encontraron registros.</td></tr>
              ) : (
                filteredPatients.map((patient) => {
                  const clinical = patient.clinicalData || {};
                  return (
                    <tr key={patient.id} className="hover:bg-slate-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">{patient.code}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">{patient.country || '—'}, {patient.city || '—'}</td>
                      <td className="px-6 py-4 text-sm text-slate-500">
                        <div className="font-medium text-slate-700">{String(clinical.institucion || '—')}</div>
                        <div className="text-xs">{String(clinical.medicoResponsable || '—')}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-cyan-100 text-cyan-800">
                          {patient.ibdType || 'Sin clasificar'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">{new Date(patient.createdAt).toLocaleDateString('es-CO')}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <button
                          onClick={() => handleDelete(patient.id)}
                          className="text-red-500 hover:text-red-700 bg-red-50 hover:bg-red-100 p-2 rounded-md transition-colors"
                          title="Eliminar registro"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
