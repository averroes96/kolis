import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Plus, Package, TrendingUp, Wallet, LogOut, Printer } from 'lucide-react';
import api from '../api';
import { useAuthStore } from '../store/authStore';

export default function Dashboard() {
  const logout = useAuthStore((state) => state.logout);

  const { data: shipments, isLoading: isLoadingShipments } = useQuery({
    queryKey: ['seller-shipments'],
    queryFn: async () => {
      const res = await api.get('/shipments/');
      return res.data.results || res.data;
    }
  });

  const { data: payouts } = useQuery({
    queryKey: ['seller-payouts'],
    queryFn: async () => {
      // Assuming payouts are also scoped to the seller
      const res = await api.get('/payout-statements/');
      return res.data.results || res.data;
    }
  });

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <Package className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">Seller Portal</h1>
          </div>
          <div className="flex items-center space-x-4">
            <Link 
              to="/wallet"
              className="flex items-center px-4 py-2 text-slate-600 hover:text-slate-900 font-bold transition-all"
            >
              <Wallet className="w-5 h-5 mr-2 text-slate-400" />
              Wallet
            </Link>
            <Link 
              to="/create"
              className="flex items-center px-4 py-2 bg-blue-600 text-white text-sm font-bold rounded-lg hover:bg-blue-700 shadow-sm shadow-blue-600/20 transition-all"
            >
              <Plus className="w-4 h-4 mr-2" />
              New Shipment
            </Link>
            <button 
              onClick={logout}
              className="p-2 text-slate-400 hover:text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
            <div className="flex items-center space-x-3 mb-2">
              <div className="p-2 bg-blue-50 text-blue-600 rounded-lg"><Package className="w-5 h-5" /></div>
              <h3 className="font-bold text-slate-600">Total Shipments</h3>
            </div>
            <p className="text-3xl font-black text-slate-900">{shipments?.length || 0}</p>
          </div>
          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
            <div className="flex items-center space-x-3 mb-2">
              <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg"><TrendingUp className="w-5 h-5" /></div>
              <h3 className="font-bold text-slate-600">Delivered</h3>
            </div>
            <p className="text-3xl font-black text-slate-900">
              {shipments?.filter((s: any) => s.status === 'delivered').length || 0}
            </p>
          </div>
          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
            <div className="flex items-center space-x-3 mb-2">
              <div className="p-2 bg-purple-50 text-purple-600 rounded-lg"><Wallet className="w-5 h-5" /></div>
              <h3 className="font-bold text-slate-600">Statements</h3>
            </div>
            <p className="text-3xl font-black text-slate-900">{payouts?.length || 0}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="p-6 border-b border-slate-100 bg-slate-50/50">
            <h2 className="text-lg font-bold text-slate-900">Recent Shipments</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500 font-bold">
                  <th className="p-4 pl-6">Tracking</th>
                  <th className="p-4">Recipient</th>
                  <th className="p-4">Commune</th>
                  <th className="p-4">COD</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoadingShipments ? (
                   <tr><td colSpan={6} className="p-6 text-center text-slate-400 font-medium">Loading...</td></tr>
                ) : shipments?.length === 0 ? (
                   <tr><td colSpan={6} className="p-6 text-center text-slate-400 font-medium">No shipments yet. Create one!</td></tr>
                ) : shipments?.slice(0, 10).map((s: any) => (
                  <tr key={s.id} className="border-b border-slate-100 hover:bg-slate-50/80 transition-colors">
                    <td className="p-4 pl-6 font-mono text-sm font-bold text-blue-600">{s.tracking_code}</td>
                    <td className="p-4 font-bold text-slate-900">{s.recipient_name}</td>
                    <td className="p-4 text-slate-600 font-medium">{s.commune_name}</td>
                    <td className="p-4 font-bold text-slate-900">{s.cod_amount} DZD</td>
                    <td className="p-4">
                      <span className={`px-2.5 py-1 rounded-md text-xs font-bold capitalize
                        ${s.status === 'draft' ? 'bg-slate-100 text-slate-600' : 
                          s.status === 'dispatched' ? 'bg-blue-100 text-blue-700' : 
                          s.status === 'delivered' ? 'bg-emerald-100 text-emerald-700' : 'bg-orange-100 text-orange-700'}`}>
                        {s.status}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <Link to={`/print/${s.id}`} target="_blank" className="p-2 text-slate-400 hover:text-blue-600 bg-white hover:bg-blue-50 border border-slate-200 rounded-lg inline-flex items-center transition-colors shadow-sm">
                        <Printer className="w-4 h-4" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </main>
    </div>
  );
}
