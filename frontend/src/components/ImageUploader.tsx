import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import axios from 'axios';

const API = 'https://ayyanar-book-centre-1.onrender.com';

interface Props {
  images: string[];
  onChange: (images: string[]) => void;
  folder?: string;
  max?: number;
  label?: string;
}

const ImageUploader = ({
  images, onChange, folder = 'products', max = 5, label = 'Photos',
}: Props) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handleFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    const room = max - images.length;
    if (room <= 0) {
      setError(`Maximum ${max} photo(s) allowed`);
      return;
    }

    setUploading(true);
    setError('');
    const token = localStorage.getItem('token');
    const uploaded: string[] = [];

    for (const file of files.slice(0, room)) {
      try {
        const fd = new FormData();
        fd.append('file', file);
        const res = await axios.post(`${API}/uploads/image`, fd, {
          params: { folder },
          headers: { Authorization: `Bearer ${token}` },
          timeout: 60000,
        });
        uploaded.push(res.data.url);
      } catch (err: any) {
        setError(err.response?.data?.detail || 'Upload failed');
      }
    }

    if (uploaded.length > 0) onChange([...images, ...uploaded]);
    setUploading(false);
  };

  const remove = (i: number) => onChange(images.filter((_, idx) => idx !== i));

  const move = (i: number, dir: number) => {
    const j = i + dir;
    if (j < 0 || j >= images.length) return;
    const copy = [...images];
    [copy[i], copy[j]] = [copy[j], copy[i]];
    onChange(copy);
  };

  return (
    <div>
      <p className="text-sm font-medium text-gray-700 mb-1">{label}</p>

      <div className="flex flex-wrap gap-3 mb-2">
        {images.map((url, i) => (
          <div key={url + i} className="relative w-24">
            <img src={url} alt="" className="w-24 h-24 object-cover rounded-lg border" />
            {i === 0 && (
              <span className="absolute top-1 left-1 text-white text-xs px-1.5 py-0.5 rounded"
                style={{ background: '#1a4a2e' }}>Main</span>
            )}
            <button type="button" onClick={() => remove(i)}
              className="absolute top-1 right-1 bg-white border rounded-full w-5 h-5 text-xs text-red-500">
              ×
            </button>
            <div className="flex justify-between mt-1">
              <button type="button" onClick={() => move(i, -1)} disabled={i === 0}
                className="text-xs px-2 border rounded disabled:opacity-30">←</button>
              <button type="button" onClick={() => move(i, 1)} disabled={i === images.length - 1}
                className="text-xs px-2 border rounded disabled:opacity-30">→</button>
            </div>
          </div>
        ))}

        {images.length < max && (
          <button type="button" onClick={() => inputRef.current?.click()} disabled={uploading}
            className="w-24 h-24 border-2 border-dashed rounded-lg text-xs text-gray-500 hover:bg-green-50 disabled:opacity-50"
            style={{ borderColor: '#86efac' }}>
            {uploading ? 'Uploading...' : '+ Add photo'}
          </button>
        )}
      </div>

      <input ref={inputRef} type="file" accept="image/*" multiple={max > 1}
        onChange={handleFiles} className="hidden" />

      <p className="text-xs text-gray-400">
        Choose from your laptop or phone. Up to {max} photo(s). The first photo is the main one.
      </p>
      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    </div>
  );
};

export default ImageUploader;