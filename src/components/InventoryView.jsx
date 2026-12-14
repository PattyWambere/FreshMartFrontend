import { useEffect, useMemo, useState } from 'react';
import { formatRwf } from '../utils/format.js';
import { paginateItems } from '../utils/pagination.js';
import { PaginationBar } from './PaginationBar.jsx';

export function InventoryView({ inventory, selectedBranchId, onAdjustStock, onCreateProduct }) {
  const [search, setSearch] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const [editingId, setEditingId] = useState(null);
  const [draftQty, setDraftQty] = useState(0);
  const [draftReorder, setDraftReorder] = useState(15);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newProduct, setNewProduct] = useState({
    sku: '',
    name: '',
    category: 'Pantry',
    unit: 'pcs',
    unitPrice: '',
    costPrice: '',
    initialStock: 25
  });

  useEffect(() => {
    setPage(1);
  }, [search, lowStockOnly, selectedBranchId]);

  const lowCount = useMemo(
    () => inventory.filter((item) => item.isLowStock).length,
    [inventory]
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return inventory.filter((item) => {
      const matchLow = !lowStockOnly || item.isLowStock;
      const matchTerm =
        !term ||
        item.productName.toLowerCase().includes(term) ||
        item.sku.toLowerCase().includes(term) ||
        item.branchName.toLowerCase().includes(term);
      return matchLow && matchTerm;
    });
  }, [inventory, lowStockOnly, search]);

  const pagination = useMemo(
    () => paginateItems(filtered, page, pageSize),
    [filtered, page, pageSize]
  );

  function startEdit(item) {
    setEditingId(item.id);
    setDraftQty(item.quantity);
    setDraftReorder(item.reorderLevel);
  }

  async function saveEdit(id) {
    await onAdjustStock(id, { quantity: Number(draftQty), reorderLevel: Number(draftReorder) });
    setEditingId(null);
  }

  async function handleCreateProduct(e) {
    e.preventDefault();
    await onCreateProduct({
      ...newProduct,
      unitPrice: Number(newProduct.unitPrice),
      costPrice: Number(newProduct.costPrice),
      initialStock: Number(newProduct.initialStock)
    });
    setNewProduct({
      sku: '',
      name: '',
      category: 'Pantry',
      unit: 'pcs',
      unitPrice: '',
      costPrice: '',
      initialStock: 25
    });
    setShowAddModal(false);
  }

  return (
    <section className="pane" style={{ flex: 1 }}>
      <div className="pane-header">
        <div>
          <h2 className="pane-title">Branch Inventory</h2>
          <span className="pane-meta num">
            {filtered.length} records · {lowCount} below reorder threshold
          </span>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setShowAddModal(true)}>
          + New Product
        </button>
      </div>

      <div className="toolbar-strip">
        <input
          type="search"
          className="input search-input"
          placeholder="Filter by SKU, product, or branch..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', fontWeight: 500, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={lowStockOnly}
            onChange={(e) => setLowStockOnly(e.target.checked)}
          />
          Low stock only ({lowCount})
        </label>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Branch</th>
              <th style={{ width: '92px' }}>SKU</th>
              <th>Product</th>
              <th className="hide-sm">Category</th>
              <th className="align-right">Retail Price</th>
              <th className="align-right">On Hand</th>
              <th className="align-right">Reorder At</th>
              <th>Status</th>
              <th className="align-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {pagination.pageItems.map((item) => {
              const isEditing = editingId === item.id;
              return (
                <tr key={item.id}>
                  <td className="pane-meta">{item.branchCode} · {item.branchName}</td>
                  <td className="mono">{item.sku}</td>
                  <td style={{ fontWeight: 500 }}>{item.productName}</td>
                  <td className="pane-meta hide-sm">{item.category}</td>
                  <td className="align-right num" style={{ fontWeight: 600 }}>{formatRwf(item.unitPrice)}</td>
                  <td className="align-right num">
                    {isEditing ? (
                      <input
                        type="number"
                        min="0"
                        className="input input-sm num"
                        style={{ width: '74px', textAlign: 'right' }}
                        value={draftQty}
                        onChange={(e) => setDraftQty(e.target.value)}
                      />
                    ) : (
                      <span style={{ fontWeight: 600 }}>
                        {item.quantity} <span className="pane-meta">{item.unit}</span>
                      </span>
                    )}
                  </td>
                  <td className="align-right num">
                    {isEditing ? (
                      <input
                        type="number"
                        min="0"
                        className="input input-sm num"
                        style={{ width: '74px', textAlign: 'right' }}
                        value={draftReorder}
                        onChange={(e) => setDraftReorder(e.target.value)}
                      />
                    ) : (
                      item.reorderLevel
                    )}
                  </td>
                  <td>
                    {item.isLowStock ? (
                      <span className="status-text danger">
                        <span className="dot dot-danger" />
                        Low Stock
                      </span>
                    ) : (
                      <span className="status-text">
                        <span className="dot dot-ok" />
                        OK
                      </span>
                    )}
                  </td>
                  <td className="align-right">
                    {isEditing ? (
                      <div style={{ display: 'inline-flex', gap: '4px' }}>
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => saveEdit(item.id)}>
                          Save
                        </button>
                        <button type="button" className="btn btn-sm" onClick={() => setEditingId(null)}>
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button type="button" className="btn btn-sm" onClick={() => startEdit(item)}>
                        Adjust
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
            {pagination.totalItems === 0 && (
              <tr>
                <td colSpan={9} className="empty-state">
                  No inventory records match the active filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <PaginationBar
        currentPage={pagination.safePage}
        totalPages={pagination.totalPages}
        totalItems={pagination.totalItems}
        startIndex={pagination.startIndex}
        endIndex={pagination.endIndex}
        pageSize={pageSize}
        pageSizeOptions={[12, 24, 50]}
        itemLabel="records"
        onPageChange={setPage}
        onPageSizeChange={(nextSize) => {
          setPageSize(nextSize);
          setPage(1);
        }}
      />

      {showAddModal && (
        <div className="modal-backdrop" onClick={() => setShowAddModal(false)}>
          <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={handleCreateProduct}>
            <div className="pane-header">
              <h3 className="pane-title">Add Product Across All Branches</h3>
            </div>
            <div className="pane-body">
              <div className="form-grid">
                <div className="form-row-2">
                  <div className="field">
                    <label>SKU</label>
                    <input
                      required
                      className="input mono"
                      placeholder="FM-1020"
                      value={newProduct.sku}
                      onChange={(e) => setNewProduct({ ...newProduct, sku: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label>Category</label>
                    <input
                      required
                      className="input"
                      value={newProduct.category}
                      onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })}
                    />
                  </div>
                </div>
                <div className="field">
                  <label>Product Name</label>
                  <input
                    required
                    className="input"
                    placeholder="Inyange Yogurt 500ml"
                    value={newProduct.name}
                    onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                  />
                </div>
                <div className="form-row-3">
                  <div className="field">
                    <label>Unit</label>
                    <input
                      required
                      className="input"
                      value={newProduct.unit}
                      onChange={(e) => setNewProduct({ ...newProduct, unit: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label>Retail (RWF)</label>
                    <input
                      required
                      type="number"
                      min="0"
                      className="input num"
                      value={newProduct.unitPrice}
                      onChange={(e) => setNewProduct({ ...newProduct, unitPrice: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label>Cost (RWF)</label>
                    <input
                      required
                      type="number"
                      min="0"
                      className="input num"
                      value={newProduct.costPrice}
                      onChange={(e) => setNewProduct({ ...newProduct, costPrice: e.target.value })}
                    />
                  </div>
                </div>
                <div className="field">
                  <label>Initial Stock per Branch</label>
                  <input
                    required
                    type="number"
                    min="0"
                    className="input num"
                    value={newProduct.initialStock}
                    onChange={(e) => setNewProduct({ ...newProduct, initialStock: e.target.value })}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '14px' }}>
                <button type="button" className="btn" onClick={() => setShowAddModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Product
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
