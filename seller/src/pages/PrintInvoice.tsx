import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api';

export default function PrintInvoice() {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [statement, setStatement] = useState<any>(null);
  const [entries, setEntries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetchData() {
      try {
        const [statementRes, entriesRes] = await Promise.all([
          api.get(`/payout-statements/${id}/`),
          api.get(`/ledger/?statement=${id}`)
        ]);
        
        setStatement(statementRes.data);
        setEntries(entriesRes.data.results || entriesRes.data);
      } catch (err: any) {
        setError('Failed to load invoice data');
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [id]);

  if (loading) return <div className="p-8 text-center">Loading invoice...</div>;
  if (error || !statement) return <div className="p-8 text-center text-red-600">{error}</div>;

  // Group entries by shipment for a cleaner invoice view
  // Note: the backend LedgerEntry source_object might not include detailed shipment data directly 
  // without a nested serializer, so we'll just show the raw ledger transactions.
  
  const codEntries = entries.filter(e => e.entry_type === 'cod_collected');
  const feeEntries = entries.filter(e => e.entry_type === 'delivery_fee' || e.entry_type === 'rto_fee');
  const otherEntries = entries.filter(e => e.entry_type === 'manual_adjustment');

  return (
    <div className="bg-slate-50 text-black min-h-screen">
      <style>{`
        @page { size: A4; margin: 10mm; }
        @media print {
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .invoice-container { margin: 0 !important; border: none !important; box-shadow: none !important; width: 100% !important; min-height: auto !important; }
        }
      `}</style>
      
      <div className="print:hidden p-4 bg-white border-b flex justify-between items-center sticky top-0 z-10 shadow-sm">
        <span className="font-bold">Invoice Preview (A4)</span>
        <div>
          <button onClick={() => window.print()} className="bg-blue-600 text-white px-4 py-2 rounded font-bold mr-2 shadow-sm">Print / Save PDF</button>
          <button onClick={() => window.close()} className="bg-slate-100 text-slate-700 hover:bg-slate-200 px-4 py-2 rounded font-bold transition-colors">Close</button>
        </div>
      </div>

      <div className="py-8 bg-slate-100 flex justify-center print:py-0 print:bg-white print:block overflow-auto">
        <div className="invoice-container shrink-0 w-[210mm] min-h-[297mm] bg-white p-12 border border-slate-200 box-border shadow-lg">
          
          {/* Header */}
          <div className="flex justify-between items-start border-b-2 border-slate-900 pb-6 mb-8">
            <div>
              <h1 className="text-4xl font-black uppercase tracking-tighter text-slate-900 mb-2">KOLIS</h1>
              <p className="text-sm font-bold text-slate-500 uppercase tracking-widest">Payout Statement</p>
            </div>
            <div className="text-right">
              <p className="text-xl font-bold text-slate-900 mb-1">Invoice #{String(statement.number).padStart(4, '0')}</p>
              <p className="text-sm text-slate-600 font-medium">Date: {new Date(statement.created_at).toLocaleDateString()}</p>
              <p className="text-sm text-slate-600 font-medium">Status: <span className="uppercase font-bold">{statement.status}</span></p>
            </div>
          </div>

          {/* Parties */}
          <div className="flex justify-between mb-12">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">From</p>
              <h2 className="text-lg font-bold text-slate-900">Kolis Logistics</h2>
              <p className="text-sm text-slate-600">Algiers, Algeria</p>
              <p className="text-sm text-slate-600">finance@kolis.dz</p>
            </div>
            <div className="text-right">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">To (Seller)</p>
              <h2 className="text-lg font-bold text-slate-900">Seller Account</h2>
              <p className="text-sm font-mono text-slate-600">ID: {statement.seller_link.split('-')[0]}</p>
              <p className="text-sm text-slate-600 mt-2 font-bold bg-slate-100 px-2 py-1 rounded inline-block">
                Period: {statement.period_start} to {statement.period_end}
              </p>
            </div>
          </div>

          {/* Transactions */}
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest mb-4 border-b border-slate-200 pb-2">Itemized Transactions</h3>
          <table className="w-full text-left border-collapse mb-12 text-sm table-fixed">
            <colgroup>
              <col className="w-1/6" />
              <col className="w-1/4" />
              <col className="w-1/3" />
              <col className="w-1/6" />
              <col className="w-1/6" />
            </colgroup>
            <thead>
              <tr className="bg-slate-50 border-y border-slate-200 font-bold text-slate-700">
                <th className="py-3 px-3">Date</th>
                <th className="py-3 px-3">Type</th>
                <th className="py-3 px-3">Reference</th>
                <th className="py-3 px-3 text-right">Debit</th>
                <th className="py-3 px-3 text-right">Credit</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry, idx) => (
                <tr key={entry.id} className={`border-b border-slate-100 ${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}`}>
                  <td className="py-3 px-3 text-slate-600">{new Date(entry.created_at).toLocaleDateString()}</td>
                  <td className="py-3 px-3 font-medium capitalize text-slate-800">{entry.entry_type.replace('_', ' ')}</td>
                  <td className="py-3 px-3 font-mono text-xs text-slate-500 truncate" title={entry.source_id}>{entry.source_id ? entry.source_id.split('-')[0] + '...' : '-'}</td>
                  <td className="py-3 px-3 text-right text-orange-600 font-medium">{entry.debit > 0 ? `${entry.debit}` : '-'}</td>
                  <td className="py-3 px-3 text-right text-emerald-600 font-medium">{entry.credit > 0 ? `${entry.credit}` : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Summary */}
          <div className="flex justify-end">
            <div className="w-1/2">
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="font-bold text-slate-600">Total COD Collected:</span>
                <span className="font-bold text-slate-900">{statement.total_cod} DZD</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-200">
                <span className="font-bold text-slate-600">Total Fees & Deductions:</span>
                <span className="font-bold text-orange-600">-{statement.total_fees} DZD</span>
              </div>
              <div className="flex justify-between py-4 bg-slate-50 px-4 mt-2 rounded-lg">
                <span className="font-black text-slate-900 uppercase">Net Payout:</span>
                <span className="font-black text-emerald-600 text-xl">{statement.net_payout} DZD</span>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-24 pt-6 border-t border-slate-200 text-center text-xs text-slate-400 font-medium">
            <p>This is a computer-generated document. No signature is required.</p>
            <p className="mt-1">Generated by Kolis Platform • Statement ID: {statement.id}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
