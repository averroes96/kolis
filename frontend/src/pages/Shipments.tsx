import { useQuery } from '@tanstack/react-query';
import api from '../api';
import { Search, Filter, MoreHorizontal } from 'lucide-react';

export default function Shipments() {
  const { data, isLoading } = useQuery({
    queryKey: ['shipments'],
    queryFn: async () => {
      const res = await api.get('/shipments/');
      return res.data.results || res.data;
    }
  });

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden flex flex-col h-[calc(100vh-8rem)]">
      <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">Shipments</h1>
        <div className="flex items-center space-x-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search tracking code..." 
              className="pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none w-64 font-medium"
            />
          </div>
          <button className="flex items-center px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-bold text-slate-700 hover:bg-slate-50 transition-colors">
            <Filter className="w-4 h-4 mr-2" />
            Filters
          </button>
          <button 
            onClick={() => window.location.href='/shipments/create'}
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700 shadow-sm shadow-blue-600/20 transition-all"
          >
            Create
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500 font-bold sticky top-0">
              <th className="p-4 pl-6">Tracking Code</th>
              <th className="p-4">Recipient</th>
              <th className="p-4">Commune</th>
              <th className="p-4">COD Amount</th>
              <th className="p-4">Fee</th>
              <th className="p-4">Status</th>
              <th className="p-4"></th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
               <tr><td colSpan={7} className="p-6 text-center text-slate-400 font-medium">Loading shipments...</td></tr>
            ) : data?.map((shipment: any) => (
              <tr key={shipment.id} className="border-b border-slate-100 hover:bg-slate-50/80 transition-colors">
                <td className="p-4 pl-6 font-mono text-sm font-bold text-blue-600">{shipment.tracking_code}</td>
                <td className="p-4 font-bold text-slate-900">{shipment.recipient_name}</td>
                <td className="p-4 text-slate-600 font-medium">{shipment.commune_name}</td>
                <td className="p-4 font-bold text-slate-900">{shipment.cod_amount} DZD</td>
                <td className="p-4 font-bold text-slate-600 bg-slate-50/50 border-x border-slate-100">
                  {shipment.fee_snapshot?.total_fee ? `${shipment.fee_snapshot.total_fee} DZD` : '-'}
                </td>
                <td className="p-4">
                  <span className={`px-2.5 py-1 rounded-md text-xs font-bold capitalize
                    ${shipment.status === 'draft' ? 'bg-slate-100 text-slate-600' : 
                      shipment.status === 'dispatched' ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700'}`}>
                    {shipment.status}
                  </span>
                </td>
                <td className="p-4 text-right">
                  <button className="p-1 text-slate-400 hover:text-slate-600 transition-colors">
                    <MoreHorizontal className="w-5 h-5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
