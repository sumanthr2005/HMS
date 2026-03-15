import { useEffect, useState, useCallback } from 'react';
import { Calendar, dateFnsLocalizer } from 'react-big-calendar';
import { format, parse, startOfWeek, getDay } from 'date-fns';
import { enUS } from 'date-fns/locale';
import { appointmentApi, patientApi, doctorApi } from '../api/client';
import { getErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Plus, X, CalendarDays } from 'lucide-react';
import 'react-big-calendar/lib/css/react-big-calendar.css';

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek: () => startOfWeek(new Date(), { weekStartsOn: 1 }),
  getDay,
  locales: { 'en-US': enUS },
});

function toEvent(a) {
  const dateStr = a.date && (typeof a.date === 'string' ? a.date : a.date.toISOString?.()?.slice(0, 10));
  const timeStr = a.time || '09:00';
  let start;
  let end;
  try {
    start = dateStr && timeStr ? new Date(`${dateStr}T${timeStr}`) : new Date();
    if (isNaN(start.getTime())) start = new Date();
    end = new Date(start.getTime() + 30 * 60 * 1000);
  } catch (_) {
    start = new Date();
    end = new Date(start.getTime() + 30 * 60 * 1000);
  }
  const patientName = a.patientId?.name ?? (typeof a.patientId === 'string' ? 'Patient' : 'Patient');
  const doctorName = a.doctorId?.name ?? (typeof a.doctorId === 'string' ? 'Doctor' : 'Doctor');
  return {
    id: a._id,
    title: `${patientName} — ${doctorName}`,
    start,
    end,
    resource: a,
  };
}

export default function Appointments() {
  const [events, setEvents] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ patientId: '', doctorId: '', date: '', time: '09:00' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const { toast } = useToast();

  const loadAppointments = useCallback(async () => {
    try {
      const res = await appointmentApi.get('/appointments');
      const list = Array.isArray(res.data) ? res.data : [];
      setEvents(list.map(toEvent));
    } catch (_) {
      setEvents([]);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [aptRes, docRes, patRes] = await Promise.all([
          appointmentApi.get('/appointments'),
          doctorApi.get('/doctors'),
          patientApi.get('/patients?limit=500'),
        ]);
        if (cancelled) return;
        const list = Array.isArray(aptRes.data) ? aptRes.data : [];
        setEvents(list.map(toEvent));
        setDoctors(Array.isArray(docRes.data) ? docRes.data : []);
        const patData = patRes.data?.items ?? patRes.data;
        setPatients(Array.isArray(patData) ? patData : []);
      } catch (_) {
        if (!cancelled) toast.error(getErrorMessage(_));
      }
      if (!cancelled) setLoading(false);
    }
    load();
    return () => { cancelled = true; };
  }, [toast]);

  const openModal = () => {
    const today = new Date().toISOString().slice(0, 10);
    setForm({ patientId: '', doctorId: '', date: today, time: '09:00' });
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await appointmentApi.post('/appointments', form);
      toast.success('Appointment scheduled');
      setModalOpen(false);
      await loadAppointments();
    } catch (err) {
      setError(getErrorMessage(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Cancel this appointment?')) return;
    try {
      await appointmentApi.delete(`/appointments/${id}`);
      toast.success('Appointment cancelled');
      setEvents((prev) => prev.filter((e) => e.id !== id));
    } catch (_) {
      toast.error(getErrorMessage(_));
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-slate-800 rounded animate-pulse mb-2" />
        <div className="h-4 w-72 bg-slate-800/60 rounded animate-pulse mb-6" />
        <div className="bg-slate-900 border border-slate-800 rounded-xl h-[600px] flex items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-slate-400">Loading calendar...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Appointments</h1>
          <p className="text-slate-400 mt-1">Schedule and manage appointments</p>
        </div>
        <button
          type="button"
          onClick={openModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary-500 hover:bg-primary-600 text-white font-medium rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 focus:ring-offset-slate-950"
        >
          <Plus className="w-5 h-5" />
          New appointment
        </button>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 overflow-hidden">
        {events.length === 0 && !loading ? (
          <div className="h-[500px] flex flex-col items-center justify-center text-center px-4">
            <CalendarDays className="w-16 h-16 text-slate-600 mb-4" />
            <h2 className="text-lg font-medium text-slate-300 mb-2">No appointments yet</h2>
            <p className="text-slate-500 mb-6 max-w-sm">Schedule your first appointment to see it on the calendar.</p>
            <button
              type="button"
              onClick={openModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary-500 hover:bg-primary-600 text-white font-medium rounded-lg"
            >
              <Plus className="w-5 h-5" /> New appointment
            </button>
          </div>
        ) : (
          <div className="h-[600px] [&_.rbc-calendar]:bg-slate-900 [&_.rbc-header]:text-slate-300 [&_.rbc-month-view]:border-slate-800 [&_.rbc-day-bg]:border-slate-800 [&_.rbc-off-range-bg]:bg-slate-800/50 [&_.rbc-today]:bg-primary-500/10 [&_.rbc-event]:bg-primary-500 [&_.rbc-toolbar]:text-slate-300 [&_.rbc-toolbar_button]:text-slate-300 [&_.rbc-toolbar_button:hover]:bg-slate-800 [&_.rbc-date-cell]:text-slate-300">
            <Calendar
              localizer={localizer}
              events={events}
              startAccessor="start"
              endAccessor="end"
              style={{ height: '100%' }}
              onSelectEvent={(ev) => {
                if (confirm('Cancel this appointment?')) handleDelete(ev.id);
              }}
            />
          </div>
        )}
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={() => setModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="appointment-modal-title"
        >
          <div
            className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-md shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-800 flex justify-between items-center">
              <h2 id="appointment-modal-title" className="text-lg font-semibold text-white">
                New appointment
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 text-slate-400 hover:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <p className="text-sm text-red-400" role="alert">
                  {error}
                </p>
              )}
              <div>
                <label htmlFor="apt-patient" className="block text-sm font-medium text-slate-300 mb-1">Patient</label>
                <select
                  id="apt-patient"
                  value={form.patientId}
                  onChange={(e) => setForm((f) => ({ ...f, patientId: e.target.value }))}
                  className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white focus:ring-2 focus:ring-primary-500"
                  required
                >
                  <option value="">Select patient</option>
                  {patients.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="apt-doctor" className="block text-sm font-medium text-slate-300 mb-1">Doctor</label>
                <select
                  id="apt-doctor"
                  value={form.doctorId}
                  onChange={(e) => setForm((f) => ({ ...f, doctorId: e.target.value }))}
                  className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white focus:ring-2 focus:ring-primary-500"
                  required
                >
                  <option value="">Select doctor</option>
                  {doctors.map((d) => (
                    <option key={d._id} value={d._id}>
                      {d.name} — {d.specialization}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="apt-date" className="block text-sm font-medium text-slate-300 mb-1">Date</label>
                  <input
                    id="apt-date"
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                    className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white focus:ring-2 focus:ring-primary-500"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="apt-time" className="block text-sm font-medium text-slate-300 mb-1">Time</label>
                  <input
                    id="apt-time"
                    type="time"
                    value={form.time}
                    onChange={(e) => setForm((f) => ({ ...f, time: e.target.value }))}
                    className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white focus:ring-2 focus:ring-primary-500"
                    required
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 text-slate-300 hover:text-white font-medium rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2.5 bg-primary-500 hover:bg-primary-600 text-white font-medium rounded-lg disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 focus:ring-offset-slate-900"
                >
                  {saving ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
