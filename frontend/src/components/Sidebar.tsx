import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Package, Truck, FileText, Settings, LogOut, Wallet } from 'lucide-react';
import { useAuthStore } from '../store/authStore';

export default function Sidebar() {
  const navigate = useNavigate();
  const logout = useAuthStore((state) => state.logout);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/shipments', icon: Package, label: 'Shipments' },
    { to: '/dispatch', icon: Truck, label: 'Dispatch' },
    { to: '/payouts', icon: Wallet, label: 'Payouts' },
    { to: '/ledger', icon: FileText, label: 'Ledger' },
    { to: '/settings', icon: Settings, label: 'Settings' },
  ];

  return (
    <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col h-full shrink-0 shadow-xl z-20">
      <div className="h-16 flex items-center px-6 bg-slate-950/50 mb-4">
        <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center mr-3">
          <Truck className="w-5 h-5 text-white" />
        </div>
        <span className="text-white font-bold text-xl tracking-tight">Kolis</span>
      </div>
      
      <nav className="flex-1 px-4 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => 
              `flex items-center px-3 py-2.5 rounded-lg font-medium transition-all duration-200 ${
                isActive 
                  ? 'bg-blue-600/10 text-blue-400 font-bold' 
                  : 'hover:bg-slate-800 hover:text-white'
              }`
            }
          >
            <item.icon className="w-5 h-5 mr-3 shrink-0" />
            {item.label}
          </NavLink>
        ))}
      </nav>
      
      <div className="p-4 border-t border-slate-800">
        <button 
          onClick={handleLogout}
          className="flex items-center w-full px-3 py-2.5 rounded-lg font-medium hover:bg-slate-800 hover:text-white transition-colors text-slate-400"
        >
          <LogOut className="w-5 h-5 mr-3 shrink-0" />
          Logout
        </button>
      </div>
    </aside>
  );
}
