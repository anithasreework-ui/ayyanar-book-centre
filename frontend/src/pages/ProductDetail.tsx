import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { getProductById, getRecommendations } from '../services/api';
import ProductCard from '../components/ProductCard';

const API = 'https://ayyanar-book-centre-1.onrender.com';

const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState<any>(null);
  const [images, setImages] = useState<string[]>([]);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [added, setAdded] = useState(false);
  const [selectedImage, setSelectedImage] = useState('');

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    getProductById(Number(id))
      .then((res) => {
        setProduct(res.data);
        return getRecommendations(Number(id));
      })
      .then((res) => setRecommendations(res.data.recommendations || []))
      .catch(() => {})
      .finally(() => setLoading(false));

    // All photos of this product (falls back to the main image)
    axios
      .get(`${API}/product-images/${id}`)
      .then((r) => setImages(r.data.images || []))
      .catch(() => setImages([]));
  }, [id]);

  const addToCart = () => {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    const existing = cart.find((item: any) => item.id === product.id);
    if (existing) {
      existing.quantity += 1;
    } else {
      cart.push({ ...product, quantity: 1 });
    }
    localStorage.setItem('cart', JSON.stringify(cart));
    window.dispatchEvent(new Event('cartUpdated'));
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  if (loading) {
    return (
      <div className="text-center py-20 text-gray-400 text-lg">
        Loading...
      </div>
    );
  }

  if (!product) {
    return (
      <div className="text-center py-20">
        <p className="text-5xl mb-4">📭</p>
        <p className="text-gray-500 text-lg">Product not found!</p>
        <button
          onClick={() => navigate('/products')}
          className="mt-4 text-white px-6 py-2 rounded-lg"
          style={{ background: '#1a4a2e' }}
        >
          Back to Products
        </button>
      </div>
    );
  }

  const galleryImages =
    images.length > 0
      ? images
      : product.image_url
      ? [product.image_url]
      : [];

  const hasDiscount = product.mrp && product.mrp > product.price;
  const discountPct = hasDiscount
    ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
    : 0;
  const inStock = product.stock_qty > 0;

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* Breadcrumb */}
      <p className="text-sm text-gray-500 mb-5">
        <Link to="/" className="hover:underline">Home</Link>
        {' / '}
        <Link to="/products" className="hover:underline">Products</Link>
        {product.category && (
          <>
            {' / '}
            <Link
              to={`/products?category=${product.category}`}
              className="hover:underline"
            >
              {String(product.category).replace(/_/g, ' ')}
            </Link>
          </>
        )}
      </p>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col md:flex-row gap-8">
        {/* Photos */}
        <div className="w-full md:w-96 flex-shrink-0">
          {galleryImages.length > 0 ? (
            <div>
              <img
                src={selectedImage || galleryImages[0]}
                alt={product.name}
                className="w-full h-96 object-cover rounded-xl border border-gray-100"
              />
              {galleryImages.length > 1 && (
                <div className="grid grid-cols-4 gap-2 mt-3">
                  {galleryImages.map((image, index) => (
                    <button
                      key={`${image}-${index}`}
                      type="button"
                      onClick={() => setSelectedImage(image)}
                      className="rounded-lg overflow-hidden border-2"
                      style={{
                        borderColor:
                          (selectedImage || galleryImages[0]) === image
                            ? '#1a4a2e'
                            : 'transparent',
                      }}
                    >
                      <img
                        src={image}
                        alt={`${product.name} ${index + 1}`}
                        className="w-full h-20 object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="w-full h-96 rounded-xl bg-gray-100 flex items-center justify-center text-gray-400">
              No image available
            </div>
          )}
        </div>

        {/* Details */}
        <div className="flex-1">
          <span
            className="text-xs px-3 py-1 rounded-full font-medium"
            style={{ background: '#e8f3ec', color: '#1a4a2e' }}
          >
            {String(product.category).replace(/_/g, ' ')}
          </span>

          <h1 className="text-2xl font-bold text-gray-800 mt-3 mb-2">
            {product.name}
          </h1>

          <p className="text-gray-500 text-sm mb-4 leading-relaxed">
            {product.description || 'No description available.'}
          </p>

          <div className="flex items-end gap-3 mb-2 flex-wrap">
            <p className="text-4xl font-bold" style={{ color: '#1a4a2e' }}>
              Rs.{product.price}
            </p>
            {hasDiscount && (
              <>
                <p className="text-lg text-gray-400 line-through">
                  Rs.{product.mrp}
                </p>
                <span className="bg-red-100 text-red-600 text-sm font-bold px-2 py-0.5 rounded-full">
                  {discountPct}% OFF
                </span>
              </>
            )}
          </div>

          <p className="text-sm mb-6">
            {inStock ? (
              <span className="text-green-600 font-medium">
                In Stock ({product.stock_qty} available)
              </span>
            ) : (
              <span className="text-red-500 font-medium">Out of Stock</span>
            )}
          </p>

          <div className="flex gap-3 flex-wrap">
            <button
              onClick={addToCart}
              disabled={!inStock}
              className="px-8 py-3 rounded-xl font-bold text-white transition-all disabled:bg-gray-300"
              style={{ background: inStock ? (added ? '#16a34a' : '#1a4a2e') : undefined }}
            >
              {added ? 'Added to Cart!' : 'Add to Cart'}
            </button>

            <button
              onClick={() => {
                addToCart();
                navigate('/cart');
              }}
              disabled={!inStock}
              className="px-8 py-3 rounded-xl font-bold border-2 transition-all disabled:border-gray-300 disabled:text-gray-300"
              style={inStock ? { borderColor: '#1a4a2e', color: '#1a4a2e' } : {}}
            >
              Buy Now
            </button>
          </div>

          <div className="mt-6 rounded-xl p-4 space-y-2" style={{ background: '#f7f5ef' }}>
            <p className="text-sm text-gray-600">
              Free delivery for orders under 1 kg across India
            </p>
            <p className="text-sm text-gray-600">
              Store pickup available at Dindigul — no delivery charge
            </p>
            <p className="text-sm text-gray-600">
              Worldwide delivery available
            </p>
          </div>
        </div>
      </div>

      {recommendations.length > 0 && (
        <div className="mt-10">
          <h2 className="text-xl font-bold text-gray-800 mb-4">
            You might also like
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {recommendations.map((rec: any) => (
              <ProductCard key={rec.id} product={rec} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductDetail;