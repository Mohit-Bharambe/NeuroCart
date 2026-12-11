import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Star } from 'lucide-react';
import { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { useToast } from './Toast';
import { motion as Motion } from 'framer-motion';
import { api } from '../services/api';

export const ProductCard = ({ product }) => {
  const { state, dispatch } = useAppContext();
  const { addToast } = useToast();
  const [isAdding, setIsAdding] = useState(false);

  const isWishlisted = state.wishlist.some(item => item.id === product.id);

  const handleAddToCart = async () => {
    if (isAdding) return;
    setIsAdding(true);
    try {
      if (state.token) {
        await api.addCartItem(product.id, 1);
        dispatch({ type: 'SET_CART', payload: await api.getCart() });
      } else {
        dispatch({ type: 'ADD_TO_CART', payload: product });
      }
      addToast(`${product.name} added to cart!`, 'cart');
    } catch (error) {
      addToast(error.response?.data?.error || 'Could not add this item to cart.', 'error');
    } finally {
      setIsAdding(false);
    }
  };

  const handleWishlist = () => {
    dispatch({ type: 'TOGGLE_WISHLIST', payload: product });
    addToast(
      isWishlisted ? `${product.name} removed from wishlist` : `${product.name} added to wishlist!`,
      isWishlisted ? 'info' : 'wishlist'
    );
  };

  return (
    <Motion.article
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="group relative bg-white rounded-3xl p-4 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl border border-gray-100 flex flex-col h-full"
    >
      <div className="relative aspect-square rounded-2xl overflow-hidden bg-gray-100 mb-4">
        <Link
          to={`/product/${product.id}`}
          onClick={() => dispatch({ type: 'ADD_RECENTLY_VIEWED', payload: product })}
          aria-label={`View ${product.name}`}
          className="block w-full h-full"
        >
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            decoding="async"
            className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500"
          />
        </Link>
        <button
          type="button"
          aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
          aria-pressed={isWishlisted}
          onClick={handleWishlist}
          className="absolute top-3 right-3 p-2.5 rounded-full bg-white/90 backdrop-blur hover:bg-white text-gray-600 hover:text-red-500 transition-colors shadow-sm z-10"
        >
          <Heart className={`w-5 h-5 ${isWishlisted ? 'fill-red-500 text-red-500' : ''}`} />
        </button>
      </div>

      <div className="flex flex-col flex-1">
        <div className="flex items-center gap-1 text-sm text-yellow-500 mb-2">
          <Star className="w-4 h-4 fill-current" aria-hidden="true" />
          <span className="font-medium text-gray-700">{product.rating}</span>
          <span className="text-gray-400 ml-1">({product.reviews})</span>
        </div>

        <Link
          to={`/product/${product.id}`}
          onClick={() => dispatch({ type: 'ADD_RECENTLY_VIEWED', payload: product })}
          className="font-semibold text-lg text-gray-900 line-clamp-2 mb-1 group-hover:text-accent transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent rounded"
        >
          {product.name}
        </Link>
        <p className="text-sm text-gray-500 mb-4">{product.category}</p>

        <div className="mt-auto flex items-center justify-between gap-3">
          <span className="text-xl font-bold text-gray-900 tabular-nums">₹{Number(product.price || 0).toFixed(2)}</span>
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={isAdding}
            aria-label={`Add ${product.name} to cart`}
            className="bg-gray-900 hover:bg-accent disabled:opacity-60 disabled:cursor-not-allowed text-white p-3 rounded-full transition-colors shadow-md"
          >
            <ShoppingBag className="w-5 h-5" />
          </button>
        </div>
      </div>
    </Motion.article>
  );
};

export const ProductSkeleton = () => (
  <div className="bg-white rounded-3xl p-4 border border-gray-100 animate-pulse" aria-hidden="true">
    <div className="aspect-square bg-gray-200 rounded-2xl mb-4"></div>
    <div className="w-16 h-4 bg-gray-200 rounded mb-3"></div>
    <div className="w-full h-6 bg-gray-200 rounded mb-2"></div>
    <div className="w-2/3 h-6 bg-gray-200 rounded mb-4"></div>
    <div className="flex justify-between items-center mt-auto">
      <div className="w-20 h-6 bg-gray-200 rounded"></div>
      <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
    </div>
  </div>
);
