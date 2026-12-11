import { useState } from 'react';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import { Heart, LoaderCircle, ShoppingCart, Trash2, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useAppContext } from '../context/AppContext';
import { useToast } from './Toast';

export const WishlistDrawer = ({ isOpen }) => {
  const { state, dispatch } = useAppContext();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [pendingProductId, setPendingProductId] = useState(null);

  const close = () => dispatch({ type: 'CLOSE_WISHLIST_VIEW' });

  const addToCart = async (product) => {
    if (pendingProductId !== null) return;
    setPendingProductId(product.id);
    try {
      if (state.token) {
        await api.addCartItem(product.id, 1);
        dispatch({ type: 'SET_CART', payload: await api.getCart() });
      } else {
        dispatch({
          type: 'ADD_TO_CART',
          payload: {
            id: product.id,
            productId: product.id,
            name: product.name,
            image: product.image,
            price: Number(product.price) || 0,
            rating: typeof product.rating === 'number' ? product.rating : product.rating?.stars ?? 0
          }
        });
      }
      addToast(`${product.name} added to cart!`, 'cart');
    } catch (error) {
      addToast(error.response?.data?.error || 'Could not add this item to your cart.', 'error');
    } finally {
      setPendingProductId(null);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[70] flex justify-end" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) close();
        }}>
          <Motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={close}
          />
          <Motion.aside
            initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 280, damping: 30 }}
            role="dialog" aria-modal="true" aria-labelledby="wishlist-title"
            className="relative flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
          >
            <header className="flex items-center justify-between border-b border-gray-100 p-5">
              <div className="flex items-center gap-3">
                <Heart className="h-5 w-5 fill-pink-500 text-pink-500" aria-hidden="true" />
                <div>
                  <h2 id="wishlist-title" className="text-lg font-bold text-gray-900">Your wishlist</h2>
                  <p className="text-xs text-gray-500">{state.wishlist.length} saved {state.wishlist.length === 1 ? 'item' : 'items'}</p>
                </div>
              </div>
              <button type="button" onClick={close} aria-label="Close wishlist" className="rounded-full p-2 text-gray-500 hover:bg-gray-100">
                <X className="h-5 w-5" />
              </button>
            </header>

            <div className="flex-1 overflow-y-auto p-5">
              {state.wishlist.length === 0 ? (
                <div className="flex h-full min-h-64 flex-col items-center justify-center text-center">
                  <Heart className="mb-4 h-12 w-12 text-gray-300" aria-hidden="true" />
                  <h3 className="font-semibold text-gray-900">Your wishlist is empty</h3>
                  <p className="mt-1 text-sm text-gray-500">Save products you would like to come back to.</p>
                  <button type="button" onClick={() => { close(); navigate('/shop'); }} className="mt-5 rounded-full bg-gray-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent">
                    Browse products
                  </button>
                </div>
              ) : (
                <ul className="space-y-3">
                  {state.wishlist.map((product) => (
                    <li key={product.id} className="flex items-center gap-3 rounded-xl border border-gray-100 p-3">
                      <Link to={`/product/${product.id}`} onClick={close} className="flex min-w-0 flex-1 items-center gap-3">
                        <img src={product.image} alt="" className="h-16 w-16 shrink-0 rounded-lg bg-gray-100 object-cover" loading="lazy" />
                        <span className="min-w-0">
                          <span className="block line-clamp-2 text-sm font-semibold text-gray-900">{product.name}</span>
                          <span className="mt-1 block text-sm font-bold text-accent">₹{Number(product.price || 0).toFixed(2)}</span>
                        </span>
                      </Link>
                      <div className="flex shrink-0 items-center gap-1">
                        <button type="button" onClick={() => addToCart(product)} disabled={pendingProductId !== null} aria-label={`Add ${product.name} to cart`} className="rounded-full p-2 text-gray-600 hover:bg-gray-100 hover:text-accent disabled:opacity-50">
                          {pendingProductId === product.id ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <ShoppingCart className="h-4 w-4" />}
                        </button>
                        <button type="button" onClick={() => dispatch({ type: 'TOGGLE_WISHLIST', payload: product })} aria-label={`Remove ${product.name} from wishlist`} className="rounded-full p-2 text-gray-500 hover:bg-red-50 hover:text-red-600">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
