import { Package, TrendingUp, AlertTriangle, CheckCircle2 } from 'lucide-react';

export default function Dashboard() {
  const stats = [
    { label: 'Total Shipments', value: '1,248', icon: Package, trend: '+12%', color: 'blue' },
    { label: 'Delivered Today', value: '142', icon: CheckCircle2, trend: '+4%', color: 'emerald' },
    { label: 'Pending Dispatch', value: '86', icon: TrendingUp, trend: '-2%', color: 'amber' },
    { label: 'Failed Attempts', value: '12', icon: AlertTriangle, trend: '+1%', color: 'red' },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-6 tracking-tight">Overview</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat) => (
          <div key={stat.label} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
            <div className="flex justify-between items-start mb-4">
              <div className={`w-12 h-12 rounded-xl bg-${stat.color}-50 flex items-center justify-center text-${stat.color}-600`}>
                <stat.icon className="w-6 h-6" />
              </div>
              <span className={`text-sm font-bold ${stat.trend.startsWith('+') ? 'text-emerald-600' : 'text-red-600'}`}>
                {stat.trend}
              </span>
            </div>
            <h3 className="text-3xl font-black text-slate-900 mb-1">{stat.value}</h3>
            <p className="text-sm font-semibold text-slate-500">{stat.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
