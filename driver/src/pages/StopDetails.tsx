import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Phone, MapPin, CheckCircle2, XCircle } from 'lucide-react';
import { queueOutcome } from '../syncManager';

export default function StopDetails() {
  const location = useLocation();
  const navigate = useNavigate();
  const { stop } = location.state || {};

  if (!stop) return <div className="p-6">Stop not found</div>;

  const handleOutcome = async (trigger: 'deliver' | 'fail_attempt') => {
    // Extract ID safely whether it's a nested object or a string from cache
    const shipmentId = typeof stop.shipment === 'string' ? stop.shipment : stop.shipment?.id;
    
    // We queue the outcome to the idb outbox for offline tolerance
    const payload = {
      shipment_id: shipmentId,
      trigger: trigger,
      payload: {
        device_ts: new Date().toISOString()
      }
    };
    
    await queueOutcome('http://localhost:8000/api/v1/driver/outcomes/', payload);
    
    // Optimistic UI navigation back
    navigate('/runsheet');
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <div className="bg-white border-b border-slate-200 px-4 py-3 flex items-center sticky top-0 z-40">
        <button onClick={() => navigate(-1)} className="p-2 -ml-2 text-slate-600">
          <ArrowLeft className="w-6 h-6" />
        </button>
        <h1 className="text-lg font-bold ml-2">Stop Details</h1>
      </div>

      <div className="p-4">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 mb-6">
          <div className="flex justify-between items-center mb-4">
            <span className="text-xs font-bold text-slate-500 tracking-widest uppercase">Recipient</span>
            <span className="px-2 py-1 bg-slate-100 rounded text-xs font-mono text-slate-600">{stop.shipment.tracking_code}</span>
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-2">{stop.shipment.recipient_name}</h2>
          
          <div className="flex items-start text-slate-600 mb-4 bg-slate-50 p-3 rounded-lg">
            <MapPin className="w-5 h-5 mr-2 shrink-0 text-slate-400 mt-0.5" />
            <p className="text-sm font-medium leading-relaxed">
              {stop.shipment.address_text}<br/>
              {stop.shipment.commune}
            </p>
          </div>
          
          <a href="tel:0555123456" className="flex items-center justify-center w-full bg-slate-100 text-blue-600 font-bold py-3 rounded-xl hover:bg-slate-200 transition-colors">
            <Phone className="w-5 h-5 mr-2" />
            Call Customer
          </a>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 mb-6">
           <span className="text-xs font-bold text-slate-500 tracking-widest uppercase mb-2 block">To Collect</span>
           <div className="text-4xl font-black text-emerald-600">{stop.shipment.cod_amount} <span className="text-lg font-bold text-emerald-600/50">DZD</span></div>
        </div>

        {stop.outcome === 'pending' && (
          <div className="grid grid-cols-2 gap-4">
            <button 
              onClick={() => handleOutcome('fail_attempt')}
              className="flex flex-col items-center justify-center bg-red-50 text-red-600 border border-red-200 py-6 rounded-2xl shadow-sm active:scale-95 transition-transform"
            >
              <XCircle className="w-10 h-10 mb-2" />
              <span className="font-bold">Failed</span>
            </button>
            
            <button 
              onClick={() => handleOutcome('deliver')}
              className="flex flex-col items-center justify-center bg-emerald-600 text-white border border-emerald-700 py-6 rounded-2xl shadow-md shadow-emerald-600/20 active:scale-95 transition-transform"
            >
              <CheckCircle2 className="w-10 h-10 mb-2 opacity-90" />
              <span className="font-bold text-lg">Delivered</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
