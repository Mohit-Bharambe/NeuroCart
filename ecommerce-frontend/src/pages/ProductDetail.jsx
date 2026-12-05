import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../services/api';
import { useAppContext } from '../context/AppContext';
import { useToast } from '../components/Toast';
import { Star, ShieldCheck, Truck, ArrowLeft, Heart, ShoppingBag } from 'lucide-react';

export const ProductDetail = () => {
  const { id } = useParams();
  const { state, dispatch } = useAppContext();
  const { addToast } = useToast();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    setProduct(null);

    api.getProductById(id)
      .then((data) => {
        if (!active) return;
        setProduct(data);
        dispatch({ type: 'ADD_RECENTLY_VIEWED', payload: data });
      })
      .catch((error) => {
        console.error('Could not load product:', error);
        if (active) setLoadError('We could not load this product. Please try again.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [id, dispatch, retryKey]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-12 animate-pulse flex flex-col md:flex-row gap-12">
        <div className="w-full md:w-1/2 aspect-square bg-gray-200 rounded-3xl"></div>
        <div className="w-full md:w-1/2 space-y-6 pt-8">
          <div className="w-24 h-4 bg-gray-200 rounded"></div>
          <div className="w-3/4 h-10 bg-gray-200 rounded"></div>
          <div className="w-32 h-8 bg-gray-200 rounded"></div>
          <div className="w-full h-24 bg-gray-200 rounded"></div>
          <div className="w-48 h-12 bg-gray-200 rounded-full mt-8"></div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-24 text-center">
        <div className="text-5xl mb-5" aria-hidden="true">{loadError ? '⚠️' : '🔎'}</div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 mb-3">{loadError ? 'Unable to load product' : 'Product not found'}</h1>
        <p className="text-gray-500 mb-7">{loadError || 'This product may have been removed or the link may be incorrect.'}</p>
        {loadError && <button type="button" onClick={() => setRetryKey((key) => key + 1)} className="mr-3 rounded-full bg-gray-900 text-white px-6 py-3 font-semibold hover:bg-gray-700">Try again</button>}
        <Link to="/shop" className="inline-flex rounded-full border border-gray-200 px-6 py-3 font-semibold text-gray-700 hover:bg-gray-50">Back to shop</Link>
      </div>
    );
  }

  const isWishlisted = state.wishlist.some(item => item.id === product.id);

  const handleWishlist = () => {
    dispatch({ type: 'TOGGLE_WISHLIST', payload: product });
    if (isWishlisted) {
      addToast(`${product.name} removed from wishlist`, 'info');
    } else {
      addToast(`${product.name} added to wishlist!`, 'wishlist');
    }
  };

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

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      <Link to="/shop" className="inline-flex items-center gap-2 text-gray-500 hover:text-primary mb-8 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to Shop
      </Link>

      <div className="flex flex-col md:flex-row gap-12 lg:gap-20">
        {/* Image Gallery */}
        <div className="w-full md:w-1/2">
          <div className="aspect-square rounded-3xl overflow-hidden bg-gray-100 relative group">
            <img 
              src={product.image}
              alt={product.name}
              loading="eager"
              decoding="async"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
            />
            <button 
              onClick={handleWishlist}
              className="absolute top-6 right-6 p-4 rounded-full bg-white/80 backdrop-blur shadow-sm hover:bg-white text-gray-600 hover:text-red-500 transition-colors"
            >
              <Heart className={`w-6 h-6 ${isWishlisted ? 'fill-red-500 text-red-500' : ''}`} />
            </button>
          </div>
        </div>

        {/* Product Info */}
        <div className="w-full md:w-1/2 pt-4">
          <p className="text-accent font-semibold tracking-wider text-sm uppercase mb-3">{product.category}</p>
          <h1 className="text-4xl lg:text-5xl font-extrabold text-primary mb-4 leading-tight">{product.name}</h1>
          
          <div className="flex items-center gap-4 mb-6">
            <div className="flex items-center gap-1 text-yellow-500">
              <Star className="w-5 h-5 fill-current" />
              <span className="font-bold text-gray-900">{product.rating}</span>
            </div>
            <span className="text-gray-400">|</span>
            <span className="text-gray-600 underline cursor-pointer">{product.reviews} Reviews</span>
          </div>

          <div className="text-4xl font-black text-gray-900 mb-8">₹{Number(product.price || 0).toFixed(2)}</div>
          
          <p className="text-lg text-gray-600 leading-relaxed mb-8">{product.description}</p>

          <div className="space-y-4 mb-10">
            <h3 className="font-bold text-gray-900">Key Features:</h3>
            <ul className="list-disc pl-5 space-y-2 text-gray-600">
              {(Array.isArray(product.features) ? product.features : []).map((feature, idx) => (
                <li key={idx}>{feature}</li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            onClick={handleAddToCart}
            disabled={isAdding}
            aria-live="polite"
            className="w-full sm:w-auto bg-primary hover:bg-gray-800 disabled:opacity-60 disabled:cursor-not-allowed text-white px-10 py-5 rounded-full font-bold text-lg transition-all shadow-xl hover:shadow-2xl flex items-center justify-center gap-3"
          >
            <ShoppingBag className="w-6 h-6" /> {isAdding ? 'Adding…' : 'Add to Cart'}
          </button>

          <div className="grid grid-cols-2 gap-4 mt-12 pt-8 border-t border-gray-100">
            <div className="flex items-center gap-3 text-gray-600">
              <Truck className="w-6 h-6 text-accent" />
              <span className="font-medium">Free Shipping</span>
            </div>
            <div className="flex items-center gap-3 text-gray-600">
              <ShieldCheck className="w-6 h-6 text-accent" />
              <span className="font-medium">2 Year Warranty</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
