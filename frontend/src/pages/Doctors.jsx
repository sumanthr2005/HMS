import { useEffect, useState } from 'react';
import { doctorApi } from '../api/client';
import { getErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Stethoscope, Filter } from 'lucide-react';
import { Skeleton } from '../components/Skeleton';

export default function Doctors() {
  const [doctors, setDoctors] = useState([]);
  const [specializationFilter, setSpecializationFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const params = specializationFilter ? { specialization: specializationFilter } : {};
        const res = await doctorApi.get('/doctors', { params });
        if (!cancelled) setDoctors(Array.isArray(res.data) ? res.data : []);
      } catch (e) {
        if (!cancelled) {
          setDoctors([]);
          toast.error(getErrorMessage(e));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [specializationFilter]);

  const specializations = [...new Set(doctors.map((d) => d.specialization).filter(Boolean))].sort();

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <div className="h-8 w-40 bg-slate-800 rounded animate-pulse mb-2" />
          <div className="h-4 w-64 bg-slate-800/60 rounded animate-pulse" />
        </div>
        <div className="flex gap-4 items-center">
          <Skeleton className="h-10 w-32" />
          <Skeleton className="h-10 w-48" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="bg-slate-900 border border-slate-800 rounded-xl p-6">
              <div className="flex items-start gap-4">
                <Skeleton className="h-14 w-14 rounded-xl shrink-0" />
                <div className="flex-1 min-w-0">
                  <Skeleton className="h-5 w-3/4 mb-2" />
                  <Skeleton className="h-4 w-1/2 mb-2" />
                  <Skeleton className="h-4 w-full" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Doctors</h1>
          <p className="text-slate-400 mt-1">Browse doctor profiles and specializations</p>
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-5 h-5 text-slate-400" aria-hidden />
          <label htmlFor="doctor-filter" className="sr-only">Filter by specialization</label>
          <select
            id="doctor-filter"
            value={specializationFilter}
            onChange={(e) => setSpecializationFilter(e.target.value)}
            className="px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          >
            <option value="">All specializations</option>
            {specializations.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {doctors.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-xl py-20 text-center">
          <Stethoscope className="w-16 h-16 text-slate-600 mx-auto mb-4" />
          <h2 className="text-lg font-medium text-slate-300 mb-2">No doctors found</h2>
          <p className="text-slate-500 max-w-sm mx-auto">
            {specializationFilter
              ? 'Try a different specialization filter or add doctors to get started.'
              : 'Run the app with seed data to see sample doctors, or add doctors via the API.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {doctors.map((doc) => (
            <div
              key={doc._id}
              className="bg-slate-900 border border-slate-800 rounded-xl p-6 hover:border-slate-700 transition-colors focus-within:ring-2 focus-within:ring-primary-500 focus-within:ring-offset-2 focus-within:ring-offset-slate-950"
            >
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-xl bg-primary-500/20 flex items-center justify-center shrink-0">
                  <Stethoscope className="w-7 h-7 text-primary-400" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-lg font-semibold text-white truncate">{doc.name}</h3>
                  <p className="text-primary-400 font-medium text-sm mt-0.5">{doc.specialization}</p>
                  <p className="text-slate-400 text-sm mt-2">
                    {doc.experience != null ? `${doc.experience} years experience` : '—'}
                  </p>
                  {doc.availability && (
                    <p className="text-slate-500 text-xs mt-1 truncate" title={doc.availability}>
                      {doc.availability}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
