import { useQuery } from '@tanstack/react-query';
import api from '../api';
import { FileText, ArrowUpRight, ArrowDownRight, Search } from 'lucide-react';
import { useState } from 'react';

export default function Ledger() {
  const [filter, setFilter] = useState('');

  const { data: entries = [], isLoading } = useQuery({
    queryKey: ['ledger-entries'],
    queryFn: async () => {
      const res = await api.get('/ledger/');
      return res.data.results || res.data;
    }
  });

  const filteredEntries = entries.filter((e: any) => 
    e.entry_type.toLowerCase().includes(filter.toLowerCase()) ||
    e.account_type.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Ledger</h1>
          <p className="text-sm text-slate-500 font-medium mt-1">Double-entry accounting log for all operations.</p>
        </div>
        <div className="relative w-64">
          <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input 
            type="text" 
            placeholder="Search entries..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium text-sm"
          />
        </div>
      </div>

      <div className="flex-1 bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden flex flex-col">
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-100">
                <th className="py-4 px-6 text-xs font-bold text-slate-500 uppercase tracking-widest">Date</th>
                <th className="py-4 px-6 text-xs font-bold text-slate-500 uppercase tracking-widest">Account</th>
                <th className="py-4 px-6 text-xs font-bold text-slate-500 uppercase tracking-widest">Type</th>
                <th className="py-4 px-6 text-xs font-bold text-slate-500 uppercase tracking-widest text-right">Debit</th>
                <th className="py-4 px-6 text-xs font-bold text-slate-500 uppercase tracking-widest text-right">Credit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {isLoading ? (
                <tr><td colSpan={5} className="py-8 text-center text-slate-400 font-medium">Loading ledger...</td></tr>
              ) : filteredEntries.length === 0 ? (
                <tr><td colSpan={5} className="py-8 text-center text-slate-400 font-medium">No ledger entries found.</td></tr>
              ) : (
                filteredEntries.map((entry: any) => (
                  <tr key={entry.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-4 px-6">
                      <div className="text-sm font-bold text-slate-900">
                        {new Date(entry.created_at).toLocaleDateString()}
                      </div>
                      <div className="text-xs text-slate-500 font-medium">
                        {new Date(entry.created_at).toLocaleTimeString()}
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold bg-slate-100 text-slate-700 uppercase tracking-wide">
                        {entry.account_type}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <span className="text-sm font-bold text-slate-700 capitalize">
                        {entry.entry_type.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right">
                      {parseFloat(entry.debit) > 0 ? (
                        <span className="inline-flex items-center text-sm font-bold text-red-600">
                           <ArrowUpRight className="w-4 h-4 mr-1" />
                           {parseFloat(entry.debit).toFixed(2)}
                        </span>
                      ) : (
                        <span className="text-slate-300">-</span>
                      )}
                    </td>
                    <td className="py-4 px-6 text-right">
                      {parseFloat(entry.credit) > 0 ? (
                        <span className="inline-flex items-center text-sm font-bold text-emerald-600">
                           <ArrowDownRight className="w-4 h-4 mr-1" />
                           {parseFloat(entry.credit).toFixed(2)}
                        </span>
                      ) : (
                        <span className="text-slate-300">-</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
