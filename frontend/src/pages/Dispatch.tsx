import { useState } from 'react';
import { Truck, Search, Plus, MapPin, DollarSign } from 'lucide-react';

export default function Dispatch() {
  const [activeTab, setActiveTab] = useState<'board' | 'closeout'>('board');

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
          <div className="w-1/3 bg-white rounded-2xl shadow-sm border border-slate-100 flex flex-col">
            <div className="p-4 border-b border-slate-100 bg-slate-50/50">
              <h3 className="font-bold text-slate-900 mb-3">Unassigned Shipments</h3>
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input type="text" placeholder="Search commune..." className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none font-medium" />
              </div>
            </div>
            <div className="flex-1 overflow-auto p-4 space-y-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="p-4 border border-slate-200 rounded-xl cursor-grab hover:border-blue-300 hover:shadow-md transition-all bg-white">
                  <div className="flex justify-between mb-1">
                    <span className="text-xs font-bold font-mono text-blue-600">DZ-A8F2K{i}</span>
                    <span className="text-xs font-bold text-emerald-600">4,500 DZD</span>
                  </div>
                  <p className="font-bold text-slate-900 text-sm">Ahmed K.</p>
                  <p className="text-xs text-slate-500 font-medium flex items-center mt-1">
                    <MapPin className="w-3 h-3 mr-1" /> Bab Ezzouar
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex-1 bg-slate-100/50 rounded-2xl border border-slate-200 border-dashed p-6 overflow-auto">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-bold text-slate-900">Active Runsheets</h3>
              <button className="flex items-center text-sm font-bold text-blue-600 bg-blue-50 px-4 py-2 rounded-lg hover:bg-blue-100 transition-colors">
                <Plus className="w-4 h-4 mr-1" /> New Runsheet
              </button>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
               <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
                  <div className="flex items-center mb-4">
                    <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center mr-3">
                      <Truck className="w-5 h-5 text-slate-600" />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900">Karim B.</h4>
                      <p className="text-xs text-slate-500 font-medium">Van • 12 Stops</p>
                    </div>
                    <span className="ml-auto px-2 py-1 bg-blue-100 text-blue-700 text-xs font-bold rounded">In Progress</span>
                  </div>
                  <div className="h-32 border-2 border-dashed border-slate-200 rounded-lg flex items-center justify-center text-slate-400 text-sm font-medium">
                    Drop shipments here
                  </div>
               </div>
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
