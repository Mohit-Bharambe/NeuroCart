import { useEffect, useState } from 'react';
import { ChevronDown, Search, SearchX, SlidersHorizontal, X } from 'lucide-react';
import { api } from '../services/api';
import { ProductCard, ProductSkeleton } from '../components/ProductCard';
import { useAppContext } from '../context/AppContext';

const DEFAULT_MAX_PRICE = 10500;

export const Shop = () => {
  const { state, dispatch } = useAppContext();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState(['All']);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  const [query, setQuery] = useState(state.searchQuery || '');
  const [category, setCategory] = useState('All');
  const [maxPrice, setMaxPrice] = useState(DEFAULT_MAX_PRICE);
  const [sort, setSort] = useState('');
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  useEffect(() => {
    if (state.searchQuery !== query) setQuery(state.searchQuery);
  }, [state.searchQuery]);

  useEffect(() => {
    let active = true;

    api.getProducts()
      .then((results) => {
        if (!active) return;
        const uniqueCategories = [...new Set(results.map((product) => product.category).filter(Boolean))];
        setCategories(['All', ...uniqueCategories]);
      })
      .catch((fetchError) => {
        console.error('Could not load shop categories:', fetchError);
      });

    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    const timer = setTimeout(async () => {
      try {
        const results = await api.searchProducts(query, { category, maxPrice, sort });
        if (active) setProducts(results);
      } catch (fetchError) {
        console.error('Could not load products:', fetchError);
        if (active) setError('We could not load the products right now. Please check your connection and try again.');
      } finally {
        if (active) setLoading(false);
      }
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, category, maxPrice, sort, retryKey]);

  const handleSearch = (event) => {
    const value = event.target.value;
    setQuery(value);
    dispatch({ type: 'SET_SEARCH_QUERY', payload: value });
  };

  const clearFilters = () => {
    setQuery('');
    setCategory('All');
    setMaxPrice(DEFAULT_MAX_PRICE);
    setSort('');
    dispatch({ type: 'SET_SEARCH_QUERY', payload: '' });
  };

  const hasActiveFilters = Boolean(query.trim()) || category !== 'All' || maxPrice !== DEFAULT_MAX_PRICE || Boolean(sort);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 md:py-10 flex flex-col md:flex-row gap-6 lg:gap-8">
      <aside className="w-full md:w-64 shrink-0">
        <button
          type="button"
          aria-expanded={isFilterOpen}
          aria-controls="shop-filter-panel"
          onClick={() => setIsFilterOpen((open) => !open)}
          className="w-full md:hidden flex items-center justify-between bg-white p-4 rounded-xl border border-gray-100 shadow-sm mb-3"
        >
          <span className="flex items-center gap-2 font-bold">
            <SlidersHorizontal className="w-5 h-5" /> Filters
          </span>
          <ChevronDown className={`w-5 h-5 transition-transform ${isFilterOpen ? 'rotate-180' : ''}`} />
        </button>

        <div
          id="shop-filter-panel"
          className={`${isFilterOpen ? 'block' : 'hidden'} md:block bg-white p-5 sm:p-6 rounded-2xl border border-gray-100 shadow-sm md:sticky md:top-28`}
        >
          <div className="hidden md:flex items-center gap-2 font-bold text-lg mb-6 pb-4 border-b border-gray-100">
            <SlidersHorizontal className="w-5 h-5" /> Filters
          </div>

          <div className="mb-7">
            <h2 className="font-semibold mb-3">Category</h2>
            <div className="space-y-2 max-h-60 overflow-y-auto custom-scrollbar pr-2">
              {categories.map((item) => (
                <label key={item} className="flex items-center gap-3 cursor-pointer group">
                  <input
                    type="radio"
                    name="shop-category"
                    value={item}
                    checked={category === item}
                    onChange={(event) => {
                      setCategory(event.target.value);
                      dispatch({ type: 'LOG_ACTION', payload: { type: 'filter_category', value: event.target.value } });
                    }}
                    className="w-4 h-4 accent-blue-600 border-gray-300 focus:ring-accent"
                  />
                  <span className={`text-sm ${category === item ? 'font-semibold text-gray-900' : 'text-gray-500 group-hover:text-gray-900'}`}>
                    {item}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-3">
              <h2 className="font-semibold">Maximum price</h2>
              <span className="text-sm font-bold text-accent tabular-nums">₹{maxPrice.toLocaleString('en-IN')}</span>
            </div>
            <input
              aria-label="Maximum product price"
              type="range"
              min="0"
              max={DEFAULT_MAX_PRICE}
              step="500"
              value={maxPrice}
              onChange={(event) => setMaxPrice(Number(event.target.value))}
              onMouseUp={() => dispatch({ type: 'LOG_ACTION', payload: { type: 'filter_price', value: maxPrice } })}
              onTouchEnd={() => dispatch({ type: 'LOG_ACTION', payload: { type: 'filter_price', value: maxPrice } })}
              className="w-full accent-accent"
            />
            <div className="flex justify-between text-xs text-gray-400 mt-1">
              <span>₹0</span>
              <span>₹{DEFAULT_MAX_PRICE.toLocaleString('en-IN')}</span>
            </div>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-6 pt-4 border-t border-gray-100 w-full flex items-center justify-center gap-2 text-sm font-semibold text-gray-500 hover:text-gray-900 transition-colors"
            >
              <X className="w-4 h-4" /> Clear filters
            </button>
          )}
        </div>
      </aside>

      <section className="flex-1 min-w-0" aria-labelledby="shop-title">
        <div className="mb-6 flex flex-col lg:flex-row lg:justify-between lg:items-end gap-4">
          <div>
            <p className="text-xs font-bold tracking-[0.18em] uppercase text-accent mb-2">Discover your next favorite</p>
            <h1 id="shop-title" className="text-3xl sm:text-4xl font-extrabold tracking-tight text-gray-900">All Products</h1>
            <p className="text-gray-500 mt-2" aria-live="polite">
              {loading ? 'Finding products…' : error ? 'Products unavailable' : `Showing ${products.length} ${products.length === 1 ? 'product' : 'products'}`}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
            <div className="relative flex-1 lg:w-64">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="search"
                value={query}
                onChange={handleSearch}
                placeholder="Search products..."
                aria-label="Search products"
                className="w-full bg-white border border-gray-200 rounded-xl pl-10 pr-4 py-3 text-sm focus:ring-2 focus:ring-accent/30 focus:border-accent outline-none transition"
              />
            </div>

            <div className="relative shrink-0">
              <select
                value={sort}
                aria-label="Sort products"
                onChange={(event) => {
                  setSort(event.target.value);
                  dispatch({ type: 'LOG_ACTION', payload: { type: 'sort', value: event.target.value } });
                }}
                className="w-full appearance-none bg-white border border-gray-200 rounded-xl pl-4 pr-10 py-3 text-sm focus:ring-2 focus:ring-accent/30 outline-none cursor-pointer text-gray-700 font-medium"
              >
                <option value="">Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating-desc">Highest Rated</option>
              </select>
              <ChevronDown className="w-4 h-4 text-gray-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>

        {error ? (
          <div className="bg-white rounded-3xl p-10 sm:p-12 text-center border border-red-100 min-h-80 flex flex-col items-center justify-center">
            <p className="font-semibold text-gray-900 mb-2">Something went wrong</p>
            <p className="text-sm text-gray-500 max-w-md">{error}</p>
            <button
              type="button"
              onClick={() => setRetryKey((key) => key + 1)}
              className="mt-6 rounded-full bg-gray-900 text-white px-6 py-3 text-sm font-semibold hover:bg-gray-700 transition-colors"
            >
              Try again
            </button>
          </div>
        ) : loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5 lg:gap-6" aria-label="Loading products">
            {Array.from({ length: 6 }, (_, index) => <ProductSkeleton key={index} />)}
          </div>
        ) : products.length === 0 ? (
          <div className="bg-white rounded-3xl p-10 sm:p-12 text-center border border-gray-100 flex flex-col items-center justify-center min-h-80">
            <div className="bg-gray-50 p-4 rounded-full mb-4">
              <SearchX className="w-10 h-10 text-gray-400" />
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">No products found</h2>
            <p className="text-gray-500 text-sm">Try another search or adjust your filters.</p>
            {hasActiveFilters && (
              <button type="button" onClick={clearFilters} className="mt-6 text-accent font-semibold hover:underline">
                Clear all filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5 lg:gap-6">
            {products.map((product) => <ProductCard key={product.id} product={product} />)}
          </div>
        )}
      </section>
    </div>
  );
};
