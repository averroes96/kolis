import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api';
import { FileText, Plus, Search, Calendar, ChevronRight } from 'lucide-react';

export default function Payouts() {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [sellers, setSellers] = useState<any[]>([]);
  const [selectedSeller, setSelectedSeller] = useState('');

  const { data: payouts, isLoading } = useQuery({
    queryKey: ['payout-statements'],
    queryFn: async () => {
      const res = await api.get('/payout-statements/');
      return res.data.results || res.data;
    }
  });

  useEffect(() => {
    if (isModalOpen && sellers.length === 0) {
      api.get('/sellers/').then(res => setSellers(res.data.results || res.data));
    }
  }, [isModalOpen, sellers.length]);

  const generateMutation = useMutation({
    mutationFn: async (sellerLinkId: string) => {
      const res = await api.post('/payout-statements/generate/', { seller_link_id: sellerLinkId });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payout-statements'] });
      setIsModalOpen(false);
      setSelectedSeller('');
      alert("Statement generated successfully!");
    },
    onError: (err: any) => {
      alert(err.response?.data?.error || "Failed to generate statement");
    }
  });

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden flex flex-col h-[calc(100vh-8rem)]">
      <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Seller Payouts</h1>
          <p className="text-sm text-slate-500 font-medium mt-1">Manage net earnings and generate statements</p>
        </div>
        <div className="flex items-center space-x-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search statements..." 
              className="pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none w-64 font-medium"
            />
          </div>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700 shadow-sm shadow-blue-600/20 transition-all"
          >
            <Plus className="w-4 h-4 mr-2" />
            Generate Payout
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500 font-bold sticky top-0">
              <th className="p-4 pl-6">Statement #</th>
              <th className="p-4">Seller Link ID</th>
              <th className="p-4">Period</th>
              <th className="p-4 text-right">Total COD</th>
              <th className="p-4 text-right">Total Fees</th>
              <th className="p-4 text-right text-blue-600">Net Payout</th>
              <th className="p-4">Status</th>
              <th className="p-4"></th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
               <tr><td colSpan={8} className="p-6 text-center text-slate-400 font-medium">Loading statements...</td></tr>
            ) : payouts?.length === 0 ? (
               <tr><td colSpan={8} className="p-6 text-center text-slate-400 font-medium">No payouts generated yet</td></tr>
            ) : payouts?.map((stmt: any) => (
              <tr key={stmt.id} className="border-b border-slate-100 hover:bg-slate-50/80 transition-colors">
                <td className="p-4 pl-6 font-mono text-sm font-bold text-slate-700">#{stmt.number}</td>
                <td className="p-4 font-medium text-slate-600">{stmt.seller_link}</td>
                <td className="p-4">
                  <div className="flex items-center text-slate-600 text-sm font-medium">
                    <Calendar className="w-4 h-4 mr-2 text-slate-400" />
                    {stmt.period_start} <ChevronRight className="w-3 h-3 mx-1 text-slate-300" /> {stmt.period_end}
                  </div>
                </td>
                <td className="p-4 text-right font-bold text-slate-900">{stmt.total_cod} DZD</td>
                <td className="p-4 text-right font-bold text-orange-600">-{stmt.total_fees} DZD</td>
                <td className="p-4 text-right font-black text-emerald-600 text-lg bg-emerald-50/30">{stmt.net_payout} DZD</td>
                <td className="p-4">
                  <span className="px-2.5 py-1 rounded-md text-xs font-bold capitalize bg-blue-100 text-blue-700">
                    {stmt.status}
                  </span>
                </td>
                <td className="p-4 text-right">
                  <button className="p-2 text-slate-400 hover:text-blue-600 transition-colors" title="View PDF">
                    <FileText className="w-5 h-5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-6 border-b border-slate-100">
              <h2 className="text-xl font-bold text-slate-900">Generate Payout Statement</h2>
              <p className="text-sm text-slate-500 mt-1">Aggregate all un-statemented transactions</p>
            </div>
            <div className="p-6">
              <label className="block text-sm font-bold text-slate-700 mb-2">Select Seller</label>
              <select 
                value={selectedSeller}
                onChange={(e) => setSelectedSeller(e.target.value)}
                className="w-full p-3 rounded-lg border border-slate-200 bg-slate-50 outline-none focus:border-blue-500 font-medium"
              >
                <option value="">-- Choose Seller --</option>
                {sellers.map((s: any) => (
                  <option key={s.id} value={s.id}>{s.seller?.name || `Seller ${s.id}`}</option>
                ))}
              </select>
            </div>
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end space-x-3">
              <button 
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 font-bold text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={() => generateMutation.mutate(selectedSeller)}
                disabled={!selectedSeller || generateMutation.isPending}
                className="px-6 py-2 bg-blue-600 text-white font-bold rounded-lg shadow-sm shadow-blue-600/20 hover:bg-blue-700 disabled:opacity-50 transition-all flex items-center"
              >
                {generateMutation.isPending ? 'Generating...' : 'Run Payout'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
