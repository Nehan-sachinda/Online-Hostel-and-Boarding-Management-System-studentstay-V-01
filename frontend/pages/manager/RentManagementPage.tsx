import React, { useEffect, useState, useCallback } from 'react';
import { rentAPI, hostelAPI } from '../../utils/api';
import { Download, AlertCircle, CheckCircle, Loader2, Clock, Banknote } from 'lucide-react';

interface InvoicePayment {
  _id: string;
  paidByRole: string;
  paidById?: { fullName?: string };
  recordedByManagerId?: { fullName?: string };
  amount: number;
  method: string;
  status: string;
  createdAt: string;
}

interface Invoice {
  _id: string;
  studentId?: { _id: string; fullName?: string; email?: string; phone?: string };
  month: string;
  amountDue: number;
  dueDate: string;
  status: 'due' | 'partial' | 'paid' | 'overdue';
  payments: InvoicePayment[];
}

const statusStyle = (s: string) => {
  switch (s) {
    case 'paid': return 'bg-green-100 text-green-700';
    case 'overdue': return 'bg-red-100 text-red-700';
    case 'partial': return 'bg-blue-100 text-blue-700';
    default: return 'bg-yellow-100 text-yellow-700';
  }
};

const RentManagementPage: React.FC = () => {
  const [hostels, setHostels] = useState<{ _id: string; name: string }[]>([]);
  const [selectedHostel, setSelectedHostel] = useState('');
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [monthFilter, setMonthFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Load hostels
  useEffect(() => {
    hostelAPI.getMyHostels()
      .then((res: any) => {
        const list = res.data ?? [];
        setHostels(list);
        if (list.length > 0) setSelectedHostel(list[0]._id);
      })
      .catch(() => setHostels([]))
      .finally(() => setLoading(false));
  }, []);

  // Fetch invoices
  const fetchInvoices = useCallback(async () => {
    if (!selectedHostel) return;
    setLoading(true);
    try {
      const params: { month?: string; status?: string } = {};
      if (monthFilter) params.month = monthFilter;
      if (statusFilter) params.status = statusFilter;
      const res: any = await rentAPI.getHostelInvoices(selectedHostel, params);
      setInvoices(res.data ?? []);
    } catch { setInvoices([]); }
    finally { setLoading(false); }
  }, [selectedHostel, monthFilter, statusFilter]);

  useEffect(() => { fetchInvoices(); }, [fetchInvoices]);

  // Record offline payment
  const handleRecordOffline = async (invoiceId: string) => {
    const amountStr = prompt('Enter cash amount received:');
    if (!amountStr) return;
    const amount = parseFloat(amountStr);
    if (isNaN(amount) || amount <= 0) { alert('Invalid amount'); return; }
    try {
      await rentAPI.recordOffline({ invoiceId, amount, method: 'cash' });
      await fetchInvoices();
    } catch (err: any) {
      alert(err?.error || 'Failed to record payment');
    }
  };

  // Summary stats
  const totalDue = invoices.filter(i => i.status !== 'paid').reduce((s, i) => s + i.amountDue, 0);
  const totalPaid = invoices.filter(i => i.status === 'paid').length;
  const totalOverdue = invoices.filter(i => i.status === 'overdue').length;

  return (
    <div className="space-y-6 animate-fade-in">
       <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
         <div>
           <h1 className="text-2xl font-bold text-gray-900">Rent & Payments</h1>
           <p className="text-gray-500 text-sm">Monitor collection and outstanding dues.</p>
         </div>
         <div className="flex gap-3 flex-wrap">
           {hostels.length > 1 && (
             <select value={selectedHostel} onChange={(e) => setSelectedHostel(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white" title="Select a hostel">
               {hostels.map(h => <option key={h._id} value={h._id}>{h.name}</option>)}
             </select>
           )}
           <input
             type="month"
             value={monthFilter}
             onChange={(e) => setMonthFilter(e.target.value)}
             className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
             placeholder="Filter month"
             title="Input type month is not supported by Firefox, Safari. Consider a fallback or polyfill if cross-browser support is needed."
           />
           <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white" title="Select a status">
             <option value="">All statuses</option>
             <option value="due">Due</option>
             <option value="partial">Partial</option>
             <option value="paid">Paid</option>
             <option value="overdue">Overdue</option>
           </select>
         </div>
       </div>

       {/* Summary cards */}
       <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
         <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
           <p className="text-sm text-gray-500">Outstanding</p>
           <p className="text-2xl font-bold text-gray-900">LKR {totalDue.toLocaleString()}</p>
         </div>
         <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
           <p className="text-sm text-gray-500">Fully Paid</p>
           <p className="text-2xl font-bold text-green-600">{totalPaid} invoices</p>
         </div>
         <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
           <p className="text-sm text-gray-500">Overdue</p>
           <p className="text-2xl font-bold text-red-600">{totalOverdue} invoices</p>
         </div>
       </div>

       {loading ? (
         <div className="flex justify-center py-20"><Loader2 className="animate-spin text-primary-600" size={32} /></div>
       ) : invoices.length === 0 ? (
         <div className="text-center py-16 bg-white rounded-xl border border-dashed border-gray-300 text-gray-500">
           No invoices found.
         </div>
       ) : (
         <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <table className="w-full text-left">
               <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                     <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Student</th>
                     <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Month</th>
                     <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Amount Due</th>
                     <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Payments</th>
                     <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Status</th>
                     <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase text-right">Action</th>
                  </tr>
               </thead>
               <tbody className="divide-y divide-gray-100">
                  {invoices.map(inv => {
                    const student = typeof inv.studentId === 'object' ? inv.studentId : null;
                    const paidTotal = inv.payments.filter(p => p.status === 'success').reduce((s, p) => s + p.amount, 0);

                    return (
                      <tr key={inv._id} className="hover:bg-gray-50 transition-colors">
                         <td className="px-6 py-4 text-sm font-bold text-gray-900">{student?.fullName ?? 'Student'}</td>
                         <td className="px-6 py-4 text-sm text-gray-600">{inv.month}</td>
                         <td className="px-6 py-4 text-sm font-medium text-gray-900">LKR {inv.amountDue.toLocaleString()}</td>
                         <td className="px-6 py-4 text-sm text-gray-600">
                           LKR {paidTotal.toLocaleString()}
                           {inv.payments.length > 0 && <span className="text-xs text-gray-400 ml-1">({inv.payments.length} txn)</span>}
                         </td>
                         <td className="px-6 py-4">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${statusStyle(inv.status)}`}>
                               {inv.status === 'overdue' && <AlertCircle size={12}/>}
                               {inv.status === 'paid' && <CheckCircle size={12}/>}
                               {(inv.status === 'due' || inv.status === 'partial') && <Clock size={12}/>}
                               {inv.status.charAt(0).toUpperCase() + inv.status.slice(1)}
                            </span>
                         </td>
                         <td className="px-6 py-4 text-right">
                            {inv.status !== 'paid' ? (
                              <button
                                onClick={() => handleRecordOffline(inv._id)}
                                className="text-primary-600 hover:text-primary-800 text-xs font-bold inline-flex items-center gap-1"
                              >
                                <Banknote size={14} /> Record Cash
                              </button>
                            ) : (
                              <span className="text-xs text-gray-400">Settled</span>
                            )}
                         </td>
                      </tr>
                    );
                  })}
               </tbody>
            </table>
         </div>
       )}
    </div>
  );
};

export default RentManagementPage;
