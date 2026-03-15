import { useEffect, useState, useCallback } from 'react';
import { patientApi } from '../api/client';
import { getErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Search, Plus, Pencil, Trash2, ChevronLeft, ChevronRight, Users } from 'lucide-react';
import { TableRowSkeleton } from '../components/Skeleton';

const emptyPatient = { name: '', age: '', gender: 'male', contact: '', medicalHistory: '' };

export default function Patients() {
  const [data, setData] = useState({ items: [], total: 0, page: 1, pages: 1 });
  const [searchInput, setSearchInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyPatient);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const { toast } = useToast();

  const fetchPatients = useCallback(async (page = 1, search = '') => {
    setLoading(true);
    try {
      const params = { page, limit: 10 };
      if (search) params.search = search;
      const res = await patientApi.get('/patients', { params });
      setData({
        items: res.data.items || res.data,
        total: res.data.total ?? res.data.length ?? 0,
        page: res.data.page ?? page,
        pages: Math.max(1, res.data.pages ?? Math.ceil((res.data.total ?? 0) / 10)),
      });
    } catch (e) {
      setData({ items: [], total: 0, page: 1, pages: 1 });
      toast.error(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchPatients(1, searchInput);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchPatients(1, searchInput.trim());
  };

  const openAdd = () => {
    setEditing(null);
    setForm(emptyPatient);
    setError('');
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditing(p);
    setForm({
      name: p.name || '',
      age: p.age ?? '',
      gender: p.gender || 'male',
      contact: p.contact || '',
      medicalHistory: p.medicalHistory || '',
    });
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = { ...form, age: Number(form.age) || 0 };
      if (editing) {
        await patientApi.put(`/patients/${editing._id}`, payload);
        toast.success('Patient updated');
      } else {
        await patientApi.post('/patients', payload);
        toast.success('Patient added');
      }
      setModalOpen(false);
      fetchPatients(data.page, searchInput.trim());
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this patient? This cannot be undone.')) return;
    try {
      await patientApi.delete(`/patients/${id}`);
      toast.success('Patient removed');
      fetchPatients(data.page, searchInput.trim());
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const goToPage = (page) => {
    if (page < 1 || page > data.pages) return;
    fetchPatients(page, searchInput.trim());
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Patients</h1>
          <p className="text-slate-400 mt-1">Manage patient records</p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary-500 hover:bg-primary-600 text-white font-medium rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 focus:ring-offset-slate-950"
        >
          <Plus className="w-5 h-5" />
          Add patient
        </button>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-800">
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" aria-hidden />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by name or contact..."
                className="w-full pl-10 pr-4 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                aria-label="Search patients"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2.5 bg-slate-700 hover:bg-slate-600 text-white font-medium rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500"
            >
              Search
            </button>
          </form>
        </div>
        {loading ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-800">
                  <th className="text-left px-6 py-3 text-xs font-medium text-slate-400 uppercase">Name</th>
                  <th className="text-left px-6 py-3 text-xs font-medium text-slate-400 uppercase">Age</th>
                  <th className="text-left px-6 py-3 text-xs font-medium text-slate-400 uppercase">Gender</th>
                  <th className="text-left px-6 py-3 text-xs font-medium text-slate-400 uppercase">Contact</th>
                  <th className="text-right px-6 py-3 text-xs font-medium text-slate-400 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody>
                {[1, 2, 3, 4, 5].map((i) => (
                  <TableRowSkeleton key={i} cols={5} />
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-800">
                    <th className="text-left px-6 py-3 text-xs font-medium text-slate-400 uppercase">Name</th>
                    <th className="text-left px-6 py-3 text-xs font-medium text-slate-400 uppercase">Age</th>
                    <th className="text-left px-6 py-3 text-xs font-medium text-slate-400 uppercase">Gender</th>
                    <th className="text-left px-6 py-3 text-xs font-medium text-slate-400 uppercase">Contact</th>
                    <th className="text-right px-6 py-3 text-xs font-medium text-slate-400 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {data.items.map((p) => (
                    <tr key={p._id} className="hover:bg-slate-800/50">
                      <td className="px-6 py-4 text-white font-medium">{p.name}</td>
                      <td className="px-6 py-4 text-slate-300">{p.age}</td>
                      <td className="px-6 py-4 text-slate-300 capitalize">{p.gender}</td>
                      <td className="px-6 py-4 text-slate-300">{p.contact || '—'}</td>
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="p-2 text-slate-400 hover:text-primary-400 rounded-lg hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-primary-500"
                          aria-label={`Edit ${p.name}`}
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(p._id)}
                          className="p-2 text-slate-400 hover:text-red-400 rounded-lg hover:bg-slate-800 ml-1 focus:outline-none focus:ring-2 focus:ring-red-500"
                          aria-label={`Delete ${p.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {data.items.length === 0 && (
              <div className="px-6 py-16 text-center">
                <Users className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                <p className="text-slate-500 mb-4">No patients found</p>
                <button
                  type="button"
                  onClick={openAdd}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg text-sm font-medium"
                >
                  <Plus className="w-4 h-4" /> Add first patient
                </button>
              </div>
            )}
            {data.pages > 1 && (
              <div className="px-6 py-4 border-t border-slate-800 flex items-center justify-between">
                <span className="text-sm text-slate-400">
                  Page {data.page} of {data.pages} ({data.total} total)
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={data.page <= 1}
                    onClick={() => goToPage(data.page - 1)}
                    className="p-2 rounded-lg bg-slate-800 text-slate-300 disabled:opacity-50 hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-primary-500"
                    aria-label="Previous page"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    disabled={data.page >= data.pages}
                    onClick={() => goToPage(data.page + 1)}
                    className="p-2 rounded-lg bg-slate-800 text-slate-300 disabled:opacity-50 hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-primary-500"
                    aria-label="Next page"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={() => setModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="patient-modal-title"
        >
          <div
            className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-lg shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-800">
              <h2 id="patient-modal-title" className="text-lg font-semibold text-white">
                {editing ? 'Edit patient' : 'Add patient'}
              </h2>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <p className="text-sm text-red-400" role="alert">
                  {error}
                </p>
              )}
              <div>
                <label htmlFor="patient-name" className="block text-sm font-medium text-slate-300 mb-1">Name</label>
                <input
                  id="patient-name"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="patient-age" className="block text-sm font-medium text-slate-300 mb-1">Age</label>
                  <input
                    id="patient-age"
                    type="number"
                    min="0"
                    max="150"
                    value={form.age}
                    onChange={(e) => setForm((f) => ({ ...f, age: e.target.value }))}
                    className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="patient-gender" className="block text-sm font-medium text-slate-300 mb-1">Gender</label>
                  <select
                    id="patient-gender"
                    value={form.gender}
                    onChange={(e) => setForm((f) => ({ ...f, gender: e.target.value }))}
                    className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="patient-contact" className="block text-sm font-medium text-slate-300 mb-1">Contact</label>
                <input
                  id="patient-contact"
                  value={form.contact}
                  onChange={(e) => setForm((f) => ({ ...f, contact: e.target.value }))}
                  className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <div>
                <label htmlFor="patient-history" className="block text-sm font-medium text-slate-300 mb-1">Medical history</label>
                <textarea
                  id="patient-history"
                  value={form.medicalHistory}
                  onChange={(e) => setForm((f) => ({ ...f, medicalHistory: e.target.value }))}
                  rows={3}
                  className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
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
                  {saving ? 'Saving...' : editing ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
