import { useState } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { X, Trash2, Plus, Minus, CreditCard, ShoppingCart, Loader2 } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useToast } from './Toast';

export const CartDrawer = ({ isOpen }) => {
  const { state, dispatch } = useAppContext();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [pendingItems, setPendingItems] = useState([]);

  const total = state.cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const isPending = (id) => pendingItems.includes(String(id));

  const runItemAction = async (item, action) => {
    const productId = item.productId || item.id;
    const itemKey = String(item.id);
    if (!productId || isPending(itemKey)) return;

    setPendingItems((current) => [...current, itemKey]);
    try {
      if (state.token) {
        if (state.isSessionLoading) {
          addToast('Please wait while your account is being verified.', 'info');
          return;
        }
        await action(productId);
        dispatch({ type: 'SET_CART', payload: await api.getCart() });
      } else {
        action(productId);
      }
    } catch (error) {
      const message = error.response?.data?.error || error.message || 'Please try again.';
      addToast(`Could not update your cart. ${message}`, 'error');
    } finally {
      setPendingItems((current) => current.filter((id) => id !== itemKey));
    }
  };

  const updateQuantity = (item, quantity) => {
    const nextQuantity = Math.max(1, Math.min(10, quantity));
    if (nextQuantity === item.quantity) return;
    return runItemAction(item, (productId) => {
      if (state.token) return api.updateCartItem(productId, { quantity: nextQuantity });
      dispatch({ type: 'UPDATE_QUANTITY', payload: { id: item.id, quantity: nextQuantity } });
    });
  };

  const removeItem = (item) => runItemAction(item, (productId) => {
    if (state.token) return api.removeCartItem(productId);
    dispatch({ type: 'REMOVE_FROM_CART', payload: item.id });
  });

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[60] flex justify-end">
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => dispatch({ type: 'TOGGLE_CART' })}
          />

          <Motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col z-10"
            role="dialog"
            aria-modal="true"
            aria-label="Shopping cart"
          >
            <div className="flex items-center justify-between p-6 border-b border-gray-100">
              <h2 className="text-2xl font-bold">Your Cart ({state.cart.length})</h2>
              <button
                type="button"
                onClick={() => dispatch({ type: 'TOGGLE_CART' })}
                aria-label="Close cart"
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {state.token && state.isSessionLoading && (
                <p className="text-sm text-gray-500" role="status">Verifying your account…</p>
              )}
              <AnimatePresence mode="popLayout">
                {state.cart.length === 0 ? (
                  <Motion.div
                    key="empty"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="h-full flex flex-col items-center justify-center text-gray-500 space-y-4"
                  >
                    <ShoppingCart className="w-16 h-16 opacity-20" />
                    <p className="text-lg">Your cart is empty</p>
                    <button
                      type="button"
                      onClick={() => dispatch({ type: 'TOGGLE_CART' })}
                      className="text-sm font-semibold text-accent hover:underline"
                    >
                      Continue shopping
                    </button>
                  </Motion.div>
                ) : (
                  state.cart.map((item) => {
                    const busy = isPending(item.id) || (state.token && state.isSessionLoading);
                    return (
                      <Motion.div
                        key={item.id}
                        layout
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: 50 }}
                        transition={{ type: 'spring', damping: 20, stiffness: 150 }}
                        className="flex gap-4 items-center bg-gray-50 p-4 rounded-2xl border border-gray-100"
                      >
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-20 h-20 object-cover rounded-xl border border-gray-200"
                        />
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-sm line-clamp-2">{item.name}</h3>
                          <p className="text-accent font-bold mt-1">₹{Number(item.price).toFixed(2)}</p>
                          <div className="flex items-center gap-3 mt-2">
                            <div className="flex items-center bg-white rounded-lg border border-gray-200">
                              <button
                                type="button"
                                onClick={() => item.quantity === 1 ? removeItem(item) : updateQuantity(item, item.quantity - 1)}
                                disabled={busy}
                                aria-label={item.quantity === 1 ? `Remove ${item.name} from cart` : `Decrease ${item.name} quantity`}
                                className="p-1.5 hover:text-accent disabled:opacity-40"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="px-2 text-sm font-medium tabular-nums" aria-live="polite">
                                {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateQuantity(item, item.quantity + 1)}
                                disabled={busy || item.quantity >= 10}
                                aria-label={`Increase ${item.name} quantity`}
                                title={item.quantity >= 10 ? 'Maximum quantity is 10' : 'Increase quantity'}
                                className="p-1.5 hover:text-accent disabled:opacity-40"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeItem(item)}
                              disabled={busy}
                              aria-label={`Remove ${item.name} from cart`}
                              className="text-red-400 hover:text-red-600 ml-auto p-1.5 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-40"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          {item.quantity >= 10 && (
                            <p className="text-xs text-gray-500 mt-1">Maximum quantity reached</p>
                          )}
                        </div>
                      </Motion.div>
                    );
                  })
                )}
              </AnimatePresence>
            </div>

            {state.cart.length > 0 && (
              <div className="p-6 border-t border-gray-100 bg-gray-50">
                <div className="flex justify-between mb-4">
                  <span className="text-gray-600 font-medium">Subtotal</span>
                  <span className="text-xl font-bold tabular-nums">₹{total.toFixed(2)}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (state.token && state.isSessionLoading) {
                      addToast('Please wait while your account is being verified.', 'info');
                      return;
                    }
                    dispatch({ type: 'TOGGLE_CART' });
                    navigate('/checkout');
                  }}
                  disabled={pendingItems.length > 0 || (state.token && state.isSessionLoading)}
                  className="w-full bg-primary hover:bg-gray-800 text-white py-4 rounded-xl font-bold text-lg shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <CreditCard className="w-5 h-5" /> Checkout
                </button>
              </div>
            )}
          </Motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
