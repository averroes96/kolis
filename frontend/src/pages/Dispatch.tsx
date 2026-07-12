import { useState } from 'react';
import { Truck, Search, Plus, MapPin, DollarSign, CheckSquare, Square } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api';

export default function Dispatch() {
  const [activeTab, setActiveTab] = useState<'board' | 'closeout'>('board');
  const [selectedShipments, setSelectedShipments] = useState<Set<string>>(new Set());
  const [selectedDriver, setSelectedDriver] = useState('');
  const queryClient = useQueryClient();

  const { data: shipments = [] } = useQuery({
    queryKey: ['shipments'],
    queryFn: async () => {
      const res = await api.get('/shipments/');
      return res.data.results || res.data;
    }
  });

  const { data: drivers = [] } = useQuery({
    queryKey: ['drivers'],
    queryFn: async () => {
      // Mocking driver list for MVP. 
      // Ideally: api.get('/users/?role=driver')
      return [
        { id: 1, phone: '0555123456', first_name: 'Driver', last_name: 'Demo' }
      ];
    }
  });

  const unassigned = shipments.filter((s: any) => s.status === 'draft' || s.status === 'created' || s.status === 'at_hub');

  const toggleShipment = (id: string) => {
    const next = new Set(selectedShipments);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedShipments(next);
  };

  const createRunsheet = useMutation({
    mutationFn: async () => {
      if (!selectedDriver) throw new Error("Select a driver");
      if (selectedShipments.size === 0) throw new Error("Select shipments");
      
      const payload = {
        driver: selectedDriver,
        shipment_ids: Array.from(selectedShipments)
      };
      await api.post('/runsheets/', payload);
    },
    onSuccess: () => {
      setSelectedShipments(new Set());
      setSelectedDriver('');
      queryClient.invalidateQueries({ queryKey: ['shipments'] });
      alert('Runsheet created successfully!');
    },
    onError: (err: any) => {
      alert('Error creating runsheet: ' + (err.response?.data ? JSON.stringify(err.response.data) : err.message));
    }
  });

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Dispatch Operations</h1>
        <div className="flex bg-slate-200/50 p-1 rounded-lg">
          <button 
            onClick={() => setActiveTab('board')}
            className={`px-6 py-2 rounded-md font-bold text-sm transition-all ${activeTab === 'board' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500 hover:text-slate-700'}`}
          >
            Dispatch Board
          </button>
          <button 
            onClick={() => setActiveTab('closeout')}
            className={`px-6 py-2 rounded-md font-bold text-sm transition-all ${activeTab === 'closeout' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500 hover:text-slate-700'}`}
          >
            Close-out
          </button>
        </div>
      </div>

      {activeTab === 'board' ? (
        <div className="flex-1 flex gap-6 overflow-hidden">
          {/* Shipments List */}
          <div className="w-1/3 bg-white rounded-2xl shadow-sm border border-slate-100 flex flex-col">
            <div className="p-4 border-b border-slate-100 bg-slate-50/50">
              <h3 className="font-bold text-slate-900 mb-3">Unassigned Shipments</h3>
              <div className="flex justify-between items-center text-sm font-medium text-slate-500 mb-2">
                <span>{unassigned.length} pending</span>
                <button onClick={() => setSelectedShipments(new Set(unassigned.map((s:any) => s.id)))} className="text-blue-600 hover:underline">Select All</button>
              </div>
            </div>
            <div className="flex-1 overflow-auto p-4 space-y-3">
              {unassigned.map((s: any) => (
                <div 
                  key={s.id} 
                  onClick={() => toggleShipment(s.id)}
                  className={`p-4 border rounded-xl cursor-pointer transition-all ${selectedShipments.has(s.id) ? 'border-blue-500 bg-blue-50 shadow-md' : 'border-slate-200 bg-white hover:border-blue-300'}`}
                >
                  <div className="flex justify-between items-start mb-1">
                    <div className="flex items-center">
                      {selectedShipments.has(s.id) ? <CheckSquare className="w-5 h-5 text-blue-600 mr-2" /> : <Square className="w-5 h-5 text-slate-300 mr-2" />}
                      <span className="text-sm font-bold font-mono text-blue-700">{s.tracking_code}</span>
                    </div>
                    <span className="text-xs font-bold text-emerald-600">{s.cod_amount} DZD</span>
                  </div>
                  <p className="font-bold text-slate-900 text-sm ml-7">{s.recipient_name}</p>
                  <p className="text-xs text-slate-500 font-medium flex items-center mt-1 ml-7">
                    <MapPin className="w-3 h-3 mr-1" /> {s.commune || 'Unknown'}
                  </p>
                </div>
              ))}
              {unassigned.length === 0 && <div className="text-center text-slate-400 p-4 font-medium">No unassigned shipments.</div>}
            </div>
          </div>

          {/* Runsheet Creator */}
          <div className="flex-1 bg-slate-100/50 rounded-2xl border border-slate-200 p-6 overflow-auto">
            <h3 className="font-bold text-slate-900 mb-6 text-xl">Create Runsheet</h3>
            
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 max-w-md">
              <label className="block text-sm font-bold text-slate-700 mb-2">Assign to Driver</label>
              <select 
                value={selectedDriver}
                onChange={(e) => setSelectedDriver(e.target.value)}
                className="w-full p-3 rounded-lg border border-slate-200 bg-slate-50 mb-6 outline-none focus:border-blue-500"
              >
                <option value="">Select a Driver...</option>
                {drivers.map((d: any) => (
                  <option key={d.id} value={d.id}>{d.first_name} {d.last_name} ({d.phone})</option>
                ))}
              </select>

              <div className="bg-slate-50 p-4 rounded-lg mb-6 border border-slate-100">
                <div className="flex justify-between mb-2">
                  <span className="text-sm text-slate-600 font-medium">Selected Stops:</span>
                  <span className="text-sm font-bold text-slate-900">{selectedShipments.size}</span>
                </div>
              </div>

              <button 
                onClick={() => createRunsheet.mutate()}
                disabled={createRunsheet.isPending || !selectedDriver || selectedShipments.size === 0}
                className="w-full flex justify-center items-center px-4 py-3 bg-blue-600 text-white rounded-lg font-bold shadow-lg shadow-blue-600/20 hover:bg-blue-700 disabled:opacity-50 transition-all"
              >
                {createRunsheet.isPending ? 'Creating...' : (
                  <><Plus className="w-5 h-5 mr-2" /> Dispatch Runsheet</>
                )}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 bg-white rounded-2xl shadow-sm border border-slate-100 flex flex-col p-8 items-center justify-center">
           <DollarSign className="w-16 h-16 text-slate-300 mb-4" />
           <h2 className="text-xl font-bold text-slate-900 mb-2">Driver Close-out</h2>
           <p className="text-slate-500 font-medium mb-6 text-center max-w-md">
             Select a completed runsheet to reconcile expected cash versus declared cash and generate ledger variances.
           </p>
           <button className="px-6 py-3 bg-slate-900 text-white font-bold rounded-xl shadow-lg hover:bg-slate-800 transition-colors">
             Select Runsheet
           </button>
        </div>
      )}
    </div>
  );
}
