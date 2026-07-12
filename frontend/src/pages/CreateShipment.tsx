import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { PackagePlus, Save, ArrowLeft } from 'lucide-react';

export default function CreateShipment() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const [hubs, setHubs] = useState<any[]>([]);
  const [sellers, setSellers] = useState<any[]>([]);
  const [wilayas, setWilayas] = useState<any[]>([]);
  const [communes, setCommunes] = useState<any[]>([]);

  // Form state
  const [formData, setFormData] = useState({
    hub: '',
    seller_link: '',
    recipient_name: '',
    phone: '',
    wilaya: '',
    commune: '',
    address_text: '',
    cod_amount: 0,
    delivery_type: 'home',
    weight_kg: 1.0,
    billed_weight: 1.0
  });

  useEffect(() => {
    const fetchReferences = async () => {
      try {
        const [hubsRes, sellersRes, wilayasRes] = await Promise.all([
          api.get('/hubs/'),
          api.get('/sellers/'),
          api.get('/wilayas/')
        ]);
        setHubs(hubsRes.data.results || hubsRes.data);
        setSellers(sellersRes.data.results || sellersRes.data);
        setWilayas(wilayasRes.data.results || wilayasRes.data);
      } catch (err) {
        console.error("Failed to load references", err);
      }
    };
    fetchReferences();
  }, []);

  useEffect(() => {
    if (formData.wilaya) {
      api.get(`/communes/?wilaya=${formData.wilaya}`)
        .then(res => setCommunes(res.data.results || res.data))
        .catch(err => console.error("Failed to load communes", err));
    } else {
      setCommunes([]);
    }
  }, [formData.wilaya]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await api.post('/shipments/', formData);
      navigate('/shipments');
    } catch (err: any) {
      setError(err.response?.data ? JSON.stringify(err.response.data) : 'Failed to create shipment');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      <div className="p-6 border-b border-slate-100 bg-white sticky top-0 z-10">
        <div className="flex items-center space-x-4 mb-2">
          <button onClick={() => navigate(-1)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
            <ArrowLeft className="w-5 h-5 text-slate-600" />
          </button>
          <div className="flex items-center space-x-3 text-blue-600">
            <div className="p-2 bg-blue-50 rounded-lg">
              <PackagePlus className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Create Shipment</h1>
          </div>
        </div>
        <p className="text-slate-500 ml-14 font-medium">Enter package and recipient details manually.</p>
      </div>

      <div className="p-6 max-w-4xl mx-auto w-full">
        <form onSubmit={handleSubmit} className="space-y-8">
          {error && <div className="p-4 bg-red-50 text-red-600 rounded-xl border border-red-100 font-medium">{error}</div>}
          
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-6">
            <h2 className="text-lg font-bold text-slate-800 border-b border-slate-100 pb-3">Routing & Origin</h2>
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Origin Hub</label>
                <select name="hub" value={formData.hub} onChange={handleChange} required className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all">
                  <option value="">Select Hub</option>
                  {hubs.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Seller</label>
                <select name="seller_link" value={formData.seller_link} onChange={handleChange} required className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all">
                  <option value="">Select Seller</option>
                  {sellers.map(s => <option key={s.id} value={s.id}>{s.seller_name || s.id}</option>)}
                </select>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-6">
            <h2 className="text-lg font-bold text-slate-800 border-b border-slate-100 pb-3">Recipient Details</h2>
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Full Name</label>
                <input type="text" name="recipient_name" value={formData.recipient_name} onChange={handleChange} required className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Phone Number</label>
                <input type="text" name="phone" value={formData.phone} onChange={handleChange} required className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Wilaya</label>
                <select name="wilaya" value={formData.wilaya} onChange={handleChange} required className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all">
                  <option value="">Select Wilaya</option>
                  {wilayas.map(w => <option key={w.id} value={w.id}>{w.code} - {w.name_fr}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Commune</label>
                <select name="commune" value={formData.commune} onChange={handleChange} required disabled={!formData.wilaya} className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all disabled:opacity-50">
                  <option value="">Select Commune</option>
                  {communes.map(c => <option key={c.id} value={c.id}>{c.name_fr}</option>)}
                </select>
              </div>
              <div className="col-span-2 space-y-2">
                <label className="text-sm font-semibold text-slate-700">Delivery Address</label>
                <input type="text" name="address_text" value={formData.address_text} onChange={handleChange} required placeholder="Building, Street, etc." className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all" />
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-6">
            <h2 className="text-lg font-bold text-slate-800 border-b border-slate-100 pb-3">Package Details</h2>
            <div className="grid grid-cols-3 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Delivery Type</label>
                <select name="delivery_type" value={formData.delivery_type} onChange={handleChange} className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all">
                  <option value="home">Home Delivery</option>
                  <option value="stopdesk">Stopdesk</option>
                  <option value="exchange">Exchange</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Weight (KG)</label>
                <input type="number" step="0.1" name="weight_kg" value={formData.weight_kg} onChange={handleChange} required className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">COD Amount (DZD)</label>
                <input type="number" name="cod_amount" value={formData.cod_amount} onChange={handleChange} required className="w-full p-3 rounded-xl border border-slate-200 bg-emerald-50 text-emerald-900 font-bold focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all" />
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-4 pb-12">
            <button 
              type="submit" 
              disabled={loading}
              className="flex items-center px-8 py-4 bg-blue-600 text-white rounded-xl font-bold shadow-lg shadow-blue-600/30 hover:bg-blue-700 active:scale-95 transition-all disabled:opacity-70"
            >
              <Save className="w-5 h-5 mr-2" />
              {loading ? 'Creating...' : 'Create Shipment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
