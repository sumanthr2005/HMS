import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { patientApi, doctorApi, appointmentApi } from '../api/client';
import { Users, Stethoscope, Calendar, ArrowRight } from 'lucide-react';
import { CardSkeleton, TableRowSkeleton } from '../components/Skeleton';

export default function Dashboard() {
  const [stats, setStats] = useState({ patients: 0, doctors: 0, appointmentsToday: 0, recent: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setError(null);
      try {
        const today = new Date().toISOString().slice(0, 10);
        const [patientsRes, doctorsRes, appointmentsRes] = await Promise.all([
          patientApi.get('/patients?limit=1').catch(() => ({ data: { total: 0 } })),
          doctorApi.get('/doctors').catch(() => ({ data: [] })),
          appointmentApi.get(`/appointments?date=${today}`).catch(() => ({ data: [] })),
        ]);
        if (cancelled) return;
        const totalPatients = patientsRes.data?.total ?? (Array.isArray(patientsRes.data) ? patientsRes.data.length : 0);
        const totalDoctors = Array.isArray(doctorsRes.data) ? doctorsRes.data.length : 0;
        const appointmentsToday = Array.isArray(appointmentsRes.data) ? appointmentsRes.data.length : 0;
        const recent = Array.isArray(appointmentsRes.data) ? appointmentsRes.data.slice(0, 5) : [];
        setStats({ patients: totalPatients, doctors: totalDoctors, appointmentsToday, recent });
      } catch (e) {
        if (!cancelled) {
          setError('Failed to load dashboard');
          setStats({ patients: 0, doctors: 0, appointmentsToday: 0, recent: [] });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  const cards = [
    { label: 'Total Patients', value: stats.patients, icon: Users, color: 'primary', href: '/patients' },
    { label: 'Total Doctors', value: stats.doctors, icon: Stethoscope, color: 'emerald', href: '/doctors' },
    { label: "Today's Appointments", value: stats.appointmentsToday, icon: Calendar, color: 'violet', href: '/appointments' },
  ];

  if (loading) {
    return (
      <div className="space-y-8">
        <div>
          <div className="h-8 w-48 bg-slate-800 rounded animate-pulse mb-2" />
          <div className="h-4 w-72 bg-slate-800/60 rounded animate-pulse" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-800">
            <div className="h-6 w-40 bg-slate-800 rounded animate-pulse mb-1" />
            <div className="h-4 w-32 bg-slate-800/60 rounded animate-pulse" />
          </div>
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-800">
                <th className="text-left px-6 py-3 text-xs font-medium text-slate-400 uppercase">Patient</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-slate-400 uppercase">Doctor</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-slate-400 uppercase">Date & Time</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-slate-400 uppercase">Status</th>
              </tr>
            </thead>
            <tbody>
              {[1, 2, 3, 4].map((i) => (
                <TableRowSkeleton key={i} cols={4} />
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="text-slate-400 mt-1">Overview of your hospital operations</p>
      </div>

      {error && (
        <div className="px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {cards.map(({ label, value, icon: Icon, color, href }) => (
          <Link
            key={label}
            to={href}
            className="bg-slate-900 border border-slate-800 rounded-xl p-6 hover:border-slate-700 transition-colors block focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 focus:ring-offset-slate-950 rounded-xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm font-medium">{label}</p>
                <p className="text-2xl font-bold text-white mt-1">{value}</p>
              </div>
              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                  color === 'primary'
                    ? 'bg-primary-500/20 text-primary-400'
                    : color === 'emerald'
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : 'bg-violet-500/20 text-violet-400'
                }`}
              >
                <Icon className="w-6 h-6" />
              </div>
            </div>
            <span className="inline-flex items-center gap-1 text-primary-400 text-sm font-medium mt-4">
              View <ArrowRight className="w-4 h-4" />
            </span>
          </Link>
        ))}
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-white">Recent activity</h2>
            <p className="text-slate-400 text-sm mt-0.5">Latest appointments</p>
          </div>
          <Link
            to="/appointments"
            className="text-sm font-medium text-primary-400 hover:text-primary-300 focus:outline-none focus:ring-2 focus:ring-primary-500 rounded"
          >
            View all
          </Link>
        </div>
        <div className="overflow-x-auto">
          {stats.recent.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <Calendar className="w-12 h-12 text-slate-600 mx-auto mb-3" />
              <p className="text-slate-500 mb-4">No recent appointments</p>
              <Link
                to="/appointments"
                className="inline-flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-sm font-medium"
              >
                Schedule appointment <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-800">
                  <th className="text-left px-6 py-3 text-xs font-medium text-slate-400 uppercase tracking-wider">Patient</th>
                  <th className="text-left px-6 py-3 text-xs font-medium text-slate-400 uppercase tracking-wider">Doctor</th>
                  <th className="text-left px-6 py-3 text-xs font-medium text-slate-400 uppercase tracking-wider">Date & Time</th>
                  <th className="text-left px-6 py-3 text-xs font-medium text-slate-400 uppercase tracking-wider">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {stats.recent.map((apt) => (
                  <tr key={apt._id} className="hover:bg-slate-800/50">
                    <td className="px-6 py-4 text-sm text-white">
                      {apt.patientId?.name ?? (typeof apt.patientId === 'string' ? '—' : '—')}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-300">
                      {apt.doctorId?.name ?? (typeof apt.doctorId === 'string' ? '—' : '—')}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-300">
                      {apt.date ? new Date(apt.date).toLocaleDateString() : '—'} {apt.time ?? ''}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex px-2.5 py-1 text-xs font-medium rounded-full ${
                          apt.status === 'scheduled'
                            ? 'bg-primary-500/20 text-primary-400'
                            : apt.status === 'completed'
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : 'bg-slate-500/20 text-slate-400'
                        }`}
                      >
                        {apt.status ?? '—'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
