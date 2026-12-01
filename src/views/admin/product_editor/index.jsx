import { ADMIN_PRODUCTS } from '@/constants/routes';
import { displayActionMessage } from '@/helpers/utils';
import { useDocumentTitle } from '@/hooks';
import {
  createAdminProduct,
  deleteAdminProductImage,
  fetchAdminProducts,
  fetchCategories,
  reorderAdminProductImages,
  updateAdminProduct,
  uploadAdminProductImages
} from '@/services/api';
import React, { useEffect, useState } from 'react';
import { Link, useHistory, useParams } from 'react-router-dom';
import AdminLayout from '../AdminLayout';

const AdminProductEditorPage = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  useDocumentTitle(isEdit ? 'Edit Product | Udhaya Toys Admin' : 'New Product | Udhaya Toys Admin');

  const history = useHistory();
  const [categories, setCategories] = useState([]);
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [form, setForm] = useState({
    name: '',
    slug: '',
    sku: '',
    categoryId: '',
    priceRupees: '',
    compareAtPriceRupees: '',
    stockQuantity: '10',
    ageLabel: '2 – 6 Years',
    ageMinMonths: '24',
    ageMaxMonths: '72',
    shortDescription: '',
    description: '',
    learningBenefitsText: '',
    material: 'Handcrafted solid wood with non-toxic water-based finishes',
    dimensions: '',
    weightGrams: '',
    careInstructions: 'Wipe gently with a dry or slightly damp cloth.',
    isFeatured: false,
    isRecommended: false
  });

  useEffect(() => {
    fetchCategories()
      .then((res) => {
        const cats = res.categories || [];
        setCategories(cats);
        if (!isEdit && cats.length > 0) {
          setForm((prev) => ({ ...prev, categoryId: String(cats[0].id) }));
        }
      })
      .catch(() => {});

    if (isEdit) {
      fetchAdminProducts()
        .then((res) => {
          const found = (res.products || []).find((p) => String(p.id) === String(id));
          if (!found) {
            displayActionMessage('Product not found.', 'error');
            history.replace(ADMIN_PRODUCTS);
            return;
          }
          setForm({
            name: found.name || '',
            slug: found.slug || '',
            sku: found.sku || '',
            categoryId: String(found.categoryId || ''),
            priceRupees: String((found.pricePaise || 0) / 100),
            compareAtPriceRupees: found.compareAtPricePaise ? String(found.compareAtPricePaise / 100) : '',
            stockQuantity: String(found.stockQuantity ?? 0),
            ageLabel: found.ageLabel || '',
            ageMinMonths: found.ageMinMonths !== null ? String(found.ageMinMonths) : '',
            ageMaxMonths: found.ageMaxMonths !== null ? String(found.ageMaxMonths) : '',
            shortDescription: found.shortDescription || '',
            description: found.description || '',
            learningBenefitsText: (found.learningBenefits || []).join('\n'),
            material: found.material || '',
            dimensions: found.dimensions || '',
            weightGrams: found.weightGrams !== null ? String(found.weightGrams) : '',
            careInstructions: found.careInstructions || '',
            isFeatured: Boolean(found.isFeatured),
            isRecommended: Boolean(found.isRecommended)
          });
          setImages(found.images || []);
        })
        .catch((err) => displayActionMessage(err.message || 'Failed to load product.', 'error'))
        .finally(() => setLoading(false));
    }
  }, [id, isEdit, history]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        slug: form.slug || undefined,
        sku: form.sku,
        categoryId: Number(form.categoryId),
        pricePaise: Math.round(Number(form.priceRupees || 0) * 100),
        compareAtPricePaise: form.compareAtPriceRupees
          ? Math.round(Number(form.compareAtPriceRupees) * 100)
          : null,
        stockQuantity: Number(form.stockQuantity || 0),
        ageLabel: form.ageLabel,
        ageMinMonths: form.ageMinMonths !== '' ? Number(form.ageMinMonths) : null,
        ageMaxMonths: form.ageMaxMonths !== '' ? Number(form.ageMaxMonths) : null,
        shortDescription: form.shortDescription,
        description: form.description,
        learningBenefits: form.learningBenefitsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        material: form.material,
        dimensions: form.dimensions,
        weightGrams: form.weightGrams !== '' ? Number(form.weightGrams) : null,
        careInstructions: form.careInstructions,
        isFeatured: form.isFeatured,
        isRecommended: form.isRecommended
      };

      if (isEdit) {
        await updateAdminProduct(id, payload);
        displayActionMessage('Product updated.', 'success');
      } else {
        const res = await createAdminProduct(payload);
        displayActionMessage('Product created! You can now upload photos.', 'success');
        history.replace(`/admin/products/${res.product.id}/edit`);
      }
    } catch (err) {
      displayActionMessage(err.message || 'Could not save product.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadImages = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0 || !isEdit) return;
    setUploading(true);
    try {
      const res = await uploadAdminProductImages(id, files, form.name);
      setImages(res.images || []);
      displayActionMessage('Images uploaded to R2.', 'success');
    } catch (err) {
      displayActionMessage(err.message || 'Image upload failed.', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleMoveImage = async (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= images.length) return;
    const reordered = [...images];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(target, 0, moved);
    setImages(reordered);
    try {
      await reorderAdminProductImages(id, reordered.map((img) => img.id));
      displayActionMessage('Image order updated.', 'success');
    } catch (err) {
      displayActionMessage(err.message || 'Could not reorder images.', 'error');
    }
  };

  const handleDeleteImage = async (imageId) => {
    try {
      await deleteAdminProductImage(id, imageId);
      setImages((prev) => prev.filter((img) => img.id !== imageId));
      displayActionMessage('Image deleted.', 'info');
    } catch (err) {
      displayActionMessage(err.message || 'Could not delete image.', 'error');
    }
  };

  return (
    <AdminLayout>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '3.6rem', margin: 0 }}>
          {isEdit ? 'Edit Wooden Toy' : 'Add New Wooden Toy'}
        </h1>
        <Link to={ADMIN_PRODUCTS} className="button button-border button-border-gray button-small">
          ← Back to Products
        </Link>
      </div>

      {loading ? (
        <div className="wood-card">Loading product...</div>
      ) : (
        <div style={{ display: 'grid', gap: '2.8rem' }}>
          <form className="wood-card" onSubmit={handleSubmit}>
            <div className="wood-form-grid">
              <div className="wood-field">
                <label htmlFor="prod-name">Product Name *</label>
                <input
                  id="prod-name"
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>

              <div className="wood-field">
                <label htmlFor="prod-sku">SKU *</label>
                <input
                  id="prod-sku"
                  type="text"
                  required
                  value={form.sku}
                  onChange={(e) => setForm({ ...form, sku: e.target.value })}
                  placeholder="UWT-STR-011"
                />
              </div>

              <div className="wood-field">
                <label htmlFor="prod-slug">URL Slug (auto-generated if blank)</label>
                <input
                  id="prod-slug"
                  type="text"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  placeholder="kaveri-rainbow-stacking-arch"
                />
              </div>

              <div className="wood-field">
                <label htmlFor="prod-cat">Category *</label>
                <select
                  id="prod-cat"
                  value={form.categoryId}
                  onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                  required
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="wood-field">
                <label htmlFor="prod-price">Price (₹) *</label>
                <input
                  id="prod-price"
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={form.priceRupees}
                  onChange={(e) => setForm({ ...form, priceRupees: e.target.value })}
                />
              </div>

              <div className="wood-field">
                <label htmlFor="prod-compare">Compare-at Price (₹, optional)</label>
                <input
                  id="prod-compare"
                  type="number"
                  min="0"
                  step="1"
                  value={form.compareAtPriceRupees}
                  onChange={(e) => setForm({ ...form, compareAtPriceRupees: e.target.value })}
                />
              </div>

              <div className="wood-field">
                <label htmlFor="prod-stock">Stock Quantity *</label>
                <input
                  id="prod-stock"
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={form.stockQuantity}
                  onChange={(e) => setForm({ ...form, stockQuantity: e.target.value })}
                />
              </div>

              <div className="wood-field">
                <label htmlFor="prod-age">Age Recommendation Label *</label>
                <input
                  id="prod-age"
                  type="text"
                  required
                  value={form.ageLabel}
                  onChange={(e) => setForm({ ...form, ageLabel: e.target.value })}
                  placeholder="1.5 – 6 Years"
                />
              </div>

              <div className="wood-field">
                <label htmlFor="prod-age-min">Min Age (months)</label>
                <input
                  id="prod-age-min"
                  type="number"
                  min="0"
                  value={form.ageMinMonths}
                  onChange={(e) => setForm({ ...form, ageMinMonths: e.target.value })}
                />
              </div>

              <div className="wood-field">
                <label htmlFor="prod-age-max">Max Age (months)</label>
                <input
                  id="prod-age-max"
                  type="number"
                  min="0"
                  value={form.ageMaxMonths}
                  onChange={(e) => setForm({ ...form, ageMaxMonths: e.target.value })}
                />
              </div>

              <div className="wood-field wood-col-span-2">
                <label htmlFor="prod-short">Short Summary</label>
                <input
                  id="prod-short"
                  type="text"
                  value={form.shortDescription}
                  onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
                />
              </div>

              <div className="wood-field wood-col-span-2">
                <label htmlFor="prod-desc">Full Description *</label>
                <textarea
                  id="prod-desc"
                  rows={4}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>

              <div className="wood-field wood-col-span-2">
                <label htmlFor="prod-benefits">Learning Benefits (one per line)</label>
                <textarea
                  id="prod-benefits"
                  rows={3}
                  value={form.learningBenefitsText}
                  onChange={(e) => setForm({ ...form, learningBenefitsText: e.target.value })}
                  placeholder="Spatial awareness&#10;Fine motor grip strength"
                />
              </div>

              <div className="wood-field">
                <label htmlFor="prod-material">Material &amp; Finish</label>
                <input
                  id="prod-material"
                  type="text"
                  value={form.material}
                  onChange={(e) => setForm({ ...form, material: e.target.value })}
                />
              </div>

              <div className="wood-field">
                <label htmlFor="prod-dimensions">Dimensions</label>
                <input
                  id="prod-dimensions"
                  type="text"
                  value={form.dimensions}
                  onChange={(e) => setForm({ ...form, dimensions: e.target.value })}
                  placeholder="26 × 13 × 7 cm"
                />
              </div>

              <div className="wood-field">
                <label htmlFor="prod-weight">Weight (grams)</label>
                <input
                  id="prod-weight"
                  type="number"
                  min="0"
                  value={form.weightGrams}
                  onChange={(e) => setForm({ ...form, weightGrams: e.target.value })}
                />
              </div>

              <div className="wood-field">
                <label htmlFor="prod-care">Care Instructions</label>
                <input
                  id="prod-care"
                  type="text"
                  value={form.careInstructions}
                  onChange={(e) => setForm({ ...form, careInstructions: e.target.value })}
                />
              </div>

              <div className="wood-col-span-2" style={{ display: 'flex', gap: '2.4rem', flexWrap: 'wrap' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', fontSize: '1.4rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                  />
                  Featured on Homepage
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', fontSize: '1.4rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={form.isRecommended}
                    onChange={(e) => setForm({ ...form, isRecommended: e.target.checked })}
                  />
                  Recommended (Parent Favourite)
                </label>
              </div>
            </div>

            <div style={{ marginTop: '2.4rem' }}>
              <button type="submit" disabled={saving} className="button button-earthy">
                {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Product'}
              </button>
            </div>
          </form>

          {isEdit && (
            <section className="wood-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1.2rem', marginBottom: '1.8rem' }}>
                <div>
                  <h2 style={{ margin: '0 0 0.4rem', fontSize: '2.6rem' }}>Product Images (Cloudflare R2)</h2>
                  <p style={{ margin: 0, fontSize: '1.35rem', color: '#877567' }}>
                    Upload multiple JPEG, PNG, WebP, or AVIF photos (max 5 MB each). First image is primary.
                  </p>
                </div>
                <label className="button button-earthy button-small" style={{ cursor: 'pointer' }}>
                  {uploading ? 'Uploading...' : '+ Upload Images'}
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    onChange={handleUploadImages}
                    disabled={uploading}
                    style={{ display: 'none' }}
                  />
                </label>
              </div>

              {images.length === 0 ? (
                <p style={{ fontSize: '1.4rem', color: '#877567' }}>No images uploaded yet.</p>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(18rem, 1fr))', gap: '1.6rem' }}>
                  {images.map((img, idx) => (
                    <div key={img.id} style={{ border: '1px solid #e4d7c5', borderRadius: '12px', padding: '1rem', background: '#fbf7f0' }}>
                      <img
                        src={img.url}
                        alt={img.altText || form.name}
                        style={{ width: '100%', height: '14rem', objectFit: 'cover', borderRadius: '8px', marginBottom: '0.8rem' }}
                      />
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem' }}>
                        <span style={{ fontSize: '1.2rem', fontWeight: 600 }}>
                          {idx === 0 ? 'Primary' : `#${idx + 1}`}
                        </span>
                        <div style={{ display: 'flex', gap: '0.4rem' }}>
                          <button type="button" disabled={idx === 0} onClick={() => handleMoveImage(idx, -1)} style={{ padding: '0.3rem 0.6rem' }}>←</button>
                          <button type="button" disabled={idx === images.length - 1} onClick={() => handleMoveImage(idx, 1)} style={{ padding: '0.3rem 0.6rem' }}>→</button>
                          <button type="button" onClick={() => handleDeleteImage(img.id)} style={{ padding: '0.3rem 0.6rem', color: '#b94a3e' }}>✕</button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminProductEditorPage;
