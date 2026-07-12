import { Outlet, useNavigate } from 'react-router-dom';
import { Package, User, LogOut, WifiOff } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useEffect, useState } from 'react';

export default function Layout() {
  const navigate = useNavigate();
  const logout = useAuthStore((state) => state.logout);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <header className="bg-slate-900 text-white p-4 shadow-md flex justify-between items-center sticky top-0 z-50">
        <h1 className="text-xl font-bold tracking-tight">Kolis Driver</h1>
        {isOffline && (
          <div className="flex items-center text-amber-400 text-sm font-semibold bg-amber-400/10 px-2 py-1 rounded-full">
            <WifiOff className="w-4 h-4 mr-1" />
            Offline Mode
          </div>
        )}
      </header>
      
      <main className="flex-1 overflow-y-auto pb-20">
        <Outlet />
      </main>

      <nav className="fixed bottom-0 w-full bg-white border-t border-slate-200 flex justify-around p-3 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] z-50">
        <button onClick={() => navigate('/runsheet')} className="flex flex-col items-center text-blue-600">
          <Package className="w-6 h-6 mb-1" />
          <span className="text-xs font-semibold">Runsheet</span>
        </button>
        <button className="flex flex-col items-center text-slate-400">
          <User className="w-6 h-6 mb-1" />
          <span className="text-xs font-medium">Profile</span>
        </button>
        <button onClick={handleLogout} className="flex flex-col items-center text-slate-400">
          <LogOut className="w-6 h-6 mb-1" />
          <span className="text-xs font-medium">Logout</span>
        </button>
      </nav>
    </div>
  );
}
