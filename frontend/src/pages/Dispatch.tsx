import { useState } from 'react';
import { Truck, Search, Plus, MapPin, DollarSign, CheckSquare, Square, Printer } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api';
import { useBarcodeScanner } from '../hooks/useBarcodeScanner';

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
      const res = await api.get('/users/?role=driver');
      return res.data.results || res.data;
    }
  });

  const { data: runsheets = [] } = useQuery({
    queryKey: ['runsheets'],
    queryFn: async () => {
      const res = await api.get('/runsheets/');
      return res.data.results || res.data;
    }
  });

  const unassigned = shipments.filter((s: any) => s.status === 'draft' || s.status === 'created' || s.status === 'at_hub');

  const toggleShipment = (id: string) => {
    setSelectedShipments(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const { playBeep } = useBarcodeScanner({
    active: activeTab === 'board',
    onScan: (barcode) => {
      const shipment = unassigned.find((s: any) => s.tracking_code === barcode);
      if (shipment) {
        toggleShipment(shipment.id);
        playBeep('success');
      } else {
        playBeep('error');
      }
    }
  });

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
      queryClient.invalidateQueries({ queryKey: ['runsheets'] });
      alert('Runsheet created successfully!');
    },
    onError: (err: any) => {
      alert('Error creating runsheet: ' + (err.response?.data ? JSON.stringify(err.response.data) : err.message));
    }
  });

  const [selectedCloseoutId, setSelectedCloseoutId] = useState('');
  const [declaredCash, setDeclaredCash] = useState('');

  const closeoutMutation = useMutation({
    mutationFn: async () => {
      if (!selectedCloseoutId) throw new Error("Select a runsheet");
      if (!declaredCash) throw new Error("Enter declared cash");
      
      const payload = { declared_cash: parseFloat(declaredCash) };
      await api.post(`/runsheets/${selectedCloseoutId}/closeout/`, payload);
    },
    onSuccess: () => {
      setSelectedCloseoutId('');
      setDeclaredCash('');
      queryClient.invalidateQueries({ queryKey: ['runsheets'] });
      alert('Runsheet closed out successfully!');
    },
    onError: (err: any) => {
      alert('Error closing out: ' + (err.response?.data ? JSON.stringify(err.response.data) : err.message));
    }
  });

  const activeRunsheets = runsheets.filter((r: any) => r.status !== 'locked');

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
              <h3 className="font-bold text-slate-900 mb-3 flex items-center">
                Unassigned Shipments
                {activeTab === 'board' && (
                  <span className="ml-3 px-2 py-1 bg-emerald-100 text-emerald-700 text-[10px] font-black uppercase rounded flex items-center tracking-widest shadow-sm">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 mr-2 animate-pulse"></span>
                    Scanner Ready
                  </span>
                )}
              </h3>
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
                    <MapPin className="w-3 h-3 mr-1" /> {s.commune_name || 'Unknown'}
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
                  <option key={d.id} value={d.id}>{d.username} ({d.phone})</option>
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
                className="w-full flex justify-center items-center px-4 py-3 bg-blue-600 text-white rounded-lg font-bold shadow-lg shadow-blue-600/20 hover:bg-blue-700 disabled:opacity-50 transition-all mb-3"
              >
                {createRunsheet.isPending ? 'Creating...' : (
                  <><Plus className="w-5 h-5 mr-2" /> Dispatch Runsheet</>
                )}
              </button>

              <button 
                onClick={() => {
                  const ids = Array.from(selectedShipments).join(',');
                  window.open(`/print?ids=${ids}`, '_blank');
                }}
                disabled={selectedShipments.size === 0}
                className="w-full flex justify-center items-center px-4 py-3 bg-white border border-slate-200 text-slate-700 rounded-lg font-bold hover:bg-slate-50 disabled:opacity-50 transition-all"
              >
                <Printer className="w-5 h-5 mr-2 text-slate-500" /> Print Selected Labels
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex gap-6 overflow-hidden">
          {/* Active Runsheets */}
          <div className="w-1/3 bg-white rounded-2xl shadow-sm border border-slate-100 flex flex-col">
            <div className="p-4 border-b border-slate-100 bg-slate-50/50">
              <h3 className="font-bold text-slate-900">Active Runsheets</h3>
            </div>
            <div className="flex-1 overflow-auto p-4 space-y-3">
              {activeRunsheets.map((r: any) => {
                const driver = drivers.find((d: any) => d.id === r.driver);
                const isSelected = selectedCloseoutId === r.id;
                
                return (
                  <div 
                    key={r.id} 
                    onClick={() => setSelectedCloseoutId(r.id)}
                    className={`p-4 border rounded-xl cursor-pointer transition-all ${isSelected ? 'border-emerald-500 bg-emerald-50 shadow-md' : 'border-slate-200 bg-white hover:border-emerald-300'}`}
                  >
                    <div className="flex justify-between items-start mb-1">
                      <span className="text-sm font-bold text-slate-900">{driver ? `${driver.username}` : r.driver}</span>
                      <span className="text-xs font-bold text-slate-500">{new Date(r.date).toLocaleDateString()}</span>
                    </div>
                    <div className="flex justify-between items-end mt-3">
                      <span className={`text-xs font-bold px-2 py-1 rounded uppercase tracking-wide ${r.status === 'in_progress' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-700'}`}>
                        {r.status.replace('_', ' ')}
                      </span>
                      <span className="text-sm font-medium text-slate-500">{r.stops.length} stops</span>
                    </div>
                  </div>
                );
              })}
              {activeRunsheets.length === 0 && <div className="text-center text-slate-400 p-4 font-medium">No active runsheets.</div>}
            </div>
          </div>

          {/* Close-out Form */}
          <div className="flex-1 bg-slate-100/50 rounded-2xl border border-slate-200 p-6 overflow-auto">
            {selectedCloseoutId ? (() => {
              const r = activeRunsheets.find((x: any) => x.id === selectedCloseoutId);
              if (!r) return null;
              
              const totalStops = r.stops.length;
              const pendingStops = r.stops.filter((s:any) => s.outcome === 'pending').length;
              const deliveredStops = r.stops.filter((s:any) => s.outcome === 'delivered');
              
              const expectedCash = deliveredStops.reduce((sum: number, stop: any) => sum + parseFloat(stop.shipment.cod_amount || 0), 0);
              
              return (
                <div>
                  <h3 className="font-bold text-slate-900 mb-6 text-xl">Reconcile Runsheet</h3>
                  
                  <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 max-w-md">
                    <div className="flex justify-between items-center mb-6 pb-4 border-b border-slate-100">
                      <div>
                        <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Status</p>
                        <p className="text-sm font-bold text-slate-900">
                          {pendingStops === 0 ? <span className="text-emerald-600">All stops complete</span> : <span className="text-orange-600">{pendingStops} unattempted stops will be auto-failed</span>}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Expected Cash</p>
                        <p className="text-xl font-bold text-emerald-600">{expectedCash} DZD</p>
                      </div>
                    </div>

                    <label className="block text-sm font-bold text-slate-700 mb-2">Declared Cash (DZD)</label>
                    <input 
                      type="number"
                      value={declaredCash}
                      onChange={(e) => setDeclaredCash(e.target.value)}
                      placeholder="e.g. 5000"
                      className="w-full p-3 rounded-lg border border-slate-200 bg-slate-50 mb-6 outline-none focus:border-emerald-500 font-bold"
                    />

                    {declaredCash && !isNaN(parseFloat(declaredCash)) && (
                      <div className={`p-4 rounded-lg mb-6 border ${parseFloat(declaredCash) === expectedCash ? 'bg-emerald-50 border-emerald-100' : 'bg-orange-50 border-orange-100'}`}>
                        <div className="flex justify-between mb-1">
                          <span className="text-sm font-medium">Variance:</span>
                          <span className={`text-sm font-bold ${parseFloat(declaredCash) === expectedCash ? 'text-emerald-700' : 'text-orange-700'}`}>
                            {parseFloat(declaredCash) - expectedCash} DZD
                          </span>
                        </div>
                        {parseFloat(declaredCash) !== expectedCash && (
                          <p className="text-xs text-orange-600 mt-2">
                            A variance ledger entry will be automatically generated to adjust the driver's account.
                          </p>
                        )}
                      </div>
                    )}

                    <button 
                      onClick={() => closeoutMutation.mutate()}
                      disabled={closeoutMutation.isPending || !declaredCash}
                      className="w-full flex justify-center items-center px-4 py-3 bg-emerald-600 text-white rounded-lg font-bold shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 disabled:opacity-50 transition-all"
                    >
                      {closeoutMutation.isPending ? 'Closing out...' : 'Lock & Reconcile'}
                    </button>
                  </div>
                </div>
              );
            })() : (
              <div className="h-full flex flex-col items-center justify-center text-slate-400">
                <DollarSign className="w-16 h-16 mb-4 text-slate-200" />
                <p className="font-medium">Select a runsheet to begin close-out</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
