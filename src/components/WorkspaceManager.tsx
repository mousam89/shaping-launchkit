'use client';

import { useEffect, useState } from 'react';
import { inrFromPaise } from '@/lib/utils';
import { createClient as createSupabaseBrowserClient } from '@/lib/supabase/client';


type RazorpayResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

type RazorpayOptions = {
  key: string;
  amount: number;
  currency: string;
  name: string;
  order_id: string;
  handler: (response: RazorpayResponse) => void | Promise<void>;
  modal?: { ondismiss?: () => void };
};

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => { open: () => void };
  }
}
type Product = {
  id: string;
  name: string;
  sku: string | null;
  price_paise: number;
  stock_quantity: number;
  description: string | null;
  category: string | null;
  image_path: string | null;
};

type Customer = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
};

type OrderItem = {
  id: string;
  product_name: string;
  quantity: number;
  unit_price_paise: number;
  line_total_paise: number;
};

type Order = {
  id: string;
  status: string;
  total_paise: number;
  created_at: string;
  customer_id?: string | null;
  order_items?: OrderItem[];
  payment_status?: string;
};

type Tab = 'products' | 'customers' | 'orders';
export default function WorkspaceManager({ initialTab = 'products' }: { initialTab?: Tab }) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('0');
  const [description, setDescription] = useState('');
  const [sku, setSku] = useState('');
  const [category, setCategory] = useState('');
  const [addImageFile, setAddImageFile] = useState<File | null>(null);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [customerId, setCustomerId] = useState('');

  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editName, setEditName] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editStock, setEditStock] = useState('0');
  const [editDescription, setEditDescription] = useState('');
  const [editSku, setEditSku] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editImageFile, setEditImageFile] = useState<File | null>(null);

  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function load() {
    const [p, c, o] = await Promise.all([
      fetch('/api/products'),
      fetch('/api/customers'),
      fetch('/api/orders')
    ]);

    const [pd, cd, od] = await Promise.all([
      p.json(), c.json(), o.json()
    ]);

    if (p.ok) setProducts(pd.data ?? []);
    if (c.ok) setCustomers(cd.data ?? []);
    if (o.ok) setOrders(od.data ?? []);
  }

  useEffect(() => {
    load().catch(() => setMessage('Could not load workspace data.'));
  }, []);

async function startRazorpayCheckout(orderId: string) {
  setBusy(true);
  setMessage('Preparing secure payment...');

  try {
    const scriptLoaded = await new Promise<boolean>((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }

      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

    if (!scriptLoaded || !window.Razorpay) {
      throw new Error('Could not load Razorpay Checkout.');
    }

    const response = await fetch('/api/payments/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ order_id: orderId }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error ?? 'Could not prepare payment.');
    }

    const checkout = new window.Razorpay({
      key: data.key_id,
      amount: data.amount,
      currency: data.currency,
      name: 'SHAPING',
      order_id: data.razorpay_order_id,
      handler: async (payment) => {
        setBusy(true);
        setMessage('Verifying payment...');

        try {
          const verifyResponse = await fetch('/api/payments/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payment),
          });

          const result = await verifyResponse.json();

          if (!verifyResponse.ok) {
            throw new Error(result.error ?? 'Payment verification failed.');
          }

          setMessage('Payment successful. Order confirmed.');
          await load();
        } catch (error) {
          setMessage(
            error instanceof Error ? error.message : 'Payment verification failed.'
          );
        } finally {
          setBusy(false);
        }
      },
      modal: {
        ondismiss: () => {
          setBusy(false);
          setMessage('Payment window closed. Order remains pending.');
        },
      },
    });

    checkout.open();
  } catch (error) {
    setMessage(
      error instanceof Error ? error.message : 'Could not start payment.'
    );
    setBusy(false);
  }
}
  async function uploadProductImage(file: File): Promise<string> {
    const types: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp'
    };

    const extension = types[file.type];
    if (!extension) throw new Error('Choose JPG, PNG, or WebP.');
    if (file.size > 5 * 1024 * 1024) {
      throw new Error('Image must be 5 MB or smaller.');
    }

    const supabase = createSupabaseBrowserClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) throw new Error('Please sign in again.');

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('business_id')
      .eq('id', user.id)
      .single();

    if (profileError || !profile?.business_id) {
      throw new Error('Workspace not found.');
    }

    const path = `${profile.business_id}/${crypto.randomUUID()}.${extension}`;
    const { error } = await supabase.storage
      .from('product-images')
      .upload(path, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: file.type
      });

    if (error) throw new Error(error.message);
    return path;
  }

  async function send(path: string, body: unknown) {
    setBusy(true);
    setMessage('');

    try {
      const res = await fetch(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Request failed');

      setMessage('Saved successfully.');
      await load();
      return data;
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Request failed.');
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function changeOrderStatus(
    orderId: string,
    action: 'confirm' | 'fulfil' | 'cancel'
  ) {
    await send('/api/orders/status', {
      order_id: orderId,
      action
    });
  }

  function productImageUrl(path: string | null) {
    if (!path) return null;

    return createSupabaseBrowserClient()
      .storage
      .from('product-images')
      .getPublicUrl(path).data.publicUrl;
  }

  function startEditing(p: Product) {
    setEditingProduct(p);
    setEditName(p.name);
    setEditPrice((p.price_paise / 100).toFixed(2));
    setEditStock(String(p.stock_quantity ?? 0));
    setEditDescription(p.description ?? '');
    setEditSku(p.sku ?? '');
    setEditCategory(p.category ?? '');
    setEditImageFile(null);
    setMessage('');
  }

  async function saveProduct() {
    if (!editingProduct) return;

    const amount = Number(editPrice);
    if (!editName.trim() || !Number.isFinite(amount) || amount < 0) {
      setMessage('Enter a valid product name and price.');
      return;
    }

    setBusy(true);
    setMessage('');

    try {
      const imagePath = editImageFile
        ? await uploadProductImage(editImageFile)
        : undefined;

      const res = await fetch('/api/products', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingProduct.id,
          name: editName,
          price_paise: Math.round(amount * 100),
          stock_quantity: Number(editStock),
          description: editDescription,
          sku: editSku || null,
          category: editCategory || null,
          image_path: imagePath
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Update failed');

      setEditingProduct(null);
      setEditImageFile(null);
      setMessage('Product updated successfully.');
      await load();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Update failed.');
    } finally {
      setBusy(false);
    }
  }

  async function deleteProduct(p: Product) {
    if (!window.confirm(`Delete "${p.name}"? This cannot be undone.`)) {
      return;
    }

    setBusy(true);
    setMessage('');

    try {
      const res = await fetch('/api/products', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: p.id })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Delete failed');

      setMessage('Product deleted successfully.');
      if (editingProduct?.id === p.id) setEditingProduct(null);
      await load();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Delete failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="section" style={{ paddingTop: 24 }}>
      <div className="row" style={{ flexWrap: 'wrap', marginBottom: 16 }}>
        <div>
          <div className="eyebrow">BUSINESS OPERATIONS</div>
          <h2 style={{ fontSize: 25 }}>Manage your workspace</h2>
        </div>
      </div>

      <div className="actions" style={{ marginBottom: 20 }}>
        {(['products', 'customers', 'orders'] as Tab[]).map(t => (
          <button
            key={t}
            type="button"
            className={`btn ${tab === t ? '' : 'secondary'}`}
            onClick={() => setTab(t)}
            style={{ textTransform: 'capitalize' }}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'products' && (
        <div className="card">
          <h3>Add a product</h3>

          <form onSubmit={async e => {
            e.preventDefault();
            try {
              const imagePath = addImageFile
                ? await uploadProductImage(addImageFile)
                : null;

              if (await send('/api/products', {
                name,
                price_paise: Math.round(Number(price) * 100),
                stock_quantity: Number(stock),
                description,
                sku: sku || null,
                category: category || null,
                image_path: imagePath
              })) {
                setName('');
                setPrice('');
                setStock('0');
                setDescription('');
                setSku('');
                setCategory('');
                setAddImageFile(null);
              }
            } catch (error) {
              setMessage(error instanceof Error ? error.message : 'Image upload failed.');
            }
          }}>
            <div className="field">
              <label>Product name</label>
              <input required value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Example: Handmade candle" />
            </div>

            <div className="field">
              <label>Price (₹)</label>
              <input required type="number" min="0" step="0.01"
                value={price}
                onChange={e => setPrice(e.target.value)}
                placeholder="299.00" />
            </div>
<div className="field">
  <label>Category (optional)</label>
  <input
    value={category}
    onChange={e => setCategory(e.target.value)}
    placeholder="Example: Clothing, Food, Beauty"
  />
</div>

<div className="field">
  <label>SKU (optional)</label>
  <input
    value={sku}
    onChange={e => setSku(e.target.value)}
    placeholder="Example: CANDLE-001"
  />
</div>

<div className="field">
  <label>Description (optional)</label>
  <textarea
    value={description}
    onChange={e => setDescription(e.target.value)}
    placeholder="Describe your product"
  />
</div>

<div className="field">
  <label>Stock quantity</label>
  <input required type="number" min="0" step="1"
    value={stock}
    onChange={e => setStock(e.target.value)}
    placeholder="10" />
</div>


            <div className="field">
              <label>Product image (optional, JPG/PNG/WebP, max 5 MB)</label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={e => setAddImageFile(e.target.files?.[0] ?? null)}
              />
              {addImageFile && <p>{addImageFile.name}</p>}
            </div>

            <button className="btn" disabled={busy}>Add product</button>
          </form>

          {editingProduct && (
            <div className="card" style={{ marginTop: 20 }}>
              <h3>Edit product</h3>

              <div className="field">
                <label>Product name</label>
                <input value={editName}
                  onChange={e => setEditName(e.target.value)} />
              </div>

              <div className="field">
                <label>Price (₹)</label>
                <input type="number" min="0" step="0.01"
                  value={editPrice}
                  onChange={e => setEditPrice(e.target.value)} />
              </div>

              <div className="field">
                <label>Description</label>
                <div className="field">
  <label>Stock quantity</label>
  <input
    type="number"
    min="0"
    step="1"
    value={editStock}
    onChange={e => setEditStock(e.target.value)}
  />
</div> 
              <textarea value={editDescription}
                  onChange={e => setEditDescription(e.target.value)} />
              </div>

              <div className="field">
                <label>Category</label>
                <input
                  value={editCategory}
                  onChange={e => setEditCategory(e.target.value)}
                  placeholder="Example: Clothing, Food, Beauty"
                />
              </div>

              <div className="field">
                <label>SKU</label>
                <input value={editSku}
                  onChange={e => setEditSku(e.target.value)} />
              </div>

              <div className="field">
                <label>Change product image (optional, JPG/PNG/WebP, max 5 MB)</label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={e => setEditImageFile(e.target.files?.[0] ?? null)}
                />
                {editImageFile && <p>{editImageFile.name}</p>}
              </div>

              <div className="actions">
                <button type="button" className="btn"
                  disabled={busy} onClick={saveProduct}>
                  Save changes
                </button>

                <button type="button" className="btn secondary"
                  disabled={busy}
                  onClick={() => setEditingProduct(null)}>
                  Cancel
                </button>
              </div>
            </div>
          )}

          <div className="tablewrap" style={{ marginTop: 20 }}>
            <table>
              <thead>
                <tr>
                  <th>IMAGE</th>
                  <th>PRODUCT</th>
                  <th>CATEGORY</th>
                  <th>SKU</th>
                  <th>PRICE</th>
                  <th>STOCK</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>

              <tbody>
                {products.map(p => (
                  <tr key={p.id}>
                    <td>
                      {p.image_path ? (
                        <img
                          src={productImageUrl(p.image_path) ?? ''}
                          alt={p.name}
                          width={48}
                          height={48}
                          style={{
                            width: 48,
                            height: 48,
                            objectFit: 'cover',
                            borderRadius: 8
                          }}
                        />
                      ) : (
                        <span style={{ color: '#888' }}>No image</span>
                      )}
                    </td>
                    <td>{p.name}</td>
                    <td>{p.category || '—'}</td>
                    <td>{p.sku || '—'}</td>
                    <td>{inrFromPaise(p.price_paise)}</td>
                    <td>
                      <span style={{
                        color: p.stock_quantity <= 5 ? '#f59e0b' : 'inherit',
                        fontWeight: p.stock_quantity <= 5 ? 600 : 400
                      }}>
                        {p.stock_quantity ?? 0} units
                      </span>
                    </td>
                     <td>
                      <div className="actions">
                        <button className="btn secondary"
                          disabled={busy}
                          onClick={() => startEditing(p)}>
                          Edit
                        </button>

                        <button className="btn secondary"
                          disabled={busy}
                          onClick={() => deleteProduct(p)}>
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {products.length === 0 && (
              <div className="empty">No products yet.</div>
            )}
          </div>
        </div>
      )}

      {tab === 'customers' && (
        <div className="card">
          <h3>Add a customer</h3>

          <form onSubmit={async e => {
            e.preventDefault();
            if (await send('/api/customers', {
              name, email: email || null, phone: phone || null
            })) {
              setName('');
              setEmail('');
              setPhone('');
            }
          }}>
            <div className="field">
              <label>Customer name</label>
              <input required value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Customer name" />
            </div>

            <div className="field">
              <label>Email (optional)</label>
              <input type="email" value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="customer@example.com" />
            </div>

            <div className="field">
              <label>Phone (optional)</label>
              <input value={phone}
                onChange={e => setPhone(e.target.value)}
                placeholder="Phone number" />
            </div>

            <button className="btn" disabled={busy}>Add customer</button>
          </form>

          <div className="tablewrap" style={{ marginTop: 20 }}>
            <table>
              <thead>
                <tr><th>NAME</th><th>EMAIL</th><th>PHONE</th></tr>
              </thead>
              <tbody>
                {customers.map(c => (
                  <tr key={c.id}>
                    <td>{c.name}</td>
                    <td>{c.email ?? '—'}</td>
                    <td>{c.phone ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {customers.length === 0 && (
              <div className="empty">No customers yet.</div>
            )}
          </div>
        </div>
      )}

      {tab === 'orders' && (
        <div className="card">
          <h3>Create an order</h3>

          <form onSubmit={async e => {
            e.preventDefault();
            if (!productId) {
              setMessage('Add a product before creating an order.');
              return;
            }

const result = await send('/api/orders', {
  customer_id: customerId || null,
  items: [{ product_id: productId, quantity: Number(quantity) }]
});

if (result && result.data?.id) {
  setProductId('');
  setCustomerId('');
  setQuantity('1');
  await startRazorpayCheckout(result.data.id);
}          }}>
            <div className="field">
              <label>Product</label>
              <select required value={productId}
                onChange={e => setProductId(e.target.value)}>
                <option value="">Choose product</option>
                {products.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.name} · {inrFromPaise(p.price_paise)}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Customer (optional)</label>
              <select value={customerId}
                onChange={e => setCustomerId(e.target.value)}>
                <option value="">Walk-in / no customer linked</option>
                {customers.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Quantity</label>
              <input type="number" min="1" max="100000" step="1"
                value={quantity}
                onChange={e => setQuantity(e.target.value)} />
            </div>

            <button className="btn" disabled={busy}>Create order</button>
          </form>

          <div className="field" style={{ marginTop: 20 }}>
            <label>Search orders</label>
            <input
              type="text"
              placeholder="Search by order ID..."
              value={orderSearch}
              onChange={e => setOrderSearch(e.target.value)}
            />
          </div>

          <div className="field">
            <label>Filter by status</label>
            <select
              value={orderStatusFilter}
              onChange={e => setOrderStatusFilter(e.target.value)}
            >
              <option value="all">All orders</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="fulfilled">Fulfilled</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <p className="muted">
            Showing {orders.filter(o => {
              const matchesSearch = o.id.toLowerCase().includes(orderSearch.trim().toLowerCase());
              const matchesStatus = orderStatusFilter === 'all' || o.status === orderStatusFilter;
              return matchesSearch && matchesStatus;
            }).length} of {orders.length} orders
          </p>

          <div className="tablewrap" style={{ marginTop: 12 }}>
            <table>
              <thead>
                <tr>
                  <th>ORDER</th>
                  <th>CUSTOMER</th>
                  <th>STATUS</th>
                  <th>TOTAL</th>
                  <th>DATE</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {orders
                  .filter(o => {
                    const matchesSearch = o.id.toLowerCase().includes(orderSearch.trim().toLowerCase());
                    const matchesStatus = orderStatusFilter === 'all' || o.status === orderStatusFilter;
                    return matchesSearch && matchesStatus;
                  })
                  .map(o => {
                    const customer = customers.find(c => c.id === o.customer_id);
                    return (
                      <tr key={o.id}>
                        <td>{o.id.slice(0, 8)}</td>
                        <td>{customer?.name ?? 'Walk-in customer'}</td>
                        <td>
                          <span className="muted">
                            {o.status.charAt(0).toUpperCase() + o.status.slice(1)}
                          </span>
                        </td>
                        <td>{inrFromPaise(o.total_paise)}</td>
                        <td>{new Date(o.created_at).toLocaleDateString('en-IN')}</td>
                        <td>
                          <button type="button" className="btn"
                            onClick={() => setSelectedOrderId(o.id)}>
                            View details
                          </button>
                          {' '}
                          {o.status === 'pending' && (
                            <>
                              <button type="button" className="btn" disabled={busy}
                                onClick={() => changeOrderStatus(o.id, 'confirm')}>Confirm</button>
                              {' '}
                              <button type="button" className="btn" disabled={busy}
                                onClick={() => changeOrderStatus(o.id, 'cancel')}>Cancel</button>
                            </>
                          )}
                          {o.status === 'confirmed' && (
                            <>
                              <button type="button" className="btn" disabled={busy}
                                onClick={() => changeOrderStatus(o.id, 'fulfil')}>Fulfil</button>
                              {' '}
                              <button type="button" className="btn" disabled={busy}
                                onClick={() => changeOrderStatus(o.id, 'cancel')}>Cancel</button>
                            </>
                          )}
                          {['fulfilled', 'cancelled'].includes(o.status) && '—'}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>


            {orders.length === 0 && (
              <div className="empty">No orders yet.</div>
            )}
            {orders.length > 0 && !orders.some(o => {
              const matchesSearch = o.id.toLowerCase().includes(orderSearch.trim().toLowerCase());
              const matchesStatus = orderStatusFilter === 'all' || o.status === orderStatusFilter;
              return matchesSearch && matchesStatus;
            }) && (
              <div className="empty">No matching orders found.</div>
            )}
          </div>

          {orders.filter(o => o.id === selectedOrderId).map(selectedOrder => {
            const selectedCustomer = customers.find(
              customer => customer.id === selectedOrder.customer_id
            );

            return (
              <div
                key={selectedOrder.id}
                className="order-modal-backdrop"
                onClick={() => setSelectedOrderId(null)}
              >
                <section
                  className="order-modal"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="order-modal-title"
                  onClick={event => event.stopPropagation()}
                >
                  <header className="order-modal-header">
                    <div>
                      <span className="order-modal-eyebrow">SHAPING / ORDERS</span>
                      <h2 id="order-modal-title">Order details</h2>
                      <p>{selectedOrder.id}</p>
                    </div>
                    <button
                      type="button"
                      className="order-modal-close"
                      aria-label="Close order details"
                      onClick={() => setSelectedOrderId(null)}
                    >
                      ✕
                    </button>
                  </header>

                  <div className="order-modal-body">
                    <div className="order-detail-summary">
                      <div>
                        <span className="order-detail-label">ORDER STATUS</span>
                        <span className={`order-detail-status status-${selectedOrder.status}`}>
                          {selectedOrder.status}
                        </span>
                      </div>
                      <div>
                        <span className="order-detail-label">PAYMENT STATUS</span>
                        <span className={`order-detail-status payment-${selectedOrder.payment_status ?? 'unknown'}`}>
                          {(selectedOrder.payment_status ?? 'unknown').replaceAll('_', ' ')}
                        </span>
                      </div>
                      <div>
                        <span className="order-detail-label">ORDER DATE</span>
                        <strong>{new Date(selectedOrder.created_at).toLocaleString('en-IN')}</strong>
                      </div>
                    </div>

                    <div className="order-detail-grid">
                      <div className="order-detail-card">
                        <span className="order-detail-label">CUSTOMER INFORMATION</span>
                        <h3>{selectedCustomer?.name ?? 'Walk-in customer'}</h3>
                        <p>{selectedCustomer?.phone ?? 'Phone not provided'}</p>
                        <p>{selectedCustomer?.email ?? 'Email not provided'}</p>
                      </div>

                      <div className="order-detail-card">
                        <span className="order-detail-label">ORDER INFORMATION</span>
                        <h3>{selectedOrder.order_items?.length ?? 0} products</h3>
                        <p>Order ID: {selectedOrder.id.slice(0, 8)}...</p>
                        <p>Currency: Indian Rupee (INR)</p>
                      </div>
                    </div>

                    <div className="order-detail-products">
                      <div className="order-detail-section-heading">
                        <div>
                          <span className="order-detail-label">ORDER BREAKDOWN</span>
                          <h3>Purchased products</h3>
                        </div>
                        <span>{selectedOrder.order_items?.length ?? 0} items</span>
                      </div>

                      <div className="order-detail-table-wrap">
                        <table className="order-detail-table">
                          <thead>
                            <tr>
                              <th>PRODUCT</th>
                              <th>QUANTITY</th>
                              <th>UNIT PRICE</th>
                              <th>LINE TOTAL</th>
                            </tr>
                          </thead>
                          <tbody>
                            {(selectedOrder.order_items ?? []).map(item => (
                              <tr key={item.id}>
                                <td>{item.product_name}</td>
                                <td>{item.quantity}</td>
                                <td>{inrFromPaise(item.unit_price_paise)}</td>
                                <td>{inrFromPaise(item.line_total_paise)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>

                        {(selectedOrder.order_items ?? []).length === 0 && (
                          <p className="order-detail-no-items">No product details available.</p>
                        )}
                      </div>
                    </div>

                    <div className="order-detail-total">
                      <span>GRAND TOTAL</span>
                      <strong>{inrFromPaise(selectedOrder.total_paise)}</strong>
                      <small>Including all items in this order</small>
                    </div>
                  </div>

                  <footer className="order-modal-footer">
                    <span>SHAPING · BUSINESS WORKSPACE</span>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => setSelectedOrderId(null)}
                    >
                      Close details
                    </button>
                  </footer>
                </section>
              </div>
            );
          })}
        </div>
      )}

      {message && <div className="notice" role="status">{message}</div>}

      <p className="muted" style={{ fontSize: 11 }}>
        Products: create, view, edit and delete. Customers and orders:
        create and view only.
      </p>
    </section>
  );
}
