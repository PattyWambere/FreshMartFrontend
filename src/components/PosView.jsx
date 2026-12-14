import { useEffect, useMemo, useRef, useState } from 'react';
import { calculateCartTotals, formatDateTime, formatRwf } from '../utils/format.js';
import { paginateItems } from '../utils/pagination.js';
import { PaginationBar } from './PaginationBar.jsx';

const PAYMENT_OPTIONS = [
  { id: 'momo', label: 'MTN MoMo' },
  { id: 'cash', label: 'Cash' },
  { id: 'card', label: 'Card' }
];

export function PosView({
  branches,
  selectedBranchId,
  inventory,
  customers,
  onCheckout,
  onSelectBranch
}) {
  const activeBranchId = selectedBranchId || (branches[0]?.id ?? 1);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);
  const [cart, setCart] = useState([]);
  const [customerId, setCustomerId] = useState('');
  const [redeemPoints, setRedeemPoints] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('momo');
  const [cashierName, setCashierName] = useState('Grace K.');
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const searchInputRef = useRef(null);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'SELECT') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Reset pagination when branch or filters change
  useEffect(() => {
    setPage(1);
  }, [activeBranchId, search, category]);

  const activeBranch = useMemo(
    () => branches.find((b) => b.id === Number(activeBranchId)),
    [branches, activeBranchId]
  );

  const branchInventory = useMemo(
    () => inventory.filter((item) => item.branchId === Number(activeBranchId)),
    [inventory, activeBranchId]
  );

  const categories = useMemo(
    () => ['All', ...new Set(branchInventory.map((i) => i.category))],
    [branchInventory]
  );

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase();
    return branchInventory.filter((item) => {
      const matchCat = category === 'All' || item.category === category;
      const matchTerm =
        !term ||
        item.productName.toLowerCase().includes(term) ||
        item.sku.toLowerCase().includes(term);
      return matchCat && matchTerm;
    });
  }, [branchInventory, category, search]);

  const pagination = useMemo(
    () => paginateItems(filteredProducts, page, pageSize),
    [filteredProducts, page, pageSize]
  );

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === Number(customerId)) || null,
    [customers, customerId]
  );

  const totals = useMemo(
    () => calculateCartTotals(cart, redeemPoints, selectedCustomer?.points || 0),
    [cart, redeemPoints, selectedCustomer]
  );

  const totalUnits = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  function addToCart(item) {
    if (item.quantity <= 0) return;
    setCart((prev) => {
      const existing = prev.find((c) => c.productId === item.productId);
      if (existing) {
        if (existing.quantity >= item.quantity) return prev;
        return prev.map((c) =>
          c.productId === item.productId ? { ...c, quantity: c.quantity + 1 } : c
        );
      }
      return [
        ...prev,
        {
          productId: item.productId,
          productName: item.productName,
          sku: item.sku,
          unitPrice: item.unitPrice,
          maxStock: item.quantity,
          quantity: 1
        }
      ];
    });
  }

  function handleSearchKeyDown(e) {
    if (e.key === 'Enter' && search.trim()) {
      e.preventDefault();
      const firstInStock = filteredProducts.find((item) => item.quantity > 0);
      if (firstInStock) {
        addToCart(firstInStock);
        setSearch('');
      }
    }
  }

  function updateQty(productId, delta) {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.productId !== productId) return item;
          const nextQty = Math.min(item.maxStock, item.quantity + delta);
          return { ...item, quantity: nextQty };
        })
        .filter((item) => item.quantity > 0)
    );
  }

  async function handleSubmitSale(e) {
    e.preventDefault();
    if (!cart.length) return;
    setSubmitting(true);
    try {
      const sale = await onCheckout({
        branchId: Number(activeBranchId),
        customerId: customerId ? Number(customerId) : null,
        cashierName,
        paymentMethod,
        redeemPoints: totals.appliedPoints,
        items: cart.map((c) => ({ productId: c.productId, quantity: c.quantity }))
      });
      setCart([]);
      setRedeemPoints(0);
      setReceipt(sale);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="workspace-split">
      <section className="pane">
        <div className="pane-header">
          <div>
            <h2 className="pane-title">
              Register Catalog {activeBranch ? `· ${activeBranch.name}` : ''}
            </h2>
            <span className="pane-meta num">
              {filteredProducts.length} of {branchInventory.length} SKUs
            </span>
          </div>

          {!selectedBranchId && branches.length > 0 && (
            <select
              aria-label="Register branch"
              className="select"
              value={activeBranchId}
              onChange={(e) => {
                onSelectBranch(Number(e.target.value));
                setCart([]);
              }}
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} · {b.name}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="toolbar-strip">
          <input
            ref={searchInputRef}
            type="search"
            className="input search-input"
            placeholder="Scan or search SKU / product name (/ to focus, Enter to add)"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={handleSearchKeyDown}
          />
          {search && (
            <button type="button" className="btn btn-sm" onClick={() => setSearch('')}>
              Reset
            </button>
          )}
        </div>

        <div className="filter-strip">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`filter-tab ${category === cat ? 'active' : ''}`}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th style={{ width: '92px' }}>SKU</th>
                <th>Item</th>
                <th className="hide-sm">Category</th>
                <th className="align-right">Stock</th>
                <th className="align-right">Unit Price</th>
                <th className="align-right" style={{ width: '76px' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {pagination.pageItems.map((item) => {
                const outOfStock = item.quantity === 0;
                return (
                  <tr
                    key={item.id}
                    className={outOfStock ? 'row-disabled' : 'row-clickable'}
                    onClick={() => !outOfStock && addToCart(item)}
                  >
                    <td className="mono">{item.sku}</td>
                    <td>
                      <span style={{ fontWeight: 500 }}>{item.productName}</span>
                      <span className="pane-meta"> · {item.unit}</span>
                    </td>
                    <td className="pane-meta hide-sm">{item.category}</td>
                    <td className="align-right num">
                      <span className={`status-text ${item.isLowStock ? 'danger' : ''}`}>
                        {item.isLowStock && <span className="dot dot-danger" />}
                        {item.quantity}
                      </span>
                    </td>
                    <td className="align-right num" style={{ fontWeight: 600 }}>
                      {formatRwf(item.unitPrice)}
                    </td>
                    <td className="align-right">
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled={outOfStock}
                        onClick={(e) => {
                          e.stopPropagation();
                          addToCart(item);
                        }}
                      >
                        + Add
                      </button>
                    </td>
                  </tr>
                );
              })}
              {pagination.totalItems === 0 && (
                <tr>
                  <td colSpan={6} className="empty-state">
                    No matching products in this branch.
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
          pageSizeOptions={[8, 12, 20]}
          itemLabel="SKUs"
          onPageChange={setPage}
          onPageSizeChange={(nextSize) => {
            setPageSize(nextSize);
            setPage(1);
          }}
        />
      </section>

      <form className="pane-secondary" onSubmit={handleSubmitSale}>
        <div className="pane-header">
          <div>
            <h2 className="pane-title">Sale Ticket</h2>
            <span className="pane-meta num">
              {cart.length} lines · {totalUnits} units
            </span>
          </div>
          {cart.length > 0 && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setCart([])}>
              Clear
            </button>
          )}
        </div>

        <div className="ticket-scroll">
          {cart.length === 0 ? (
            <div className="empty-state">Select catalog items to build a ticket.</div>
          ) : (
            cart.map((item) => (
              <div key={item.productId} className="ticket-row">
                <div style={{ minWidth: 0 }}>
                  <div className="ticket-row-title">{item.productName}</div>
                  <div className="ticket-row-sub num">
                    <span className="mono">{item.sku}</span> · {formatRwf(item.unitPrice)}
                  </div>
                </div>
                <div className="qty-controls">
                  <button type="button" onClick={() => updateQty(item.productId, -1)} aria-label="Decrease quantity">
                    −
                  </button>
                  <span className="num">{item.quantity}</span>
                  <button
                    type="button"
                    disabled={item.quantity >= item.maxStock}
                    onClick={() => updateQty(item.productId, 1)}
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>
                <div className="align-right num" style={{ fontWeight: 600 }}>
                  {formatRwf(item.unitPrice * item.quantity)}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="ticket-footer">
          <div className="form-grid">
            <div className="field">
              <label htmlFor="pos-customer">Loyalty Member</label>
              <select
                id="pos-customer"
                className="select"
                value={customerId}
                onChange={(e) => {
                  setCustomerId(e.target.value);
                  setRedeemPoints(0);
                }}
              >
                <option value="">Walk-in Customer</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.loyaltyCode} · {c.fullName} ({c.points} pts)
                  </option>
                ))}
              </select>
            </div>

            {selectedCustomer && (
              <div className="field">
                <label htmlFor="pos-redeem">
                  Redeem Points (Avail: {selectedCustomer.points} pts = {formatRwf(selectedCustomer.points * 50)})
                </label>
                <input
                  id="pos-redeem"
                  type="number"
                  min="0"
                  max={selectedCustomer.points}
                  className="input"
                  value={redeemPoints}
                  onChange={(e) => setRedeemPoints(Number(e.target.value) || 0)}
                />
              </div>
            )}

            <div className="form-row-2">
              <div className="field">
                <label>Payment</label>
                <div className="segmented" role="group" aria-label="Payment method">
                  {PAYMENT_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`segmented-btn ${paymentMethod === opt.id ? 'active' : ''}`}
                      onClick={() => setPaymentMethod(opt.id)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="field">
                <label htmlFor="pos-cashier">Cashier</label>
                <input
                  id="pos-cashier"
                  type="text"
                  className="input"
                  value={cashierName}
                  onChange={(e) => setCashierName(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="summary-rows">
            <div className="summary-row">
              <span>Subtotal</span>
              <span className="num">{formatRwf(totals.subtotal)}</span>
            </div>
            <div className="summary-row">
              <span>Loyalty Discount ({totals.appliedPoints} pts)</span>
              <span className="num">−{formatRwf(totals.discount)}</span>
            </div>
            <div className="summary-row total">
              <span>Total Due</span>
              <span className="num">{formatRwf(totals.total)}</span>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', height: '38px', fontSize: '13.5px' }}
            disabled={cart.length === 0 || submitting}
          >
            {submitting ? 'Recording Sale...' : `Charge ${formatRwf(totals.total)}`}
          </button>
        </div>
      </form>

      {receipt && (
        <div className="modal-backdrop" onClick={() => setReceipt(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="pane-header">
              <div>
                <h3 className="pane-title mono">{receipt.receiptNumber}</h3>
                <span className="pane-meta">
                  {receipt.branchName} · {formatDateTime(receipt.createdAt)}
                </span>
              </div>
              <span className="tag tag-accent">{receipt.paymentMethod}</span>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Item</th>
                    <th className="align-right">Qty</th>
                    <th className="align-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {receipt.items.map((it) => (
                    <tr key={it.productId}>
                      <td>{it.productName}</td>
                      <td className="align-right num">{it.quantity}</td>
                      <td className="align-right num">{formatRwf(it.lineTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pane-body">
              <div className="summary-rows" style={{ borderTop: 'none', paddingTop: 0 }}>
                <div className="summary-row">
                  <span>Customer</span>
                  <span>{receipt.customerName}</span>
                </div>
                <div className="summary-row">
                  <span>Discount</span>
                  <span className="num">−{formatRwf(receipt.discountAmount)}</span>
                </div>
                <div className="summary-row total">
                  <span>Total Paid</span>
                  <span className="num">{formatRwf(receipt.totalAmount)}</span>
                </div>
                {receipt.pointsEarned > 0 && (
                  <div className="summary-row">
                    <span>Loyalty Points Earned</span>
                    <span className="num" style={{ fontWeight: 600 }}>+{receipt.pointsEarned} pts</span>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '12px' }}>
                <button type="button" className="btn" onClick={() => window.print()}>
                  Print
                </button>
                <button type="button" className="btn btn-primary" onClick={() => setReceipt(null)}>
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
