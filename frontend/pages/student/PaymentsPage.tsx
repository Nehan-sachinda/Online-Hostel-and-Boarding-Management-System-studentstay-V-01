import React, { useEffect, useState } from 'react';
import { rentAPI } from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { CreditCard, Download, CheckCircle, Clock, User, Users, Loader2 } from 'lucide-react';

interface InvoicePayment {
  _id: string;
  paidByRole: 'student' | 'parent';
  paidById?: { fullName?: string };
  amount: number;
  method: string;
  status: string;
  receiptUrl?: string;
  createdAt: string;
}

interface Invoice {
  _id: string;
  hostelId?: { name?: string };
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

const PaymentsPage: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'pay' | 'history'>('pay');
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [method, setMethod] = useState<'card' | 'bank'>('card');

  const fetchInvoices = async () => {
    try {
      const res: any = await rentAPI.getMyInvoices();
      setInvoices(res.data ?? []);
    } catch { setInvoices([]); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchInvoices(); }, []);

  const pendingInvoice = invoices.find(i => i.status === 'due' || i.status === 'partial' || i.status === 'overdue');

  const handlePay = async () => {
    if (!pendingInvoice) return;
    setPaying(true);
    try {
      await rentAPI.studentPay({
        invoiceId: pendingInvoice._id,
        amount: pendingInvoice.amountDue,
        method,
      });
      await fetchInvoices();
    } catch (err: any) {
      alert(err?.error || 'Payment failed');
    } finally { setPaying(false); }
  };

  // flatten all payments from all invoices for history tab
  const allPayments = invoices.flatMap(inv =>
    inv.payments.map(p => ({ ...p, month: inv.month, invoiceStatus: inv.status }))
  );

  return (
    <div className="space-y-6 animate-fade-in">
       <div>
         <h1 className="text-2xl font-bold text-gray-900">Payments & Receipts</h1>
         <p className="text-gray-500 text-sm">Manage your rent payments securely.</p>
       </div>

       {/* Tabs */}
       <div className="flex border-b border-gray-200">
          <button
             onClick={() => setActiveTab('pay')}
             className={`px-6 py-3 text-sm font-medium transition-colors border-b-2 ${
                activeTab === 'pay'
                ? 'border-primary-600 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
             }`}
          >
             Pay Rent
          </button>
          <button
             onClick={() => setActiveTab('history')}
             className={`px-6 py-3 text-sm font-medium transition-colors border-b-2 ${
                activeTab === 'history'
                ? 'border-primary-600 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
             }`}
          >
             Payment History
          </button>
       </div>

       {loading ? (
         <div className="flex justify-center py-20"><Loader2 className="animate-spin text-primary-600" size={32} /></div>
       ) : (
         <>
           {activeTab === 'pay' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                 <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
                    <h3 className="font-bold text-lg text-gray-900 mb-6">Outstanding Summary</h3>

                    {pendingInvoice ? (
                       <div className="bg-orange-50 rounded-xl p-5 border border-orange-100 mb-6">
                          <div className="flex justify-between items-center mb-2">
                             <span className="text-orange-800 font-medium">Rent for {pendingInvoice.month}</span>
                             <span className={`text-xs px-2 py-1 rounded font-bold ${statusStyle(pendingInvoice.status)}`}>
                               {pendingInvoice.status.toUpperCase()}
                             </span>
                          </div>
                          <p className="text-3xl font-bold text-gray-900">LKR {pendingInvoice.amountDue.toLocaleString()}</p>
                          <p className="text-xs text-gray-500 mt-1">Due Date: {new Date(pendingInvoice.dueDate).toLocaleDateString()}</p>
                       </div>
                    ) : (
                       <div className="bg-green-50 rounded-xl p-6 border border-green-100 mb-6 flex flex-col items-center text-center">
                          <div className="w-12 h-12 bg-green-200 rounded-full flex items-center justify-center text-green-700 mb-3">
                             <CheckCircle size={24} />
                          </div>
                          <h4 className="font-bold text-green-800">All Paid Up!</h4>
                          <p className="text-sm text-green-700">You have no pending payments at the moment.</p>
                       </div>
                    )}

                    <div className="space-y-4">
                       <h4 className="text-sm font-semibold text-gray-700">Select Payment Method</h4>
                       <label className="flex items-center gap-3 p-3 border border-gray-200 rounded-xl cursor-pointer hover:bg-gray-50 transition-colors">
                          <input type="radio" name="payment" checked={method === 'card'} onChange={() => setMethod('card')} className="text-primary-600 focus:ring-primary-500" />
                          <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center text-gray-600">
                             <CreditCard size={20} />
                          </div>
                          <span className="font-medium text-gray-700">Credit / Debit Card</span>
                       </label>
                       <label className="flex items-center gap-3 p-3 border border-gray-200 rounded-xl cursor-pointer hover:bg-gray-50 transition-colors">
                          <input type="radio" name="payment" checked={method === 'bank'} onChange={() => setMethod('bank')} className="text-primary-600 focus:ring-primary-500" />
                          <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center text-gray-600">
                             <span className="font-bold text-xs">BANK</span>
                          </div>
                          <span className="font-medium text-gray-700">Bank Transfer / Deposit</span>
                       </label>
                    </div>

                    <div className="mt-6 pt-4 border-t border-gray-100">
                       <p className="text-xs text-gray-500 mb-2">Payer Details</p>
                       <div className="flex items-center gap-2 text-sm font-medium text-gray-700">
                          <User size={16} className="text-primary-600"/>
                          {user?.name || 'Student'} (Student)
                       </div>
                    </div>

                    <button
                      disabled={!pendingInvoice || paying}
                      onClick={handlePay}
                      className="w-full mt-6 bg-primary-600 disabled:bg-gray-300 disabled:cursor-not-allowed hover:bg-primary-700 text-white py-3 rounded-xl font-bold transition-all flex items-center justify-center gap-2"
                    >
                       {paying ? <><Loader2 size={18} className="animate-spin" /> Processing…</> : <>Pay Now {pendingInvoice && `(LKR ${pendingInvoice.amountDue.toLocaleString()})`}</>}
                    </button>
                 </div>
              </div>
           )}

           {activeTab === 'history' && (
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                 {allPayments.length === 0 ? (
                   <div className="text-center py-16 text-gray-500">No payment history yet.</div>
                 ) : (
                   <table className="w-full text-left">
                      <thead className="bg-gray-50 border-b border-gray-200">
                         <tr>
                            <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Month</th>
                            <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Paid By</th>
                            <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Paid Date</th>
                            <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Amount</th>
                            <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Method</th>
                            <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Status</th>
                            <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase text-right">Receipt</th>
                         </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                         {allPayments.map(payment => (
                            <tr key={payment._id} className="hover:bg-gray-50 transition-colors">
                               <td className="px-6 py-4 text-sm font-medium text-gray-900">{payment.month}</td>
                               <td className="px-6 py-4">
                                  <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium ${
                                     payment.paidByRole === 'parent' ? 'bg-purple-50 text-purple-700 border border-purple-100' : 'bg-blue-50 text-blue-700 border border-blue-100'
                                  }`}>
                                     {payment.paidByRole === 'parent' ? <Users size={10} /> : <User size={10} />}
                                     {payment.paidByRole === 'parent' ? 'Parent' : 'Student'}
                                  </span>
                               </td>
                               <td className="px-6 py-4 text-sm text-gray-500">{new Date(payment.createdAt).toLocaleDateString()}</td>
                               <td className="px-6 py-4 text-sm font-medium text-gray-900">LKR {payment.amount.toLocaleString()}</td>
                               <td className="px-6 py-4 text-sm text-gray-500 capitalize">{payment.method}</td>
                               <td className="px-6 py-4">
                                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                     payment.status === 'success' ? 'bg-green-100 text-green-700' :
                                     payment.status === 'failed' ? 'bg-red-100 text-red-700' :
                                     'bg-yellow-100 text-yellow-700'
                                  }`}>
                                     {payment.status === 'success' ? <CheckCircle size={12}/> : <Clock size={12}/>}
                                     {payment.status === 'success' ? 'Paid' : payment.status}
                                  </span>
                               </td>
                               <td className="px-6 py-4 text-right">
                                  {payment.status === 'success' && payment.receiptUrl && (
                                     <a href={payment.receiptUrl} target="_blank" rel="noreferrer" className="text-primary-600 hover:text-primary-700 text-xs font-semibold inline-flex items-center gap-1">
                                        <Download size={14} /> Download
                                     </a>
                                  )}
                               </td>
                            </tr>
                         ))}
                      </tbody>
                   </table>
                 )}
              </div>
           )}
         </>
       )}
    </div>
  );
};

export default PaymentsPage;
