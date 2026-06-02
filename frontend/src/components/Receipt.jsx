import { MdRestaurant } from 'react-icons/md';

const Receipt = ({ bill }) => {
  if (!bill) return null;

  const formatDate = (date) => {
    return new Date(date).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="bg-white text-gray-900 p-8 rounded-2xl max-w-md mx-auto shadow-2xl" id="receipt-content">
      {/* Header */}
      <div className="text-center border-b-2 border-dashed border-gray-300 pb-4 mb-4">
        <div className="flex items-center justify-center gap-2 mb-2">
          <MdRestaurant className="text-2xl text-primary-600" />
          <h2 className="text-xl font-bold text-gray-900">RestroManager</h2>
        </div>
        <p className="text-xs text-gray-500">Restaurant Management System</p>
        <p className="text-xs text-gray-500 mt-1">123 Food Street, Kitchen City</p>
      </div>

      {/* Order Info */}
      <div className="flex justify-between text-sm mb-4 text-gray-600">
        <div>
          <p><span className="font-medium">Table:</span> #{bill.tableNumber}</p>
          <p><span className="font-medium">Order:</span> #{bill.orderId?.slice(-6)}</p>
        </div>
        <div className="text-right">
          <p>{formatDate(bill.date)}</p>
          <p className={`font-medium ${bill.isPaid ? 'text-green-600' : 'text-orange-500'}`}>
            {bill.isPaid ? 'PAID' : 'UNPAID'}
          </p>
          {bill.paymentMethod && (
            <p className="text-xs text-gray-500 mt-0.5">
              via {bill.paymentMethod}
            </p>
          )}
        </div>
      </div>

      {/* Items */}
      <div className="border-t border-b border-gray-200 py-3 mb-3">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-gray-500 text-xs uppercase">
              <th className="text-left pb-2">Item</th>
              <th className="text-center pb-2">Qty</th>
              <th className="text-right pb-2">Price</th>
              <th className="text-right pb-2">Total</th>
            </tr>
          </thead>
          <tbody>
            {bill.items?.map((item, i) => (
              <tr key={i} className="border-t border-gray-100">
                <td className="py-1.5 text-gray-800">{item.name}</td>
                <td className="py-1.5 text-center text-gray-600">{item.quantity}</td>
                <td className="py-1.5 text-right text-gray-600">₹{item.price}</td>
                <td className="py-1.5 text-right font-medium text-gray-800">₹{item.subtotal}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Total */}
      <div className="flex justify-between items-center text-lg font-bold mb-4">
        <span>Total Amount</span>
        <span className="text-primary-600">₹{bill.totalAmount}</span>
      </div>

      {/* Footer */}
      <div className="text-center border-t-2 border-dashed border-gray-300 pt-4">
        <p className="text-xs text-gray-500">Thank you for dining with us!</p>
        <p className="text-xs text-gray-400 mt-1">Visit again soon ❤️</p>
      </div>
    </div>
  );
};

export default Receipt;
