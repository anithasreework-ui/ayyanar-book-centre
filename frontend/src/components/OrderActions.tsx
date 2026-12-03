import { useState } from 'react';
import axios from 'axios';

const API = 'https://ayyanar-book-centre-1.onrender.com';
const EDITABLE = ['pending'];
const CANCELLABLE = ['pending', 'confirmed'];

interface Props {
  order: any;
  onChanged: () => void;
}

const OrderActions = ({ order, onChanged }: Props) => {
  const status = String(order.status || '').toLowerCase();
  const canEdit = EDITABLE.includes(status);
  const canCancel = CANCELLABLE.includes(status);

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    delivery_address: order.delivery_address || '',
    pincode: order.pincode || '',
    phone: order.phone || '',
    alt_phone: order.alt_phone || '',
  });

  const headers = {
    Authorization: `Bearer ${localStorage.getItem('token')}`,
  };

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      await axios.put(
        `${API}/order-changes/${order.id}/details`,
        form,
        { headers }
      );
      setEditing(false);
      onChanged();
      alert('✅ Order details updated!');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  const cancel = async () => {
    if (!window.confirm(
      `Cancel order #${order.id}? This cannot be undone.`
    )) return;
    try {
      const res = await axios.post(
        `${API}/order-changes/${order.id}/cancel`,
        {},
        { headers }
      );
      alert(
        res.data.refund_needed
          ? 'Order cancelled. Your refund will be processed by our team. Call +91 9486208869 for help.'
          : 'Order cancelled.'
      );
      onChanged();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Cancel failed');
    }
  };

  if (!canEdit && !canCancel) {
    return (
      <p className="text-xs text-gray-400 mt-2">
        This order can no longer be changed or cancelled. Need help? Call +91 9486208869.
      </p>
    );
  }

  return (
    <div className="mt-3">
      {!editing && (
        <div className="flex gap-2 flex-wrap">
          {canEdit && (
            <button
              onClick={() => setEditing(true)}
              className="text-xs font-medium border px-3 py-1.5 rounded-lg"
              style={{ borderColor: '#1a4a2e', color: '#1a4a2e' }}
            >
              ✏️ Edit address / phone
            </button>
          )}
          {canCancel && (
            <button
              onClick={cancel}
              className="text-xs font-medium border border-red-200 text-red-500 px-3 py-1.5 rounded-lg hover:bg-red-50"
            >
              Cancel order
            </button>
          )}
        </div>
      )}

      {!editing && canEdit && (
        <p className="text-xs text-gray-400 mt-2">
          You can edit details until we confirm your order.
        </p>
      )}

      {editing && (
        <div className="bg-gray-50 rounded-xl p-3 space-y-2 mt-2">
          {order.delivery_type !== 'store_pickup' && (
            <>
              <textarea
                value={form.delivery_address}
                onChange={(e) => setForm({ ...form, delivery_address: e.target.value })}
                rows={3}
                placeholder="Full delivery address"
                className="w-full border rounded-lg px-3 py-2 text-sm"
              />
              <input
                value={form.pincode}
                onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                placeholder="Pincode"
                className="w-full border rounded-lg px-3 py-2 text-sm"
              />
            </>
          )}
          <input
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder="Phone number"
            className="w-full border rounded-lg px-3 py-2 text-sm"
          />
          <input
            value={form.alt_phone}
            onChange={(e) => setForm({ ...form, alt_phone: e.target.value })}
            placeholder="Alternate phone (optional)"
            className="w-full border rounded-lg px-3 py-2 text-sm"
          />
          {error && <p className="text-xs text-red-500">{error}</p>}
          <div className="flex gap-2">
            <button
              onClick={save}
              disabled={saving}
              className="text-white text-sm px-4 py-1.5 rounded-lg disabled:opacity-50"
              style={{ background: '#1a4a2e' }}
            >
              {saving ? 'Saving...' : 'Save changes'}
            </button>
            <button
              onClick={() => { setEditing(false); setError(''); }}
              className="text-sm px-4 py-1.5 rounded-lg border"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrderActions;