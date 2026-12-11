import { useState, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import { api } from '../services/api';
import { CheckCircle2, Loader2, Tag } from 'lucide-react';
import { Link } from 'react-router-dom';

export const Checkout = () => {
  const { state, dispatch } = useAppContext();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [coupon, setCoupon] = useState('');
  const [discount, setDiscount] = useState(0);
  const [paymentOutcome, setPaymentOutcome] = useState('success');
  const [error, setError] = useState('');
  const [orderId, setOrderId] = useState('');
  const [orderTotal, setOrderTotal] = useState(0);
  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState('');

  useEffect(() => {
    if (!state.token) {
      setSummaryLoading(false);
      return;
    }

    let active = true;
    setSummaryLoading(true);
    setSummaryError('');
    api.getPaymentSummary()
      .then((data) => {
        if (active) setSummary(data);
      })
      .catch(() => {
        if (active) {
          setSummary(null);
          setSummaryError('Could not load the latest order total. Please refresh and try again.');
        }
      })
      .finally(() => {
        if (active) setSummaryLoading(false);
      });

    return () => { active = false; };
  }, [state.token, state.cart]);

  const retrySummary = async () => {
    setSummaryLoading(true);
    setSummaryError('');
    try {
      const data = await api.getPaymentSummary();
      setSummary(data);
    } catch {
      setSummary(null);
      setSummaryError('Could not load the latest order total. Please try again.');
    } finally {
      setSummaryLoading(false);
    }
  };

  const subtotal = state.cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const productCostCents = summary?.productCostCents ?? Math.round(subtotal * 100);
  const shippingCostCents = summary?.shippingCostCents ?? 0;
  const beforeTaxCents = summary
    ? summary.totalCostBeforeTaxCents
    : productCostCents + shippingCostCents;
  const discountCents = discount > 0
    ? beforeTaxCents - Math.round(beforeTaxCents * (1 - discount))
    : 0;
  const discountedCents = beforeTaxCents - discountCents;
  const taxCents = Math.round(discountedCents * 0.1);
  const totalCents = discountedCents + taxCents;
  const total = totalCents / 100;

  const applyCoupon = () => {
    if (coupon.trim().toUpperCase() === 'NEURO20') {
      setDiscount(0.20);
      setError('');
      dispatch({ type: 'LOG_ACTION', payload: { type: 'apply_coupon', value: 'NEURO20' } });
    } else {
      setDiscount(0);
      setError('Invalid coupon code. Try NEURO20.');
    }
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    setError('');
    if (paymentOutcome === 'failure') {
      setError('Simulated payment declined. Your cart is safe; choose Success to try again.');
      return;
    }

    const formData = new FormData(e.currentTarget);
    const shippingAddress = {
      fullName: `${formData.get('firstName')} ${formData.get('lastName')}`.trim(),
      address: formData.get('address'),
      city: formData.get('city'),
      postalCode: formData.get('postalCode')
    };

    setLoading(true);
    try {
      const order = await api.submitOrder({
        shippingAddress,
        couponCode: discount > 0 ? coupon.toUpperCase() : ''
      });
      setOrderId(order.id);
      setOrderTotal(order.totalCostCents / 100);
      dispatch({ type: 'SET_CART', payload: [] });
      setSuccess(true);
    } catch (err) {
      setError(err.response?.data?.error || 'Order could not be placed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4">
        <CheckCircle2 className="w-24 h-24 text-green-500 mb-6" />
        <h1 className="text-4xl font-bold mb-4">Order Confirmed!</h1>
        <p className="text-gray-500 mb-2 max-w-md">Your simulated payment was successful. Your order is now saved.</p>
        <p className="text-sm text-gray-600 mb-1">Order ID: {orderId}</p>
        <p className="font-bold text-lg mb-8">Paid: ₹{orderTotal.toFixed(2)}</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link to="/orders" className="bg-primary text-white px-8 py-3 rounded-full font-bold hover:bg-gray-800 transition-colors">
            View Orders
          </Link>
          <Link to="/" className="border border-gray-300 text-gray-700 px-8 py-3 rounded-full font-bold hover:bg-gray-50 transition-colors">
            Return Home
          </Link>
        </div>
      </div>
    );
  }

  if (!state.token) {
    return (
      <div className="text-center py-32 px-6">
        <h1 className="text-3xl font-bold mb-4">Sign in to checkout</h1>
        <p className="text-gray-500 mb-6">Your guest cart will be merged into your account after sign in.</p>
        <Link to="/login" className="text-accent hover:underline font-semibold">Sign in to continue</Link>
      </div>
    );
  }

  if (state.cart.length === 0) {
    return (
      <div className="text-center py-32">
        <h1 className="text-3xl font-bold mb-4">Your cart is empty</h1>
        <Link to="/shop" className="text-accent hover:underline">Continue Shopping</Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-12 flex flex-col lg:flex-row gap-12">
      <div className="w-full lg:w-2/3">
        <h1 className="text-3xl font-bold mb-8">Checkout</h1>
        
        <form onSubmit={handleCheckout} className="space-y-8">
          {error && <div role="alert" className="bg-red-50 text-red-700 border border-red-100 rounded-xl p-4">{error}</div>}
          {summaryError && (
            <div role="alert" className="bg-amber-50 text-amber-800 border border-amber-100 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
              <span>{summaryError}</span>
              <button type="button" onClick={retrySummary} disabled={summaryLoading} className="font-semibold underline underline-offset-2 disabled:opacity-50">
                {summaryLoading ? 'Retrying…' : 'Retry summary'}
              </button>
            </div>
          )}
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
            <h2 className="text-xl font-bold mb-4">Shipping Information</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input required name="firstName" type="text" placeholder="First Name" className="w-full border border-gray-200 rounded-lg p-3" />
              <input required name="lastName" type="text" placeholder="Last Name" className="w-full border border-gray-200 rounded-lg p-3" />
              <input required name="address" type="text" placeholder="Address" className="w-full border border-gray-200 rounded-lg p-3 sm:col-span-2" />
              <input required name="city" type="text" placeholder="City" className="w-full border border-gray-200 rounded-lg p-3" />
              <input required name="postalCode" type="text" placeholder="Postal Code" className="w-full border border-gray-200 rounded-lg p-3" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
            <h2 className="text-xl font-bold mb-2">Payment Simulation</h2>
            <p className="text-sm text-gray-500 mb-4">No real card details or payment gateway are used.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex items-center gap-3 border rounded-xl p-4 cursor-pointer">
                <input type="radio" name="paymentOutcome" value="success" checked={paymentOutcome === 'success'} onChange={() => setPaymentOutcome('success')} />
                <span className="font-medium">Simulate success</span>
              </label>
              <label className="flex items-center gap-3 border rounded-xl p-4 cursor-pointer">
                <input type="radio" name="paymentOutcome" value="failure" checked={paymentOutcome === 'failure'} onChange={() => setPaymentOutcome('failure')} />
                <span className="font-medium">Simulate failure</span>
              </label>
            </div>
          </div>

          <button 
            type="submit" 
            disabled={loading || summaryLoading || !summary}
            className="w-full bg-primary hover:bg-gray-800 text-white py-4 rounded-xl font-bold text-lg shadow-xl flex justify-center items-center gap-2"
          >
            {loading || summaryLoading ? <Loader2 className="w-6 h-6 animate-spin" /> : `Pay ₹${total.toFixed(2)}`}
          </button>
        </form>
      </div>

      <div className="w-full lg:w-1/3">
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm sticky top-28">
          <h2 className="text-xl font-bold mb-6">Order Summary</h2>
          
          <div className="space-y-4 mb-6 max-h-64 overflow-y-auto pr-2 custom-scrollbar">
            {state.cart.map(item => (
              <div key={item.id} className="flex gap-4">
                <img src={item.image} className="w-16 h-16 rounded-lg object-cover" alt={item.name} />
                <div>
                  <h4 className="font-semibold text-sm line-clamp-2">{item.name}</h4>
                  <p className="text-gray-500 text-sm mt-1">Qty: {item.quantity}</p>
                  <p className="font-bold">₹{(item.price * item.quantity).toFixed(2)}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-gray-100 pt-6 mb-6">
            <div className="flex gap-2 mb-6">
              <div className="relative flex-1">
                <Tag className="w-4 h-4 absolute left-3 top-3.5 text-gray-400" />
                <input 
                  type="text" 
                  value={coupon}
                  onChange={e => {
                    setCoupon(e.target.value);
                    setDiscount(0);
                    setError('');
                  }}
                  placeholder="Coupon code (Try NEURO20)" 
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg py-2.5 pl-9 pr-4 text-sm"
                />
              </div>
              <button type="button" onClick={applyCoupon} className="bg-gray-900 text-white px-4 rounded-lg text-sm font-medium hover:bg-black">Apply</button>
            </div>

            <div className="space-y-2 text-sm text-gray-600 mb-4">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>₹{(summary ? summary.productCostCents / 100 : subtotal).toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Shipping</span>
                <span>₹{((summary?.shippingCostCents || 0) / 100).toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Estimated tax (10%)</span>
                <span>₹{(taxCents / 100).toFixed(2)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-green-500 font-medium">
                  <span>Discount (20%)</span>
                  <span>-₹{(discountCents / 100).toFixed(2)}</span>
                </div>
              )}
            </div>
            
            <div className="flex justify-between items-center text-xl font-bold text-gray-900 pt-4 border-t border-gray-100">
              <span>Total</span>
              <span>₹{total.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
