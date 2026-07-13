import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import Barcode from 'react-barcode';
import api from '../api';

export default function PrintWaybill() {
  const [searchParams] = useSearchParams();
  const ids = searchParams.get('ids')?.split(',') || [];
  
  const navigate = useNavigate();
  const [shipments, setShipments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetchShipments() {
      if (ids.length === 0) {
        setError('No shipments selected');
        setLoading(false);
        return;
      }
      
      try {
        // Fetch all in parallel for simplicity
        const fetches = ids.map(id => api.get(`/shipments/${id}/`));
        const results = await Promise.all(fetches);
        setShipments(results.map(r => r.data));
      } catch (err: any) {
        setError('Failed to load shipments');
      } finally {
        setLoading(false);
      }
    }
    fetchShipments();
  }, [searchParams]);

  useEffect(() => {
    if (shipments.length > 0) {
      setTimeout(() => {
        window.print();
      }, 500 + (shipments.length * 100)); // Wait for all barcodes to render
    }
  }, [shipments]);

  if (loading) return <div className="p-8 text-center">Loading labels...</div>;
  if (error || shipments.length === 0) return <div className="p-8 text-center text-red-600">{error}</div>;

  return (
    <div className="bg-slate-50 text-black min-h-screen">
      <style>{`
        @page { size: 100mm 150mm; margin: 0; }
        body { margin: 0; padding: 0; background: white; }
        @media print {
          .no-print { display: none !important; }
          .page-break { page-break-after: always; }
          .label-container { margin: 0 !important; border: none !important; }
        }
      `}</style>
      
      <div className="no-print p-4 bg-white border-b flex justify-between items-center sticky top-0 z-10 shadow-sm">
        <span className="font-bold">Print Preview Mode ({shipments.length} labels)</span>
        <div>
          <button onClick={() => window.print()} className="bg-blue-600 text-white px-4 py-2 rounded font-bold mr-2 shadow-sm">Print Now</button>
          <button onClick={() => navigate(-1)} className="bg-slate-100 text-slate-700 hover:bg-slate-200 px-4 py-2 rounded font-bold transition-colors">Close</button>
        </div>
      </div>

      <div className="py-8 bg-slate-100 flex flex-col items-center space-y-8 print:py-0 print:bg-white print:block print:space-y-0">
        {shipments.map((shipment, index) => (
          <div key={shipment.id} className={`label-container w-[100mm] h-[150mm] bg-white p-4 flex flex-col border border-black box-border shadow-md print:shadow-none print:mx-auto ${index !== shipments.length - 1 ? 'page-break' : ''}`}>
            {/* Header */}
            <div className="flex justify-between items-center border-b-2 border-black pb-2 mb-4">
              <div className="text-2xl font-black uppercase tracking-tighter">KOLIS</div>
              <div className="text-right">
                <div className="text-sm font-bold uppercase">{shipment.delivery_type}</div>
                <div className="text-xs font-bold">{new Date(shipment.created_at).toLocaleDateString()}</div>
              </div>
            </div>

            {/* Barcode Section */}
            <div className="flex justify-center border-b-2 border-black pb-4 mb-4">
              <Barcode 
                value={shipment.tracking_code} 
                width={2} 
                height={80} 
                fontSize={18}
                margin={0}
                displayValue={true}
              />
            </div>

            {/* Recipient Details */}
            <div className="flex-1">
              <div className="text-xs font-bold uppercase mb-1 border-b border-black inline-block">Ship To</div>
              <h2 className="text-xl font-black uppercase mb-1 leading-tight">{shipment.recipient_name}</h2>
              <p className="text-base font-bold mb-1">{shipment.phone}</p>
              <p className="text-sm font-medium mb-3 leading-snug">{shipment.address_text}</p>
              
              <div className="flex justify-between items-end">
                <div>
                  <p className="text-xs font-bold uppercase">Wilaya</p>
                  <p className="text-sm font-black">{shipment.wilaya_name}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-bold uppercase">Commune</p>
                  <p className="text-sm font-black">{shipment.commune_name}</p>
                </div>
              </div>
            </div>

            {/* Financial & Weight block */}
            <div className="border-t-2 border-black pt-2 mt-auto">
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-xs font-bold uppercase">Weight</p>
                  <p className="text-lg font-black">{shipment.weight_kg} kg</p>
                </div>
                <div className="text-right border-l-2 border-black pl-4">
                  <p className="text-xs font-bold uppercase">COD Amount</p>
                  <p className="text-2xl font-black">{shipment.cod_amount} DZD</p>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
