import { cn } from "../lib/utils";
import React, { useCallback, useEffect, useState } from 'react';
import { 
  Users, Activity, Globe, MapPin, Building, Calendar, ArrowUpRight, CheckCircle, Shield
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, LineChart, Line
} from 'recharts';
import { MapContainer, TileLayer, CircleMarker, Tooltip } from 'react-leaflet';

export function DashboardPage() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError('');
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch('/api?action=dashboard-stats', {
        cache: 'no-store',
        signal: controller.signal,
      });
      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error('La función del dashboard no respondió correctamente en Vercel.');
      }
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'No fue posible consultar el dashboard.');
      setStats(payload);
    } catch (loadError: any) {
      setStats(null);
      setError(
        loadError?.name === 'AbortError'
          ? 'La consulta tardó demasiado. Revise la conexión de la base de datos.'
          : loadError?.message || 'No fue posible cargar el dashboard.',
      );
    } finally {
      window.clearTimeout(timeout);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  if (loading) {
    return <div className="p-8 text-center text-slate-500">Cargando dashboard...</div>;
  }

  if (error || !stats) {
    return (
      <div className="p-6 sm:p-8">
        <div className="max-w-2xl mx-auto bg-amber-50 border border-amber-200 rounded-xl p-6 text-center">
          <h2 className="text-lg font-semibold text-amber-900">Dashboard temporalmente no disponible</h2>
          <p className="mt-2 text-sm text-amber-800">{error || 'No se recibieron estadísticas.'}</p>
          <p className="mt-2 text-xs text-amber-700">
            Cuando la base esté conectada y todavía no haya pacientes, este panel mostrará todos los indicadores en cero.
          </p>
          <button
            type="button"
            onClick={loadStats}
            className="mt-4 px-4 py-2 rounded-lg bg-amber-900 text-white text-sm font-medium hover:bg-amber-800"
          >
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  // Chart data based on actual stats
  const ibdData = stats.totalPatients > 0 ? [
    { name: 'Enfermedad de Crohn', value: stats.crohns, color: '#0891b2' }, // cyan-600
    { name: 'Colitis Ulcerativa', value: stats.uc, color: '#4f46e5' }, // indigo-600
    { name: 'EII No Clasificable', value: stats.unclassified, color: '#94a3b8' } // slate-400
  ].filter(d => d.value > 0) : [];

  const genderColors = ['#ec4899', '#3b82f6', '#8b5cf6'];
  const genderData = stats.genderData && stats.genderData.length > 0 ? stats.genderData.map((d: any, i: number) => ({
    ...d,
    color: genderColors[i % genderColors.length]
  })) : [];

  const ageData = stats.ageData && stats.ageData.length > 0 ? stats.ageData : [
    { age: '< 18', count: 0 },
    { age: '18-29', count: 0 },
    { age: '30-45', count: 0 },
    { age: '46-60', count: 0 },
    { age: '> 60', count: 0 },
  ];

  const therapyData = stats.therapyData && stats.therapyData.length > 0 ? stats.therapyData : [];
  const countryData = stats.countryData && stats.countryData.length > 0 ? stats.countryData : [];

  const monthlyData = [
    { month: 'Este Mes', records: stats.totalPatients },
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 sm:px-6 lg:px-8 -mx-4 sm:-mx-6 lg:-mx-8 -mt-4 sm:-mt-6 lg:-mt-8 mb-6 shrink-0">
        <div className="flex items-center space-x-2 text-sm text-slate-500">
          <span>Dashboard Global</span>
          <span>/</span>
          <span className="text-slate-900 font-medium">Resumen Latinoamericano</span>
        </div>
        <div className="flex items-center space-x-4">
          <button className="px-4 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors hidden sm:block text-slate-700">Filtros Globales</button>
          <button onClick={() => window.location.reload()} className="px-4 py-2 text-xs font-semibold bg-cyan-600 text-white rounded-lg shadow-sm hover:bg-cyan-700">Actualizar</button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-2 lg:grid-cols-5 mb-6">
        <KpiCard title="Total Pacientes" value={stats.totalPatients} trend={stats.monthlyGrowth} />
        <KpiCard title="Crohn" value={stats.crohns} subtitle="Prevalencia" colorClass="text-cyan-600" />
        <KpiCard title="Colitis Ulcerativa" value={stats.uc} subtitle="Prevalencia" colorClass="text-indigo-600" />
        <KpiCard title="Países Activos" value={stats.countries} subtitle="Región LatAm" colorClass="text-emerald-600" />
        <KpiCard title="Con Cirugía Previa" value={stats.surgeries} subtitle="Pacientes con antecedentes" colorClass="text-rose-600" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* IBD Type Chart */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col">
          <h3 className="text-base font-semibold text-slate-900 mb-4">Distribución por Tipo de EII</h3>
          {ibdData.length > 0 ? (
            <>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={ibdData} cx="50%" cy="50%" innerRadius={50} outerRadius={70} paddingAngle={5} dataKey="value">
                      {ibdData.map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <RechartsTooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-col gap-2 mt-4">
                 {ibdData.map((d: any) => (
                    <div key={d.name} className="flex items-center text-sm">
                       <div className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: d.color }}></div>
                       <span className="text-slate-600 flex-1">{d.name}</span>
                       <span className="font-medium text-slate-900">{d.value}</span>
                    </div>
                 ))}
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-slate-400 text-sm">Sin datos suficientes</div>
          )}
        </div>

        {/* Gender Distribution */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col">
          <h3 className="text-base font-semibold text-slate-900 mb-4">Distribución por Sexo</h3>
          {genderData.length > 0 ? (
            <>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={genderData} cx="50%" cy="50%" innerRadius={50} outerRadius={70} paddingAngle={5} dataKey="value">
                      {genderData.map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <RechartsTooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-col gap-2 mt-4">
                 {genderData.map((d: any) => (
                    <div key={d.name} className="flex items-center text-sm">
                       <div className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: d.color }}></div>
                       <span className="text-slate-600 flex-1">{d.name}</span>
                       <span className="font-medium text-slate-900">{d.value}</span>
                    </div>
                 ))}
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-slate-400 text-sm">Sin datos suficientes</div>
          )}
        </div>

        {/* Age Distribution */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="text-base font-semibold text-slate-900 mb-4">Grupos de Edad</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ageData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="age" tick={{fill: '#64748b', fontSize: 12}} tickLine={false} axisLine={false} />
                <YAxis tick={{fill: '#64748b', fontSize: 12}} tickLine={false} axisLine={false} />
                <RechartsTooltip cursor={{fill: '#f1f5f9'}} contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
                <Bar dataKey="count" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Therapies Distribution */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col">
          <h3 className="text-base font-semibold text-slate-900 mb-4">Top 5 Esquemas Terapéuticos</h3>
          {therapyData.length > 0 ? (
            <div className="h-64 mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={therapyData} layout="vertical" margin={{ top: 0, right: 30, left: 20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                  <XAxis type="number" tick={{fill: '#64748b', fontSize: 12}} tickLine={false} axisLine={false} />
                  <YAxis dataKey="name" type="category" width={140} tick={{fill: '#64748b', fontSize: 11}} tickLine={false} axisLine={false} />
                  <RechartsTooltip cursor={{fill: '#f1f5f9'}} contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
                  <Bar dataKey="value" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center text-slate-400 text-sm">Sin esquemas registrados</div>
          )}
        </div>

        {/* Map Placeholder & Country List */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col">
          <h3 className="text-base font-semibold text-slate-900 mb-4">Distribución Regional</h3>
          
          <div className="flex flex-col sm:flex-row gap-6 h-full">
            <div className="w-full sm:w-1/2 flex flex-col gap-3 overflow-y-auto pr-2 max-h-64">
              {countryData.length > 0 ? (
                countryData.map((c: any) => (
                  <div key={c.name} className="flex justify-between items-center p-3 bg-slate-50 rounded-lg border border-slate-100">
                    <span className="font-medium text-slate-700">{c.name}</span>
                    <span className="bg-cyan-100 text-cyan-800 text-xs font-bold px-2 py-1 rounded-full">{c.value}</span>
                  </div>
                ))
              ) : (
                <div className="text-slate-400 text-sm text-center py-4">Sin países registrados</div>
              )}
            </div>

            <div className="w-full sm:w-1/2 rounded-lg overflow-hidden bg-slate-100 min-h-[200px] h-full relative z-0 border border-slate-200">
              <MapContainer center={[ -15, -60 ]} zoom={2} style={{ height: '100%', width: '100%' }} zoomControl={false} dragging={false} scrollWheelZoom={false}>
                <TileLayer
                  url="https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png"
                />
                {stats.totalPatients > 0 && (
                  <CircleMarker center={[4.7110, -74.0721]} radius={12} fillColor="#0891b2" color="#fff" weight={2} fillOpacity={0.8}>
                    <Tooltip>Colombia: {stats.countries > 0 ? stats.totalPatients : 0} pacientes</Tooltip>
                  </CircleMarker>
                )}
              </MapContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Privacy Banner Footer */}
      <footer className="bg-slate-50 border border-slate-200 p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between shrink-0 gap-4">
        <div className="flex items-start sm:items-center space-x-3">
          <Shield className="text-emerald-600 w-6 h-6 flex-shrink-0" />
          <div>
            <p className="text-xs font-bold text-slate-900">Protección de Identidad y Confidencialidad</p>
            <p className="text-[10px] text-slate-500 mt-1 sm:mt-0">Este sistema anonimiza automáticamente cada registro mediante tokens únicos. Cumplimiento estricto de leyes de protección de datos personales.</p>
          </div>
        </div>
        <div className="text-[10px] text-slate-400 font-mono whitespace-nowrap">
          LATAM-IBD-V1.02.24-STABLE
        </div>
      </footer>
    </div>
  );
}

function KpiCard({ title, value, trend, subtitle, colorClass = "text-slate-900" }: any) {
  return (
    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
      <div>
        <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">{title}</p>
        <h3 className={cn("text-3xl font-bold mt-2", colorClass)}>{value}</h3>
      </div>
      {trend ? (
        <div className="flex items-center mt-3 text-[10px] text-emerald-600 font-medium uppercase">
          <span>▲ {trend} vs mes anterior</span>
        </div>
      ) : subtitle ? (
        <p className="text-[10px] text-slate-400 mt-3 uppercase font-medium">{subtitle}</p>
      ) : null}
    </div>
  );
}
