'use client';

import { useEffect, useState } from 'react';
import { inrFromPaise } from '@/lib/utils';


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
};

type Customer = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
};

type Order = {
  id: string;
  status: string;
  total_paise: number;
  created_at: string;
};

type Tab = 'products' | 'customers' | 'orders';
export default function WorkspaceManager({ initialTab = 'products' }: { initialTab?: Tab }) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);

  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('0');
  const [description, setDescription] = useState('');
  const [sku, setSku] = useState('');
  const [category, setCategory] = useState('');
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

  function startEditing(p: Product) {
    setEditingProduct(p);
    setEditName(p.name);
    setEditPrice((p.price_paise / 100).toFixed(2));
    setEditStock(String(p.stock_quantity ?? 0));
    setEditDescription(p.description ?? '');
    setEditSku(p.sku ?? '');
    setEditCategory(p.category ?? '');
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
          category: editCategory || null
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Update failed');

      setEditingProduct(null);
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
            if (await send('/api/products', {
              name,
              price_paise: Math.round(Number(price) * 100),
              stock_quantity: Number(stock),
              description,
              sku: sku || null,
              category: category || null
            })) {
              setName('');
              setPrice('');
              setStock('0');
              setDescription('');
              setSku('');
              setCategory('');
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

          <div className="tablewrap" style={{ marginTop: 20 }}>
            <table>
              <thead>
                <tr>
                  <th>ORDER</th><th>STATUS</th><th>TOTAL</th><th>DATE</th>
                </tr>
              </thead>
              <tbody>
                {orders.map(o => (
                  <tr key={o.id}>
  <td>{o.id.slice(0, 8)}</td>
  <td>{o.status}</td>
  <td>{inrFromPaise(o.total_paise)}</td>
  <td>{new Date(o.created_at).toLocaleDateString('en-IN')}</td>
  <td>
    {o.status === 'pending' && (
      <>
        <button className="btn" disabled={busy}
          onClick={() => changeOrderStatus(o.id, 'confirm')}>Confirm</button>
        {' '}
        <button className="btn" disabled={busy}
          onClick={() => changeOrderStatus(o.id, 'cancel')}>Cancel</button>
      </>
    )}
    {o.status === 'confirmed' && (
      <>
        <button className="btn" disabled={busy}
          onClick={() => changeOrderStatus(o.id, 'fulfil')}>Fulfil</button>
        {' '}
        <button className="btn" disabled={busy}
          onClick={() => changeOrderStatus(o.id, 'cancel')}>Cancel</button>
      </>
    )}
  </td>
</tr>
                ))}
              </tbody>
            </table>
            {orders.length === 0 && (
              <div className="empty">No orders yet.</div>
            )}
          </div>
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
