import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import dayjs from 'dayjs';
import { api, BASE_URL } from '../services/api';
import { useAppContext } from '../context/AppContext';

export function OrdersPage() {
  const { state } = useAppContext();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!state.token) {
      setLoading(false);
      return;
    }

    let active = true;
    api.getOrders()
      .then((data) => {
        if (active) setOrders(data);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.error || 'Could not load your orders.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [state.token]);

  if (!state.token) {
    return (
      <div className="max-w-3xl mx-auto text-center py-32 px-6">
        <h1 className="text-3xl font-bold mb-4">Sign in to view your orders</h1>
        <Link to="/login" className="text-accent font-semibold hover:underline">Sign in</Link>
      </div>
    );
  }

  return (
    <section className="max-w-5xl mx-auto px-4 md:px-6 py-12">
      <h1 className="text-3xl font-bold mb-8">Your Orders</h1>
      {loading && <p className="text-gray-500">Loading your orders…</p>}
      {error && <p role="alert" className="bg-red-50 text-red-700 rounded-xl p-4">{error}</p>}
      {!loading && !error && orders.length === 0 && (
        <div className="bg-white border border-gray-100 rounded-2xl p-10 text-center">
          <p className="text-gray-600 mb-4">You have not placed an order yet.</p>
          <Link to="/shop" className="text-accent font-semibold hover:underline">Explore products</Link>
        </div>
      )}

      <div className="space-y-6">
        {orders.map((order) => (
          <article key={order.id} className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm">
            <div className="flex flex-wrap justify-between gap-4 bg-gray-50 p-5 border-b border-gray-100">
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wide">Order placed</p>
                <p className="font-semibold">{dayjs(Number(order.orderTimeMs)).format('DD MMM YYYY')}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wide">Total</p>
                <p className="font-semibold">₹{(order.totalCostCents / 100).toFixed(2)}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wide">Payment</p>
                <p className="font-semibold text-green-600">{order.paymentStatus === 'simulated_success' ? 'Simulation successful' : order.paymentStatus}</p>
              </div>
              <div className="min-w-0">
                <p className="text-xs text-gray-500 uppercase tracking-wide">Order ID</p>
                <p className="font-mono text-xs break-all">{order.id}</p>
              </div>
            </div>

            <div className="p-5 space-y-4">
              {order.products.map((item) => (
                <div key={item.productId} className="flex items-center gap-4">
                  {item.product && (
                    <img
                      src={item.product.image?.startsWith('http') ? item.product.image : `${BASE_URL}/${item.product.image}`}
                      alt={item.product.name}
                      className="w-16 h-16 object-cover rounded-xl bg-gray-100"
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold truncate">{item.product?.name || 'Product'}</p>
                    <p className="text-sm text-gray-500">Quantity: {item.quantity}</p>
                    <p className="text-sm text-gray-500">Estimated delivery: {dayjs(item.estimatedDeliveryTimeMs).format('DD MMM YYYY')}</p>
                  </div>
                </div>
              ))}
              {order.shippingAddress && (
                <div className="pt-4 border-t border-gray-100 text-sm text-gray-600">
                  <span className="font-semibold text-gray-800">Deliver to: </span>
                  {order.shippingAddress.fullName}, {order.shippingAddress.address}, {order.shippingAddress.city} - {order.shippingAddress.postalCode}
                </div>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
