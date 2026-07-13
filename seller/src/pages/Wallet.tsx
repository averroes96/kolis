import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Package, Wallet as WalletIcon, LogOut, FileText, ArrowLeft } from 'lucide-react';
import api from '../api';
import { useAuthStore } from '../store/authStore';

export default function Wallet() {
  const logout = useAuthStore((state) => state.logout);

  const { data: payouts, isLoading } = useQuery({
    queryKey: ['seller-payouts'],
    queryFn: async () => {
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
              to="/"
              className="flex items-center px-4 py-2 text-slate-600 hover:text-slate-900 font-bold transition-all"
            >
              <ArrowLeft className="w-5 h-5 mr-2 text-slate-400" />
              Back to Dashboard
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

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-3xl font-black text-slate-900">Wallet & Payouts</h2>
            <p className="text-slate-500 font-medium mt-1">Download and manage your financial statements.</p>
          </div>
          <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center shadow-inner">
            <WalletIcon className="w-8 h-8" />
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500 font-bold">
                <th className="p-5">Statement ID</th>
                <th className="p-5">Period</th>
                <th className="p-5 text-right">Gross COD</th>
                <th className="p-5 text-right text-orange-600">Fees</th>
                <th className="p-5 text-right text-emerald-600">Net Payout</th>
                <th className="p-5 text-center">Status</th>
                <th className="p-5 text-right">Invoice</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                  <tr><td colSpan={7} className="p-8 text-center text-slate-400 font-medium">Loading statements...</td></tr>
              ) : payouts?.length === 0 ? (
                  <tr><td colSpan={7} className="p-8 text-center text-slate-400 font-medium">No payouts generated yet.</td></tr>
              ) : payouts?.map((p: any) => (
                <tr key={p.id} className="border-b border-slate-100 hover:bg-slate-50/80 transition-colors">
                  <td className="p-5 font-mono text-sm font-bold text-slate-900">#{String(p.number).padStart(4, '0')}</td>
                  <td className="p-5 text-sm font-bold text-slate-600">
                    {new Date(p.period_start).toLocaleDateString()} <span className="text-slate-400 mx-1">-</span> {new Date(p.period_end).toLocaleDateString()}
                  </td>
                  <td className="p-5 text-right font-bold text-slate-700">{p.total_cod} DZD</td>
                  <td className="p-5 text-right font-bold text-orange-600">-{p.total_fees} DZD</td>
                  <td className="p-5 text-right font-black text-emerald-600 text-lg">{p.net_payout} DZD</td>
                  <td className="p-5 text-center">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide
                      ${p.status === 'paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}`}>
                      {p.status}
                    </span>
                  </td>
                  <td className="p-5 text-right">
                    <Link to={`/print-invoice/${p.id}`} target="_blank" className="p-2 text-blue-600 hover:bg-blue-50 border border-blue-200 rounded-lg inline-flex items-center transition-colors shadow-sm bg-white">
                      <FileText className="w-5 h-5 mr-2" /> View PDF
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
