import { useQuery } from '@tanstack/react-query';
import api from '../api';
import { useNavigate } from 'react-router-dom';
import { MapPin, Phone, CheckCircle2, Clock } from 'lucide-react';

export default function Runsheet() {
  const navigate = useNavigate();

  // Mocking query for MVP. Real app would fetch the open runsheet for the driver.
  const { data, isLoading, error } = useQuery({
    queryKey: ['runsheet-today'],
    queryFn: async () => {
      try {
        const res = await api.get('/runsheets/today/');
        return res.data;
      } catch (err: any) {
        if (err.response?.status === 404) {
          return { stops: [] }; // No active runsheet
        }
        throw err;
      }
    }
  });

  if (isLoading) return <div className="p-6 text-center text-slate-500 font-medium mt-10">Loading runsheet...</div>;
  if (error) return <div className="p-6 text-center text-red-500 font-medium mt-10">Failed to load runsheet</div>;

  return (
    <div className="p-4">
      <div className="mb-6 flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Today's Stops</h2>
          <p className="text-sm text-slate-500 font-medium mt-1">{data?.stops.length} packages to deliver</p>
        </div>
      </div>

      <div className="space-y-4">
        {data?.stops.map((stop: any, index: number) => (
          <div 
            key={stop.id} 
            onClick={() => navigate(`/stop/${stop.id}`, { state: { stop } })}
            className={`bg-white p-4 rounded-2xl shadow-sm border ${stop.outcome === 'delivered' ? 'border-emerald-200' : 'border-slate-200'} active:scale-[0.98] transition-transform cursor-pointer`}
          >
            <div className="flex justify-between items-start mb-3">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-slate-100 text-slate-700 font-bold text-sm">
                {index + 1}
              </span>
              <span className={`px-2 py-1 rounded-md text-xs font-bold ${stop.outcome === 'delivered' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}`}>
                {stop.outcome === 'delivered' ? 'Delivered' : stop.shipment.tracking_code}
              </span>
            </div>
            
            <h3 className="text-lg font-bold text-slate-900 mb-1">{stop.shipment.recipient_name}</h3>
            <p className="text-slate-600 text-sm flex items-start mb-3 line-clamp-2">
              <MapPin className="w-4 h-4 mr-1 mt-0.5 shrink-0 text-slate-400" />
              {stop.shipment.address_text}, {stop.shipment.commune}
            </p>
            
            <div className="flex justify-between items-center pt-3 border-t border-slate-100">
              <span className="font-bold text-lg text-emerald-600">{stop.shipment.cod_amount} DZD</span>
              {stop.outcome === 'delivered' ? (
                <CheckCircle2 className="w-6 h-6 text-emerald-500" />
              ) : (
                <Clock className="w-6 h-6 text-slate-300" />
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
