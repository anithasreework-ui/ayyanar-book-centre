import { useRef, useState } from 'react';

interface Props {
  images: string[];
  alt?: string;
}

const ImageGallery = ({ images, alt = '' }: Props) => {
  const [index, setIndex] = useState(0);
  const touchX = useRef<number | null>(null);

  if (images.length === 0) {
    return (
      <div className="w-full aspect-square rounded-2xl bg-gray-100 flex items-center justify-center text-6xl">
        📚
      </div>
    );
  }

  const current = Math.min(index, images.length - 1);
  const go = (d: number) =>
    setIndex((i) => (i + d + images.length) % images.length);

  return (
    <div>
      <div
        className="relative w-full aspect-square bg-white rounded-2xl border border-gray-100 overflow-hidden"
        onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => {
          if (touchX.current === null) return;
          const diff = e.changedTouches[0].clientX - touchX.current;
          if (Math.abs(diff) > 40) go(diff < 0 ? 1 : -1);
          touchX.current = null;
        }}
      >
        <img src={images[current]} alt={alt} className="w-full h-full object-contain" />

        {images.length > 1 && (
          <>
            <button onClick={() => go(-1)} aria-label="Previous photo"
              className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/90 rounded-full w-9 h-9 shadow">
              ‹
            </button>
            <button onClick={() => go(1)} aria-label="Next photo"
              className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/90 rounded-full w-9 h-9 shadow">
              ›
            </button>
            <div className="absolute bottom-2 left-0 right-0 flex justify-center gap-1.5">
              {images.map((_, i) => (
                <span key={i} className="w-2 h-2 rounded-full"
                  style={{ background: i === current ? '#d4a853' : 'rgba(0,0,0,0.25)' }} />
              ))}
            </div>
          </>
        )}
      </div>

      {images.length > 1 && (
        <div className="flex gap-2 mt-3 overflow-x-auto">
          {images.map((url, i) => (
            <button key={url + i} onClick={() => setIndex(i)}
              className="flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2"
              style={{ borderColor: i === current ? '#1a4a2e' : '#e5e7eb' }}>
              <img src={url} alt="" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default ImageGallery;