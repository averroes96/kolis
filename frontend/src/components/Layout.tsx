import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import { LayoutDashboard, Package, Truck, Wallet, FileText } from 'lucide-react';

export default function Layout() {
  const location = useLocation();

  const navigation = [
    { name: 'Dashboard', href: '/', icon: LayoutDashboard },
    { name: 'Shipments', href: '/shipments', icon: Package },
    { name: 'Dispatch', href: '/dispatch', icon: Truck },
    { name: 'Payouts', href: '/payouts', icon: Wallet },
    { name: 'Ledger', href: '/ledger', icon: FileText },
  ];

  return (
    <div className="flex h-screen bg-slate-50 font-sans text-slate-900 overflow-hidden">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center px-6 shadow-sm z-10 justify-between">
          <h2 className="text-xl font-bold tracking-tight">Kolis Dispatch HQ</h2>
          <div className="flex items-center space-x-4">
             <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-sm ring-2 ring-blue-50">
                AD
             </div>
          </div>
        </header>
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-slate-50/50 p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
