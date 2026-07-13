import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Barcode from 'react-barcode';
import api from '../api';

export default function PrintWaybill() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [shipment, setShipment] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetchShipment() {
      try {
        const res = await api.get(`/shipments/${id}/`);
        setShipment(res.data);
      } catch (err: any) {
        setError('Failed to load shipment');
      } finally {
        setLoading(false);
      }
    }
    fetchShipment();
  }, [id]);

  useEffect(() => {
    if (shipment) {
      setTimeout(() => {
        window.print();
      }, 500); // Wait for barcode to render
    }
  }, [shipment]);

  if (loading) return <div className="p-8 text-center">Loading label...</div>;
  if (error || !shipment) return <div className="p-8 text-center text-red-600">{error}</div>;

  return (
    <div className="bg-white text-black min-h-screen">
      {/* 
        A6 dimensions: ~ 105mm x 148mm
        For web rendering, we use a fixed size container that fits the page when printed. 
      */}
      <style>{`
        @page { size: 100mm 150mm; margin: 0; }
        body { margin: 0; padding: 0; background: white; }
        @media print {
          .no-print { display: none !important; }
        }
      `}</style>
      
      <div className="no-print p-4 bg-slate-100 border-b flex justify-between items-center mb-4">
        <span className="font-bold">Print Preview Mode</span>
        <div>
          <button onClick={() => window.print()} className="bg-blue-600 text-white px-4 py-2 rounded font-bold mr-2">Print Now</button>
          <button onClick={() => navigate('/')} className="bg-slate-300 text-black px-4 py-2 rounded font-bold">Back to Dashboard</button>
        </div>
      </div>

      <div className="w-[100mm] h-[150mm] mx-auto p-4 flex flex-col border border-black box-border">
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
    </div>
  );
}
