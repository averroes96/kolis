import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { ArrowLeft, Save } from 'lucide-react';
import api from '../api';
import { useAuthStore } from '../store/authStore';

export default function CreateShipment() {
  const navigate = useNavigate();
  const [wilayas, setWilayas] = useState<any[]>([]);
  const [communes, setCommunes] = useState<any[]>([]);
  
  const [formData, setFormData] = useState({
    recipient_name: '',
    phone: '',
    address_text: '',
    wilaya: '',
    commune: '',
    cod_amount: '',
    weight_kg: '1.0',
    delivery_type: 'home'
  });

  useEffect(() => {
    api.get('/wilayas/').then(res => setWilayas(res.data.results || res.data));
  }, []);

  useEffect(() => {
    if (formData.wilaya) {
      api.get(`/communes/?wilaya=${formData.wilaya}`).then(res => setCommunes(res.data.results || res.data));
    } else {
      setCommunes([]);
    }
  }, [formData.wilaya]);

  const sellerLinkId = useAuthStore((state) => state.sellerLinkId);

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const payload = { ...data, seller_link: sellerLinkId };
      const res = await api.post('/shipments/', payload);
      return res.data;
    },
    onSuccess: () => {
      navigate('/');
    },
    onError: (err: any) => {
      alert(err.response?.data?.error || err.response?.data?.detail || "Failed to create shipment");
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate(formData);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-3xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Link to="/" className="p-2 text-slate-400 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">New Shipment</h1>
          </div>
          <button 
            onClick={handleSubmit}
            disabled={createMutation.isPending}
            className="flex items-center px-6 py-2 bg-blue-600 text-white text-sm font-bold rounded-lg hover:bg-blue-700 shadow-sm shadow-blue-600/20 disabled:opacity-50 transition-all"
          >
            <Save className="w-4 h-4 mr-2" />
            {createMutation.isPending ? 'Saving...' : 'Dispatch'}
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-3xl mx-auto w-full px-4 py-8">
        <form className="bg-white rounded-2xl shadow-sm border border-slate-100 p-8 space-y-8" onSubmit={handleSubmit}>
          
          <div>
            <h2 className="text-lg font-bold text-slate-900 mb-4 pb-2 border-b border-slate-100">Recipient Details</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Full Name</label>
                <input 
                  type="text" required
                  value={formData.recipient_name}
                  onChange={e => setFormData({...formData, recipient_name: e.target.value})}
                  className="w-full p-2.5 rounded-lg border border-slate-200 bg-slate-50 outline-none focus:border-blue-500 font-medium"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Phone Number</label>
                <input 
                  type="tel" required
                  value={formData.phone}
                  onChange={e => setFormData({...formData, phone: e.target.value})}
                  className="w-full p-2.5 rounded-lg border border-slate-200 bg-slate-50 outline-none focus:border-blue-500 font-medium"
                />
              </div>
            </div>
          </div>

          <div>
            <h2 className="text-lg font-bold text-slate-900 mb-4 pb-2 border-b border-slate-100">Destination</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Wilaya</label>
                <select 
                  required
                  value={formData.wilaya}
                  onChange={e => setFormData({...formData, wilaya: e.target.value, commune: ''})}
                  className="w-full p-2.5 rounded-lg border border-slate-200 bg-slate-50 outline-none focus:border-blue-500 font-medium"
                >
                  <option value="">Select Wilaya</option>
                  {wilayas.map(w => (
                    <option key={w.id} value={w.id}>{w.code} - {w.name_fr}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Commune</label>
                <select 
                  required disabled={!formData.wilaya}
                  value={formData.commune}
                  onChange={e => setFormData({...formData, commune: e.target.value})}
                  className="w-full p-2.5 rounded-lg border border-slate-200 bg-slate-50 outline-none focus:border-blue-500 font-medium"
                >
                  <option value="">Select Commune</option>
                  {communes.map(c => (
                    <option key={c.id} value={c.id}>{c.name_fr}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Detailed Address</label>
              <input 
                type="text" required
                value={formData.address_text}
                onChange={e => setFormData({...formData, address_text: e.target.value})}
                className="w-full p-2.5 rounded-lg border border-slate-200 bg-slate-50 outline-none focus:border-blue-500 font-medium"
              />
            </div>
          </div>

          <div>
            <h2 className="text-lg font-bold text-slate-900 mb-4 pb-2 border-b border-slate-100">Package & Payment</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">COD Amount (DZD)</label>
                <input 
                  type="number" required min="0" step="0.01"
                  value={formData.cod_amount}
                  onChange={e => setFormData({...formData, cod_amount: e.target.value})}
                  className="w-full p-2.5 rounded-lg border border-slate-200 bg-slate-50 outline-none focus:border-blue-500 font-bold text-slate-900"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Weight (KG)</label>
                <input 
                  type="number" required min="0.1" step="0.1"
                  value={formData.weight_kg}
                  onChange={e => setFormData({...formData, weight_kg: e.target.value})}
                  className="w-full p-2.5 rounded-lg border border-slate-200 bg-slate-50 outline-none focus:border-blue-500 font-medium"
                />
              </div>
            </div>
          </div>

        </form>
      </main>
    </div>
  );
}
