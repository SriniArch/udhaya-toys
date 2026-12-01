import { ADD_PRODUCT } from '@/constants/routes';
import { displayActionMessage, displayMoney } from '@/helpers/utils';
import { useDocumentTitle } from '@/hooks';
import { archiveAdminProduct, fetchAdminProducts, updateAdminProduct } from '@/services/api';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../AdminLayout';

const AdminProductsPage = () => {
  useDocumentTitle('Products | Udhaya Toys Admin');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const loadProducts = async () => {
    setLoading(true);
    try {
      const res = await fetchAdminProducts({ search });
      setProducts(res.products || []);
    } catch (err) {
      displayActionMessage(err.message || 'Failed to load products.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const handleArchiveToggle = async (product) => {
    try {
      if (product.isArchived) {
        await updateAdminProduct(product.id, { isArchived: false });
        displayActionMessage('Product restored.', 'success');
      } else {
        await archiveAdminProduct(product.id);
        displayActionMessage('Product archived.', 'info');
      }
      loadProducts();
    } catch (err) {
      displayActionMessage(err.message || 'Could not update product.', 'error');
    }
  };

  return (
    <AdminLayout>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.2rem', flexWrap: 'wrap', gap: '1.2rem' }}>
        <h1 style={{ fontSize: '3.6rem', margin: 0 }}>Products &amp; Inventory</h1>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadProducts();
            }}
            style={{ display: 'flex', gap: '0.8rem' }}
          >
            <input
              type="text"
              placeholder="Search name or SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ padding: '0.8rem 1.2rem', borderRadius: '10px', border: '1px solid #e4d7c5', fontSize: '1.35rem' }}
            />
            <button type="submit" className="button button-border button-border-gray button-small">Search</button>
          </form>
          <Link to={ADD_PRODUCT} className="button button-earthy button-small">
            + Add Wooden Toy
          </Link>
        </div>
      </div>

      <div className="wood-table-wrap">
        <table>
          <thead>
            <tr>
              <th>Toy</th>
              <th>SKU</th>
              <th>Category</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: '3rem' }}>Loading products...</td></tr>
            ) : products.length === 0 ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: '3rem' }}>No products found.</td></tr>
            ) : products.map((p) => (
              <tr key={p.id} style={{ opacity: p.isArchived ? 0.6 : 1 }}>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1.2rem' }}>
                    <img
                      src={p.image}
                      alt={p.name}
                      style={{ width: '4.6rem', height: '4.6rem', borderRadius: '8px', objectFit: 'cover', background: '#fbf7f0' }}
                    />
                    <div>
                      <strong>{p.name}</strong>
                      <div style={{ fontSize: '1.2rem', color: '#877567' }}>{p.ageLabel}</div>
                    </div>
                  </div>
                </td>
                <td><code>{p.sku}</code></td>
                <td>{p.categoryName}</td>
                <td><strong>{displayMoney(p.pricePaise)}</strong></td>
                <td>
                  <span style={{ fontWeight: 700, color: p.stockQuantity <= 5 ? '#b94a3e' : '#3b281b' }}>
                    {p.stockQuantity}
                  </span>
                </td>
                <td>
                  <span className={`wood-status-badge ${p.isArchived ? 'status-CANCELLED' : 'status-CONFIRMED'}`}>
                    {p.isArchived ? 'Archived' : 'Active'}
                  </span>
                </td>
                <td>
                  <div style={{ display: 'flex', gap: '0.8rem' }}>
                    <Link
                      to={`/admin/products/${p.id}/edit`}
                      className="button button-border button-border-gray button-small"
                    >
                      Edit
                    </Link>
                    <button
                      type="button"
                      className="button button-border button-border-gray button-small"
                      onClick={() => handleArchiveToggle(p)}
                    >
                      {p.isArchived ? 'Restore' : 'Archive'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  );
};

export default AdminProductsPage;
