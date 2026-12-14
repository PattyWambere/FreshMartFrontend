import { useEffect, useMemo, useState } from 'react';
import { formatDateTime, formatRwf } from '../utils/format.js';
import { paginateItems } from '../utils/pagination.js';
import { PaginationBar } from './PaginationBar.jsx';

export function SupplierOrdersView({
  branches,
  selectedBranchId,
  suppliers,
  products,
  orders,
  onCreateOrder,
  onReceiveOrder
}) {
  const [branchId, setBranchId] = useState(selectedBranchId || branches[0]?.id || 1);
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id || 1);
  const [productId, setProductId] = useState(products[0]?.id || 1);
  const [quantity, setQuantity] = useState(25);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);

  useEffect(() => {
    setPage(1);
  }, [selectedBranchId]);

  const openCount = useMemo(
    () => orders.filter((o) => o.status !== 'received' && o.status !== 'cancelled').length,
    [orders]
  );

  const pagination = useMemo(
    () => paginateItems(orders, page, pageSize),
    [orders, page, pageSize]
  );

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onCreateOrder({
        branchId: Number(selectedBranchId || branchId),
        supplierId: Number(supplierId),
        notes,
        items: [{ productId: Number(productId), quantity: Number(quantity) }]
      });
      setNotes('');
      setPage(1);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="workspace-split-form">
      <form className="pane-left-form" onSubmit={handleSubmit}>
        <div className="pane-header">
          <div>
            <h2 className="pane-title">Create Purchase Order</h2>
            <span className="pane-meta">{suppliers.length} active suppliers</span>
          </div>
        </div>

        <div className="pane-body">
          <div className="form-grid">
            <div className="field">
              <label>Destination Branch</label>
              <select
                className="select"
                value={selectedBranchId || branchId}
                disabled={Boolean(selectedBranchId)}
                onChange={(e) => setBranchId(Number(e.target.value))}
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.code} · {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Supplier</label>
              <select
                className="select"
                value={supplierId}
                onChange={(e) => setSupplierId(Number(e.target.value))}
              >
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.leadTimeDays}d lead)
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Product</label>
              <select
                className="select"
                value={productId}
                onChange={(e) => setProductId(Number(e.target.value))}
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.sku} · {p.name} ({formatRwf(p.costPrice)})
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Order Quantity</label>
              <input
                type="number"
                min="1"
                required
                className="input num"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              />
            </div>

            <div className="field">
              <label>Notes</label>
              <input
                type="text"
                className="input"
                placeholder="e.g. Weekend restock"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit Purchase Order'}
            </button>
          </div>
        </div>
      </form>

      <section className="pane">
        <div className="pane-header">
          <div>
            <h2 className="pane-title">Purchase Orders</h2>
            <span className="pane-meta num">
              {orders.length} total · {openCount} open
            </span>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th style={{ width: '124px' }}>PO Number</th>
                <th>Branch</th>
                <th>Supplier</th>
                <th>Line Items</th>
                <th className="align-right">Total Cost</th>
                <th>Status</th>
                <th className="align-right">Receiving</th>
              </tr>
            </thead>
            <tbody>
              {pagination.pageItems.map((order) => (
                <tr key={order.id}>
                  <td className="mono" style={{ fontWeight: 600 }}>{order.orderNumber}</td>
                  <td className="pane-meta">{order.branchName}</td>
                  <td style={{ fontWeight: 500 }}>{order.supplierName}</td>
                  <td>
                    <div>{order.items.map((it) => `${it.productName} × ${it.quantity}`).join(', ')}</div>
                    <div className="pane-meta">Ordered {formatDateTime(order.orderedAt)}</div>
                  </td>
                  <td className="align-right num" style={{ fontWeight: 600 }}>{formatRwf(order.totalCost)}</td>
                  <td>
                    <span className={`tag ${order.status === 'received' ? 'tag-ok' : 'tag-warn'}`}>
                      {order.status}
                    </span>
                  </td>
                  <td className="align-right">
                    {order.status !== 'received' ? (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => onReceiveOrder(order.id)}
                      >
                        Mark Received
                      </button>
                    ) : (
                      <span className="pane-meta">{formatDateTime(order.receivedAt)}</span>
                    )}
                  </td>
                </tr>
              ))}
              {pagination.totalItems === 0 && (
                <tr>
                  <td colSpan={7} className="empty-state">
                    No purchase orders recorded for this branch yet.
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
          pageSizeOptions={[8, 15, 30]}
          itemLabel="orders"
          onPageChange={setPage}
          onPageSizeChange={(nextSize) => {
            setPageSize(nextSize);
            setPage(1);
          }}
        />
      </section>
    </div>
  );
}
