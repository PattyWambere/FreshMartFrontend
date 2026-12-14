import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from './api/client.js';
import { PosView } from './components/PosView.jsx';
import { InventoryView } from './components/InventoryView.jsx';
import { SupplierOrdersView } from './components/SupplierOrdersView.jsx';
import { LoyaltyView } from './components/LoyaltyView.jsx';
import { ReportsView } from './components/ReportsView.jsx';

const TABS = [
  { id: 'pos', label: 'Point of Sale' },
  { id: 'inventory', label: 'Inventory' },
  { id: 'suppliers', label: 'Supplier Orders' },
  { id: 'loyalty', label: 'Customer Loyalty' },
  { id: 'reports', label: 'Daily Sales' }
];

export default function App() {
  const [activeTab, setActiveTab] = useState('pos');
  const [selectedBranchId, setSelectedBranchId] = useState('');
  const [reportDate, setReportDate] = useState(() => new Date().toISOString().slice(0, 10));

  const [health, setHealth] = useState(null);
  const [branches, setBranches] = useState([]);
  const [products, setProducts] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 3500);
  }, []);

  const loadAll = useCallback(async () => {
    const branchParam = selectedBranchId ? Number(selectedBranchId) : null;
    try {
      const [
        healthData,
        branchData,
        productData,
        inventoryData,
        customerData,
        supplierData,
        orderData,
        reportData
      ] = await Promise.all([
        api.getHealth(),
        api.getBranches(),
        api.getProducts(),
        api.getInventory(branchParam),
        api.getCustomers(),
        api.getSuppliers(),
        api.getSupplierOrders(branchParam),
        api.getDailyReport(branchParam, reportDate)
      ]);
      setHealth(healthData);
      setBranches(branchData);
      setProducts(productData);
      setInventory(inventoryData);
      setCustomers(customerData);
      setSuppliers(supplierData);
      setOrders(orderData);
      setReport(reportData);
    } catch (err) {
      showToast(err.message || 'Failed to load FreshMart data', 'error');
    } finally {
      setLoading(false);
    }
  }, [reportDate, selectedBranchId, showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const lowStockCount = useMemo(
    () => inventory.filter((item) => item.isLowStock).length,
    [inventory]
  );

  async function handleCheckout(payload) {
    try {
      const sale = await api.createSale(payload);
      showToast(`Sale ${sale.receiptNumber} recorded`);
      await loadAll();
      return sale;
    } catch (err) {
      showToast(err.message, 'error');
      throw err;
    }
  }

  async function handleAdjustStock(id, body) {
    try {
      await api.updateInventory(id, body);
      showToast('Inventory updated');
      await loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleCreateProduct(body) {
    try {
      const created = await api.createProduct(body);
      showToast(`Product ${created.sku} created`);
      await loadAll();
    } catch (err) {
      showToast(err.message, 'error');
      throw err;
    }
  }

  async function handleCreateOrder(body) {
    try {
      const order = await api.createSupplierOrder(body);
      showToast(`Order ${order.orderNumber} placed`);
      await loadAll();
    } catch (err) {
      showToast(err.message, 'error');
      throw err;
    }
  }

  async function handleReceiveOrder(id) {
    try {
      const order = await api.receiveSupplierOrder(id);
      showToast(`${order.orderNumber} received — stock updated`);
      await loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleCreateCustomer(body) {
    try {
      const customer = await api.createCustomer(body);
      showToast(`Enrolled ${customer.loyaltyCode}`);
      await loadAll();
    } catch (err) {
      showToast(err.message, 'error');
      throw err;
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">FM</div>
          <h1 className="brand-title">FreshMart</h1>
          <span className="brand-divider">/</span>
          <span className="brand-meta">Kigali Retail Ops</span>
        </div>

        <div className="topbar-controls">
          <select
            aria-label="Active branch filter"
            className="branch-select"
            value={selectedBranchId}
            onChange={(e) => setSelectedBranchId(e.target.value)}
          >
            <option value="">All Branches (3)</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.code} · {b.name}
              </option>
            ))}
          </select>

          <span className="status-inline">
            <span className={`dot ${health ? 'dot-ok' : 'dot-danger'}`} />
            {health ? `API Online (${health.database})` : 'API Offline'}
          </span>
        </div>
      </header>

      <nav className="nav-tabs" aria-label="Main navigation">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`nav-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            <span>{tab.label}</span>
            {tab.id === 'inventory' && lowStockCount > 0 && (
              <span className="tab-count num">{lowStockCount}</span>
            )}
          </button>
        ))}
      </nav>

      <main className="main-content">
        {loading ? (
          <div className="empty-state">Loading FreshMart workspace...</div>
        ) : (
          <>
            {activeTab === 'pos' && (
              <PosView
                branches={branches}
                selectedBranchId={selectedBranchId ? Number(selectedBranchId) : null}
                inventory={inventory}
                customers={customers}
                onCheckout={handleCheckout}
                onSelectBranch={(id) => setSelectedBranchId(String(id))}
              />
            )}

            {activeTab === 'inventory' && (
              <InventoryView
                inventory={inventory}
                selectedBranchId={selectedBranchId ? Number(selectedBranchId) : null}
                onAdjustStock={handleAdjustStock}
                onCreateProduct={handleCreateProduct}
              />
            )}

            {activeTab === 'suppliers' && (
              <SupplierOrdersView
                branches={branches}
                selectedBranchId={selectedBranchId ? Number(selectedBranchId) : null}
                suppliers={suppliers}
                products={products}
                orders={orders}
                onCreateOrder={handleCreateOrder}
                onReceiveOrder={handleReceiveOrder}
              />
            )}

            {activeTab === 'loyalty' && (
              <LoyaltyView customers={customers} onCreateCustomer={handleCreateCustomer} />
            )}

            {activeTab === 'reports' && (
              <ReportsView
                report={report}
                reportDate={reportDate}
                onDateChange={setReportDate}
                onRefresh={loadAll}
              />
            )}
          </>
        )}
      </main>

      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
