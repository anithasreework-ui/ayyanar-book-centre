import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getProducts } from '../services/api';
import ProductCard from '../components/ProductCard';
import axios from 'axios';

const API = 'https://ayyanar-book-centre-1.onrender.com';

const CATEGORIES = [
  { label: 'State Board Textbooks',
    value: 'state_board', bg: '#1a4a2e',
    icon: '📗', desc: 'Class 1–12' },
  { label: 'TNPSC Competitive',
    value: 'tnpsc', bg: '#1e3a5f',
    icon: '📋', desc: 'Group 1, 2, 4' },
  { label: 'CBSE Textbooks',
    value: 'cbse', bg: '#5a2d82',
    icon: '📘', desc: 'All Classes' },
  { label: 'Central Competitive',
    value: 'central_competitive', bg: '#7c2d12',
    icon: '🏆', desc: 'IAS, IPS, SSC' },
  { label: 'NCERT / NEET',
    value: 'ncert', bg: '#c2410c',
    icon: '⚕️', desc: 'Medical Entrance' },
  { label: 'Medical Books',
    value: 'medical', bg: '#0e7490',
    icon: '🩺', desc: 'MBBS, Nursing' },
  { label: 'Stationery',
    value: 'stationery', bg: '#b45309',
    icon: '✒️', desc: 'Pens, Notebooks' },
  { label: 'Children Books',
    value: 'children', bg: '#be185d',
    icon: '🌟', desc: 'Story, Activity' },
  { label: 'Novels',
    value: 'novels', bg: '#374151',
    icon: '📖', desc: 'Tamil, English' },
  { label: 'Motivational',
    value: 'motivational', bg: '#065f46',
    icon: '💡', desc: 'Self Help' },
  { label: 'Gifts & Hampers',
    value: 'gifts', bg: '#9d174d',
    icon: '🎁', desc: 'For All Occasions' },
  { label: 'School Projects',
    value: 'projects', bg: '#1d4ed8',
    icon: '🔭', desc: 'Science, Arts' },
  { label: 'Combos',
    value: 'combos', bg: '#6b21a8',
    icon: '📦', desc: 'Best Value Sets' },
  { label: 'Wholesale',
    value: 'wholesale', bg: '#1a4a2e',
    icon: '🏭', desc: 'Schools & Colleges' },
];

// Turns normal YouTube / Drive links into embeddable ones
const toEmbedUrl = (url: string): string => {
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:') return '';
    const host = u.hostname.replace('www.', '');
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (u.pathname.startsWith('/embed/')) return url;
      if (u.pathname.startsWith('/shorts/')) {
        return `https://www.youtube.com/embed/${u.pathname.split('/')[2]}`;
      }
      const v = u.searchParams.get('v');
      return v ? `https://www.youtube.com/embed/${v}` : '';
    }
    if (host === 'youtu.be') {
      return `https://www.youtube.com/embed/${u.pathname.slice(1)}`;
    }
    if (host === 'drive.google.com') {
      const m = u.pathname.match(/\/file\/d\/([^/]+)/);
      return m ? `https://drive.google.com/file/d/${m[1]}/preview` : '';
    }
    return url;
  } catch {
    return '';
  }
};

const getFestivalTheme = (date: Date) => {
  const month = date.getMonth();
  const day = date.getDate();

  const exactThemes: Record<string, {
    name: string; emoji: string; heroGradient: string;
    accent: string; snow: boolean;
  }> = {
    '0-1': {
      name: 'Happy New Year', emoji: '🎉',
      heroGradient: 'linear-gradient(160deg, #31125f 0%, #7834a8 55%, #e85d75 100%)',
      accent: '#fff0a8', snow: false,
    },
    '0-16': {
      name: 'Thiruvalluvar Day', emoji: '📜',
      heroGradient: 'linear-gradient(160deg, #3a1a08 0%, #76523a 55%, #c49a69 100%)',
      accent: '#ffe6aa', snow: false,
    },
    '0-17': {
      name: 'Uzhavar Thirunal', emoji: '🌾',
      heroGradient: 'linear-gradient(160deg, #4a2a08 0%, #8a4b12 60%, #c77d24 100%)',
      accent: '#ffd56a', snow: false,
    },
    '0-26': {
      name: 'Republic Day', emoji: '🇮🇳',
      heroGradient: 'linear-gradient(160deg, #b45309 0%, #ffffff 50%, #166534 100%)',
      accent: '#1e3a8a', snow: false,
    },
    '2-6': {
      name: 'Maha Shivaratri', emoji: '🔱',
      heroGradient: 'linear-gradient(160deg, #171a36 0%, #34508f 55%, #c6a15b 100%)',
      accent: '#e5e7eb', snow: false,
    },
    '2-10': {
      name: 'Eid al-Fitr', emoji: '🌙',
      heroGradient: 'linear-gradient(160deg, #12372a 0%, #1f7a5a 55%, #a7d7bd 100%)',
      accent: '#fff5c2', snow: false,
    },
    '2-22': {
      name: 'Holi', emoji: '🎨',
      heroGradient: 'linear-gradient(135deg, #7c3aed 0%, #ec4899 35%, #f97316 68%, #22c55e 100%)',
      accent: '#ffffff', snow: false,
    },
    '7-15': {
      name: 'Independence Day', emoji: '🇮🇳',
      heroGradient: 'linear-gradient(160deg, #c2410c 0%, #f5f5f4 50%, #166534 100%)',
      accent: '#1e3a8a', snow: false,
    },
    '7-17': {
      name: 'Raksha Bandhan', emoji: '🎀',
      heroGradient: 'linear-gradient(160deg, #831843 0%, #d9467a 55%, #f7b2ca 100%)',
      accent: '#fff1f2', snow: false,
    },
    '7-25': {
      name: 'Krishna Jayanthi', emoji: '🦚',
      heroGradient: 'linear-gradient(160deg, #172554 0%, #1d4ed8 55%, #60a5fa 100%)',
      accent: '#fef3c7', snow: false,
    },
    '8-4': {
      name: 'Vinayagar Chathurthi', emoji: '🐘',
      heroGradient: 'linear-gradient(160deg, #7c2d12 0%, #c2410c 55%, #f59e0b 100%)',
      accent: '#fff7d6', snow: false,
    },
    '9-8': {
      name: 'Ayudha Pooja', emoji: '🪔',
      heroGradient: 'linear-gradient(160deg, #3a1a08 0%, #8a3d12 55%, #d97706 100%)',
      accent: '#ffd166', snow: false,
    },
    '9-9': {
      name: 'Vijayadasami', emoji: '🏹',
      heroGradient: 'linear-gradient(160deg, #4c1d95 0%, #9333ea 55%, #f59e0b 100%)',
      accent: '#fff7d6', snow: false,
    },
    '10-14': {
      name: "Children's Day", emoji: '🧸',
      heroGradient: 'linear-gradient(160deg, #075985 0%, #0ea5e9 55%, #f59e0b 100%)',
      accent: '#fff7d6', snow: false,
    },
  };

  const exact = exactThemes[`${month}-${day}`];
  if (exact) return exact;

  if (month === 0) return {
    name: 'Pongal & Harvest Festival', emoji: '🌾',
    heroGradient: 'linear-gradient(160deg, #4a2a08 0%, #8a4b12 60%, #c77d24 100%)',
    accent: '#ffd56a', snow: false,
  };
  if (month === 3) return {
    name: 'Tamil New Year', emoji: '🌸',
    heroGradient: 'linear-gradient(160deg, #3d1b5b 0%, #7c2d7b 60%, #d977b5 100%)',
    accent: '#ffd9a8', snow: false,
  };
  if (month === 9) return {
    name: 'Deepavali', emoji: '🪔',
    heroGradient: 'linear-gradient(160deg, #3a1a08 0%, #8a3d12 55%, #d97706 100%)',
    accent: '#ffd166', snow: false,
  };
  if (month === 10) return {
    name: 'Karthigai Deepam', emoji: '🪔',
    heroGradient: 'linear-gradient(160deg, #2b1708 0%, #7a3216 55%, #c65d21 100%)',
    accent: '#ffd166', snow: false,
  };
  if (month === 11) return {
    name: 'Christmas Celebration', emoji: '🎄',
    heroGradient: 'linear-gradient(160deg, #071d35 0%, #123b5d 55%, #9a1f2d 100%)',
    accent: '#ffffff', snow: true,
  };

  return {
    name: 'Ayyanar Book Centre', emoji: '📚',
    heroGradient: 'linear-gradient(160deg, #0f2d1a 0%, #1a4a2e 60%, #2d6b45 100%)',
    accent: '#d4a853', snow: false,
  };
};

const Home = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<any>({
    shop_name: 'Ayyanar Book Centre',
    phone: '+91 9486208869',
    email: 'ayyanarbookcentredgl1@gmail.com',
    shop_address: '14, Dudley School Building, AMC Road, Dindigul',
    working_hours: 'Monday to Saturday, 9:00 AM to 9:00 PM',
    tagline: 'Knowledge is the floor of success',
    instagram: '@ayyanarbookcentre',
    branch_2_name: '',
  });
  const navigate = useNavigate();
  const [ads, setAds] = useState<any[]>([]);
  const [adIndex, setAdIndex] = useState(0);

  const imageAds = ads.filter((a: any) => a.type === 'image' && a.media_url);
  const videoAds = ads.filter(
    (a: any) => a.type === 'video' && toEmbedUrl(a.media_url)
  );

  useEffect(() => {
    getProducts()
      .then((res) => setProducts(res.data))
      .finally(() => setLoading(false));

    axios.get(`${API}/settings/public`)
      .then((res) => { if (res.data) setSettings(res.data); })
      .catch(() => {});

    axios
      .get(`${API}/advertisements/public`)
      .then((res) => setAds(res.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (imageAds.length < 2) return;
    const t = setInterval(
      () => setAdIndex((i) => (i + 1) % imageAds.length),
      5000
    );
    return () => clearInterval(t);
  }, [imageAds.length]);

  const festivalTheme = getFestivalTheme(new Date());

  return (
    <div style={{ background: '#faf9f7', minHeight: '100vh',
      fontFamily: "'Georgia', 'Times New Roman', serif" }}>

      {/* ===== HERO ===== */}
      <div style={{
        background: festivalTheme.heroGradient,
        position: 'relative', overflow: 'hidden',
        padding: '60px 24px 80px',
      }}>
        {/* Decorative lines */}
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
          backgroundImage: `repeating-linear-gradient(
            90deg, transparent, transparent 80px,
            rgba(255,255,255,0.02) 80px, rgba(255,255,255,0.02) 81px
          )`,
          pointerEvents: 'none',
        }} />

        <div style={{ maxWidth: '900px', margin: '0 auto',
          position: 'relative', zIndex: 1 }}>

          <div style={{ display: 'flex', alignItems: 'center',
            justifyContent: 'center', gap: '28px',
            flexWrap: 'wrap', marginBottom: '28px' }}>

            {/* Thiruvalluvar */}
            <div style={{
              width: '110px', height: '110px', borderRadius: '50%',
              border: '3px solid #d4a853',
              overflow: 'hidden', flexShrink: 0,
              boxShadow: '0 0 0 6px rgba(212,168,83,0.15)',
            }}>
              <img src="/logo.jpg" alt="Thiruvalluvar"
                style={{ width: '100%', height: '100%',
                  objectFit: 'cover', objectPosition: 'top' }}
                onError={(e: any) => {
                  e.target.parentElement.style.background = '#1a4a2e';
                  e.target.style.display = 'none';
                }}
              />
            </div>

            <div style={{ textAlign: 'center' }}>
              <div style={{
                display: 'inline-flex', alignItems: 'center', gap: '7px',
                background: 'rgba(255,255,255,0.12)',
                border: `1px solid ${festivalTheme.accent}55`,
                borderRadius: '999px', padding: '5px 12px',
                marginBottom: '10px', color: festivalTheme.accent,
                fontFamily: 'sans-serif', fontSize: '12px', fontWeight: 700,
                letterSpacing: '0.5px',
              }}>
                <span>{festivalTheme.emoji}</span>
                <span>{festivalTheme.name}</span>
              </div>

              <h1 style={{
                color: '#ffffff', fontSize: 'clamp(28px, 5vw, 52px)',
                fontWeight: '700', lineHeight: '1.1',
                margin: '0 0 8px',
                letterSpacing: '-0.5px',
              }}>
                {settings.shop_name || 'Ayyanar Book Centre'}
              </h1>

              <p style={{
                color: '#d4a853', fontStyle: 'italic',
                fontSize: 'clamp(13px, 2vw, 16px)',
                margin: '0 0 4px',
              }}>
                "{settings.tagline ||
                  'Knowledge is the floor of success'}"
              </p>

              <p style={{
                color: 'rgba(255,255,255,0.5)',
                fontSize: '12px', fontFamily: 'sans-serif',
                letterSpacing: '1px',
              }}>
                DINDIGUL'S MOST TRUSTED BOOKSHOP
              </p>
            </div>
          </div>

          {/* Address bar */}
          <div style={{
            background: 'rgba(255,255,255,0.06)',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '8px', padding: '12px 20px',
            textAlign: 'center', marginBottom: '28px',
          }}>
            <p style={{ color: 'rgba(255,255,255,0.7)',
              fontSize: '13px', fontFamily: 'sans-serif',
              margin: 0 }}>
              <span style={{ color: '#d4a853' }}>&#9679;</span>
              {' '}14, Dudley School Building, AMC Road,
              Dindigul — 624001
              {' '}<span style={{ color: '#d4a853' }}>&#9679;</span>
              {' '}{settings.phone || '+91 9486208869'}
            </p>
          </div>

          {/* CTA Buttons */}
          <div style={{ display: 'flex', gap: '12px',
            justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              onClick={() => navigate('/products')}
              style={{
                background: '#d4a853', color: '#0f2d1a',
                border: 'none', padding: '14px 36px',
                borderRadius: '6px', fontSize: '15px',
                fontWeight: '700', cursor: 'pointer',
                fontFamily: 'sans-serif', letterSpacing: '0.5px',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => {
                (e.target as HTMLButtonElement).style.background =
                  '#e6be6b';
              }}
              onMouseLeave={(e) => {
                (e.target as HTMLButtonElement).style.background =
                  '#d4a853';
              }}>
              Browse Collection
            </button>
            <button
              onClick={() => navigate('/wholesale')}
              style={{
                background: 'transparent',
                color: '#d4a853',
                border: '1.5px solid #d4a853',
                padding: '14px 32px', borderRadius: '6px',
                fontSize: '15px', fontWeight: '600',
                cursor: 'pointer', fontFamily: 'sans-serif',
                letterSpacing: '0.5px', transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => {
                (e.target as HTMLButtonElement).style.background =
                  'rgba(212,168,83,0.1)';
              }}
              onMouseLeave={(e) => {
                (e.target as HTMLButtonElement).style.background =
                  'transparent';
              }}>
              Wholesale Enquiry
            </button>
          </div>
        </div>

        {festivalTheme.snow && (
          <div aria-hidden="true" style={{
            position: 'absolute', inset: 0, zIndex: 2,
            pointerEvents: 'none', overflow: 'hidden',
          }}>
            {[...Array(36)].map((_, i) => (
              <span key={i} className="festival-snowflake" style={{
                left: `${(i * 29) % 100}%`,
                animationDuration: `${7 + (i % 8)}s`,
                animationDelay: `${-(i % 11)}s`,
                fontSize: `${8 + (i % 5) * 2}px`,
                opacity: 0.35 + (i % 5) * 0.12,
              }}>❄</span>
            ))}
          </div>
        )}
      </div>

      {/* ===== IMAGE ADS ===== */}
      {imageAds.length > 0 && (
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: 'clamp(160px, 28vw, 340px)',
            overflow: 'hidden',
            background: '#0f2d1a',
          }}
        >
          {imageAds.map((ad: any, i: number) => (
            <div
              key={ad.id}
              style={{
                position: 'absolute',
                inset: 0,
                opacity: i === adIndex % imageAds.length ? 1 : 0,
                transition: 'opacity 0.8s ease',
                pointerEvents: i === adIndex % imageAds.length ? 'auto' : 'none',
              }}
            >
              <img
                src={ad.media_url}
                alt={ad.title || 'Advertisement'}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                onError={(e: any) => {
                  e.target.style.display = 'none';
                }}
              />
              {(ad.title || ad.content) && (
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: 0,
                    padding: '28px 24px 18px',
                    background:
                      'linear-gradient(to top, rgba(0,0,0,0.65), transparent)',
                  }}
                >
                  {ad.title && (
                    <p style={{ color: '#fff', fontSize: '20px', fontWeight: 700, margin: 0 }}>
                      {ad.title}
                    </p>
                  )}
                  {ad.content && (
                    <p
                      style={{
                        color: 'rgba(255,255,255,0.85)',
                        fontSize: '13px',
                        margin: '4px 0 0',
                        fontFamily: 'sans-serif',
                      }}
                    >
                      {ad.content}
                    </p>
                  )}
                </div>
              )}
            </div>
          ))}

          {imageAds.length > 1 && (
            <div
              style={{
                position: 'absolute',
                bottom: '10px',
                right: '16px',
                display: 'flex',
                gap: '6px',
              }}
            >
              {imageAds.map((_: any, i: number) => (
                <button
                  key={i}
                  onClick={() => setAdIndex(i)}
                  aria-label={`Show ad ${i + 1}`}
                  style={{
                    width: '9px',
                    height: '9px',
                    borderRadius: '50%',
                    border: 'none',
                    padding: 0,
                    cursor: 'pointer',
                    background:
                      i === adIndex % imageAds.length
                        ? '#d4a853'
                        : 'rgba(255,255,255,0.55)',
                  }}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* ===== VIDEO ADS ===== */}
      {videoAds.length > 0 && (
        <div style={{ background: '#f4f1ea', padding: '28px 24px' }}>
          <div
            style={{
              maxWidth: '900px',
              margin: '0 auto',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: '20px',
            }}
          >
            {videoAds.map((ad: any) => (
              <div key={ad.id}>
                {ad.title && (
                  <p
                    style={{
                      fontFamily: 'sans-serif',
                      fontWeight: 700,
                      color: '#1a4a2e',
                      margin: '0 0 8px',
                    }}
                  >
                    {ad.title}
                  </p>
                )}
                <div
                  style={{
                    position: 'relative',
                    paddingBottom: '56.25%',
                    height: 0,
                    borderRadius: '10px',
                    overflow: 'hidden',
                    background: '#000',
                  }}
                >
                  <iframe
                    src={toEmbedUrl(ad.media_url)}
                    title={ad.title || 'Video'}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      border: 'none',
                    }}
                    allow="accelerometer; encrypted-media; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ===== FEATURES BAR ===== */}
      <div style={{
        background: '#1a4a2e',
        borderTop: '1px solid rgba(212,168,83,0.3)',
      }}>
        <div style={{
          maxWidth: '900px', margin: '0 auto',
          padding: '14px 24px',
          display: 'flex', justifyContent: 'center',
          flexWrap: 'wrap', gap: '8px 32px',
        }}>
          {[
            'Free Delivery under 1kg',
            'Worldwide Shipping',
            'Store Pickup — Dindigul',
            'Wholesale for Schools & Colleges',
          ].map((text, i) => (
            <div key={i} style={{
              display: 'flex', alignItems: 'center',
              gap: '8px',
            }}>
              {i > 0 && (
                <span style={{
                  color: 'rgba(212,168,83,0.4)',
                  fontSize: '16px',
                  display: window.innerWidth < 600
                    ? 'none' : 'block',
                }}>|</span>
              )}
              <span style={{
                color: 'rgba(255,255,255,0.8)',
                fontSize: '12px',
                fontFamily: 'sans-serif',
                letterSpacing: '0.5px',
              }}>
                {text}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div style={{ maxWidth: '1200px', margin: '0 auto',
        padding: '48px 24px' }}>

        {/* ===== CATEGORIES ===== */}
        <div style={{ marginBottom: '56px' }}>
          <div style={{
            display: 'flex', justifyContent: 'space-between',
            alignItems: 'baseline', marginBottom: '24px',
            borderBottom: '2px solid #1a4a2e',
            paddingBottom: '12px',
          }}>
            <h2 style={{
              fontSize: '24px', fontWeight: '700',
              color: '#1a1a1a', margin: 0,
            }}>
              Browse by Category
            </h2>
            <button
              onClick={() => navigate('/products')}
              style={{
                color: '#1a4a2e', background: 'none',
                border: 'none', cursor: 'pointer',
                fontSize: '13px', fontFamily: 'sans-serif',
                letterSpacing: '0.5px', fontWeight: '600',
              }}>
              VIEW ALL →
            </button>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns:
              'repeat(auto-fill, minmax(140px, 1fr))',
            gap: '12px',
          }}>
            {CATEGORIES.map((cat) => (
              <button
                key={cat.value}
                onClick={() =>
                  navigate(`/products?category=${cat.value}`)
                }
                style={{
                  background: '#ffffff',
                  border: '1px solid #e8e4df',
                  borderRadius: '10px',
                  padding: '16px 10px',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '8px',
                  transition: 'all 0.2s',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                  position: 'relative',
                  overflow: 'hidden',
                }}
                onMouseEnter={(e) => {
                  const el = e.currentTarget;
                  el.style.borderColor = cat.bg;
                  el.style.transform = 'translateY(-3px)';
                  el.style.boxShadow = `0 6px 16px rgba(0,0,0,0.12)`;
                }}
                onMouseLeave={(e) => {
                  const el = e.currentTarget;
                  el.style.borderColor = '#e8e4df';
                  el.style.transform = 'translateY(0)';
                  el.style.boxShadow = '0 1px 3px rgba(0,0,0,0.04)';
                }}
              >
                {/* Color top stripe */}
                <div style={{
                  position: 'absolute', top: 0, left: 0, right: 0,
                  height: '4px', background: cat.bg,
                }} />

                {/* Icon */}
                <div style={{
                  width: '48px', height: '48px',
                  borderRadius: '12px',
                  background: `${cat.bg}15`,
                  display: 'flex', alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '22px',
                  marginTop: '8px',
                }}>
                  {cat.icon}
                </div>

                <div style={{ textAlign: 'center' }}>
                  <p style={{
                    fontSize: '11px', color: '#1a1a1a',
                    fontFamily: 'sans-serif', fontWeight: '700',
                    margin: '0 0 2px', lineHeight: '1.3',
                  }}>
                    {cat.label}
                  </p>
                  <p style={{
                    fontSize: '10px', color: '#9ca3af',
                    fontFamily: 'sans-serif', margin: 0,
                  }}>
                    {cat.desc}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* ===== FEATURED PRODUCTS ===== */}
        <div style={{ marginBottom: '56px' }}>
          <div style={{
            display: 'flex', justifyContent: 'space-between',
            alignItems: 'baseline', marginBottom: '24px',
            borderBottom: '2px solid #1a4a2e',
            paddingBottom: '12px',
          }}>
            <h2 style={{
              fontSize: '24px', fontWeight: '700',
              color: '#1a1a1a', margin: 0,
            }}>
              Featured Books
            </h2>
            <button
              onClick={() => navigate('/products')}
              style={{
                color: '#1a4a2e', background: 'none',
                border: 'none', cursor: 'pointer',
                fontSize: '13px', fontFamily: 'sans-serif',
                letterSpacing: '0.5px', fontWeight: '600',
              }}>
              VIEW ALL →
            </button>
          </div>

          {loading ? (
            <div style={{
              display: 'grid',
              gridTemplateColumns:
                'repeat(auto-fill, minmax(200px, 1fr))',
              gap: '20px',
            }}>
              {[...Array(4)].map((_, i) => (
                <div key={i} style={{
                  background: '#ffffff',
                  borderRadius: '10px',
                  overflow: 'hidden',
                  border: '1px solid #e8e4df',
                }}>
                  <div style={{
                    height: '200px',
                    background: 'linear-gradient(90deg, #f0ede8 25%, #faf9f7 50%, #f0ede8 75%)',
                    backgroundSize: '200% 100%',
                    animation: 'shimmer 1.5s infinite',
                  }} />
                  <div style={{ padding: '16px' }}>
                    <div style={{
                      height: '12px', background: '#f0ede8',
                      borderRadius: '4px', marginBottom: '8px',
                    }} />
                    <div style={{
                      height: '12px', background: '#f0ede8',
                      borderRadius: '4px', width: '60%',
                    }} />
                  </div>
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px',
              background: '#fff',
              borderRadius: '12px',
              border: '1px solid #e8e4df' }}>
              <div style={{
                width: '60px', height: '80px', margin: '0 auto 16px',
                background: '#1a4a2e', borderRadius: '4px 4px 0 0',
                position: 'relative',
              }}>
                <div style={{
                  position: 'absolute', bottom: '8px',
                  left: '8px', right: '8px',
                  height: '3px', background: '#d4a853',
                  borderRadius: '2px',
                }} />
              </div>
              <p style={{
                color: '#374151', fontSize: '16px',
                fontFamily: 'sans-serif', margin: 0,
              }}>
                Products coming soon!
              </p>
            </div>
          ) : (
            <div style={{
              display: 'grid',
              gridTemplateColumns:
                'repeat(auto-fill, minmax(200px, 1fr))',
              gap: '20px',
            }}>
              {products.slice(0, 8).map((product: any) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>

        {/* ===== WHY US — Editorial Style ===== */}
        <div style={{
          background: '#1a4a2e',
          borderRadius: '12px',
          padding: '40px 32px',
          marginBottom: '48px',
        }}>
          <h2 style={{
            color: '#d4a853', fontSize: '13px',
            letterSpacing: '3px', fontFamily: 'sans-serif',
            textTransform: 'uppercase', margin: '0 0 8px',
          }}>
            WHY CHOOSE US
          </h2>
          <h3 style={{
            color: '#ffffff', fontSize: '26px',
            margin: '0 0 32px', fontWeight: '700',
          }}>
            Dindigul's most trusted book store since years
          </h3>

          <div style={{
            display: 'grid',
            gridTemplateColumns:
              'repeat(auto-fill, minmax(200px, 1fr))',
            gap: '24px',
          }}>
            {[
              { title: 'Free Delivery',
                desc: 'Books under 1kg ship free across India' },
              { title: 'Worldwide Shipping',
                desc: 'International delivery available' },
              { title: 'Store Pickup',
                desc: 'Collect at our Dindigul shop — 9AM to 9PM' },
              { title: 'School Wholesale',
                desc: 'MOU agreements for schools & colleges' },
              { title: 'All Boards',
                desc: 'State Board, CBSE, NCERT & competitive' },
              { title: 'AI Assistant',
                desc: '24/7 chatbot for queries & help' },
            ].map((item) => (
              <div key={item.title} style={{
                borderLeft: '2px solid #d4a853',
                paddingLeft: '16px',
              }}>
                <p style={{
                  color: '#d4a853', fontWeight: '700',
                  fontSize: '14px', margin: '0 0 4px',
                  fontFamily: 'sans-serif',
                }}>
                  {item.title}
                </p>
                <p style={{
                  color: 'rgba(255,255,255,0.65)',
                  fontSize: '13px', margin: 0,
                  fontFamily: 'sans-serif', lineHeight: '1.4',
                }}>
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* ===== WHOLESALE CTA ===== */}
        <div style={{
          border: '2px solid #1a4a2e',
          borderRadius: '12px',
          padding: '32px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '20px',
          marginBottom: '48px',
        }}>
          <div>
            <p style={{
              color: '#1a4a2e', fontSize: '13px',
              letterSpacing: '2px', fontFamily: 'sans-serif',
              margin: '0 0 6px', textTransform: 'uppercase',
            }}>
              FOR SCHOOLS & COLLEGES
            </p>
            <h3 style={{
              color: '#1a1a1a', fontSize: '22px',
              margin: 0, fontWeight: '700',
            }}>
              Wholesale & Bulk Orders Available
            </h3>
            <p style={{
              color: '#6b7280', fontSize: '14px',
              fontFamily: 'sans-serif', margin: '6px 0 0',
            }}>
              Special pricing · MOU agreements · Dedicated support
            </p>
          </div>
          <button
            onClick={() => navigate('/wholesale')}
            style={{
              background: '#1a4a2e', color: '#ffffff',
              border: 'none', padding: '14px 28px',
              borderRadius: '6px', fontSize: '14px',
              fontWeight: '700', cursor: 'pointer',
              fontFamily: 'sans-serif', letterSpacing: '0.5px',
              flexShrink: 0,
            }}>
            Enquire Now →
          </button>
        </div>
      </div>

      {/* ===== FOOTER ===== */}
      <footer style={{
        background: '#0f2d1a',
        borderTop: '1px solid rgba(212,168,83,0.2)',
        padding: '48px 24px 24px',
      }}>
        <div style={{
          maxWidth: '1200px', margin: '0 auto',
        }}>
          <div style={{
            display: 'grid',
            gridTemplateColumns:
              'repeat(auto-fill, minmax(200px, 1fr))',
            gap: '32px', marginBottom: '40px',
          }}>

            {/* Brand */}
            <div>
              <div style={{
                display: 'flex', alignItems: 'center',
                gap: '10px', marginBottom: '12px',
              }}>
                <div style={{
                  width: '36px', height: '36px',
                  borderRadius: '50%',
                  border: '2px solid #d4a853',
                  overflow: 'hidden',
                }}>
                  <img src="/logo.jpg" alt="Logo"
                    style={{ width: '100%', height: '100%',
                      objectFit: 'cover', objectPosition: 'top' }}
                    onError={(e: any) => {
                      e.target.style.display = 'none';
                    }}
                  />
                </div>
                <span style={{
                  color: '#ffffff', fontWeight: '700',
                  fontSize: '14px',
                }}>
                  {settings.shop_name || 'Ayyanar Book Centre'}
                </span>
              </div>
              <p style={{
                color: 'rgba(255,255,255,0.45)',
                fontSize: '12px', fontFamily: 'sans-serif',
                lineHeight: '1.6', margin: 0,
              }}>
                {settings.shop_address ||
                  '14, Dudley School Building, AMC Road, Dindigul'}
              </p>
            </div>

            {/* Contact */}
            <div>
              <p style={{
                color: '#d4a853', fontSize: '11px',
                letterSpacing: '2px', fontFamily: 'sans-serif',
                textTransform: 'uppercase', margin: '0 0 12px',
              }}>
                Contact
              </p>
              <div style={{ display: 'flex', flexDirection: 'column',
                gap: '6px' }}>
                {[
                  settings.phone || '+91 9486208869',
                  settings.email ||
                    'ayyanarbookcentredgl1@gmail.com',
                  settings.instagram || '@ayyanarbookcentre',
                  settings.working_hours ||
                    'Mon–Sat: 9AM–9PM',
                ].map((item, i) => (
                  <p key={i} style={{
                    color: 'rgba(255,255,255,0.55)',
                    fontSize: '12px', fontFamily: 'sans-serif',
                    margin: 0,
                  }}>
                    {item}
                  </p>
                ))}
              </div>
            </div>

            {/* Links */}
            <div>
              <p style={{
                color: '#d4a853', fontSize: '11px',
                letterSpacing: '2px', fontFamily: 'sans-serif',
                textTransform: 'uppercase', margin: '0 0 12px',
              }}>
                Quick Links
              </p>
              <div style={{ display: 'flex',
                flexDirection: 'column', gap: '6px' }}>
                {[
                  { label: 'Products', path: '/products' },
                  { label: 'Wholesale', path: '/wholesale' },
                  { label: 'Track Order', path: '/orders' },
                  { label: 'My Orders', path: '/my-orders' },
                  { label: 'Terms & Conditions',
                    path: '/terms' },
                ].map((link) => (
                  <button
                    key={link.path}
                    onClick={() => navigate(link.path)}
                    style={{
                      color: 'rgba(255,255,255,0.55)',
                      background: 'none', border: 'none',
                      cursor: 'pointer', fontSize: '12px',
                      fontFamily: 'sans-serif',
                      textAlign: 'left', padding: 0,
                      transition: 'color 0.2s',
                    }}
                    onMouseEnter={(e) => {
                      (e.target as HTMLButtonElement).style.color =
                        '#d4a853';
                    }}
                    onMouseLeave={(e) => {
                      (e.target as HTMLButtonElement).style.color =
                        'rgba(255,255,255,0.55)';
                    }}>
                    {link.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Delivery */}
            <div>
              <p style={{
                color: '#d4a853', fontSize: '11px',
                letterSpacing: '2px', fontFamily: 'sans-serif',
                textTransform: 'uppercase', margin: '0 0 12px',
              }}>
                Delivery
              </p>
              <div style={{ display: 'flex',
                flexDirection: 'column', gap: '6px' }}>
                {[
                  'Under 1kg — FREE',
                  'Tamil Nadu — Rs.80',
                  'Other States — Rs.150',
                  'International — Rs.800+',
                ].map((item) => (
                  <p key={item} style={{
                    color: 'rgba(255,255,255,0.55)',
                    fontSize: '12px', fontFamily: 'sans-serif',
                    margin: 0,
                  }}>
                    {item}
                  </p>
                ))}
                <button
                  onClick={() => navigate('/terms')}
                  style={{
                    color: '#d4a853', background: 'none',
                    border: 'none', cursor: 'pointer',
                    fontSize: '12px', fontFamily: 'sans-serif',
                    textAlign: 'left', padding: 0,
                    marginTop: '4px',
                  }}>
                  Full policy →
                </button>
              </div>
            </div>
          </div>

          {/* Bottom bar */}
          <div style={{
            borderTop: '1px solid rgba(255,255,255,0.08)',
            paddingTop: '20px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap', gap: '8px',
          }}>
            <p style={{
              color: 'rgba(255,255,255,0.3)',
              fontSize: '11px', fontFamily: 'sans-serif',
              margin: 0,
            }}>
              © 2025 {settings.shop_name ||
                'Ayyanar Book Centre'}. All rights reserved.
            </p>
            <p style={{
              color: '#d4a853', fontSize: '11px',
              fontStyle: 'italic', margin: 0,
              opacity: 0.7,
            }}>
              "{settings.tagline ||
                'Knowledge is the floor of success'}"
            </p>
          </div>
        </div>
      </footer>

      <style>{`
        .festival-snowflake {
          position: absolute;
          top: -30px;
          color: #ffffff;
          user-select: none;
          animation-name: festivalSnowFall;
          animation-timing-function: linear;
          animation-iteration-count: infinite;
        }
        @keyframes festivalSnowFall {
          0% { transform: translateY(-30px) translateX(0) rotate(0deg); }
          50% { transform: translateY(45vh) translateX(18px) rotate(180deg); }
          100% { transform: translateY(110vh) translateX(-12px) rotate(360deg); }
        }
        @media (prefers-reduced-motion: reduce) {
          .festival-snowflake { animation: none; display: none; }
        }
        @keyframes shimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
      `}</style>
    </div>
  );
};

export default Home;