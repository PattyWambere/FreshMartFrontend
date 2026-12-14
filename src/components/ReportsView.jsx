import { useEffect, useMemo, useState } from 'react';
import { formatDateTime, formatRwf } from '../utils/format.js';
import { paginateItems } from '../utils/pagination.js';
import { PaginationBar } from './PaginationBar.jsx';

export function ReportsView({ report, reportDate, onDateChange, onRefresh }) {
  const [topPage, setTopPage] = useState(1);
  const [topPageSize, setTopPageSize] = useState(5);
  const [receiptsPage, setReceiptsPage] = useState(1);
  const [receiptsPageSize, setReceiptsPageSize] = useState(5);

  useEffect(() => {
    setTopPage(1);
    setReceiptsPage(1);
  }, [report?.date, report?.branchId]);

  const topPagination = useMemo(
    () => paginateItems(report?.topProducts || [], topPage, topPageSize),
    [report?.topProducts, topPage, topPageSize]
  );

  const receiptsPagination = useMemo(
    () => paginateItems(report?.recentSales || [], receiptsPage, receiptsPageSize),
    [report?.recentSales, receiptsPage, receiptsPageSize]
  );

  if (!report) {
    return <div className="empty-state">Loading daily sales report...</div>;
  }

  const maxBranchRevenue = Math.max(1, ...report.byBranch.map((b) => b.totalRevenue));
  const maxPaymentRevenue = Math.max(1, ...report.byPaymentMethod.map((p) => p.totalAmount));

  return (
    <div className="pane" style={{ flex: 1 }}>
      <div className="pane-header">
        <div>
          <h2 className="pane-title">Daily Sales & Operations Report</h2>
          <span className="pane-meta num">Reporting date: {report.date}</span>
        </div>
        <div className="header-actions">
          <input
            type="date"
            className="input"
            value={reportDate}
            onChange={(e) => onDateChange(e.target.value)}
          />
          <button type="button" className="btn" onClick={onRefresh}>
            Refresh
          </button>
        </div>
      </div>

      <div className="kpi-strip">
        <div className="kpi-cell">
          <div className="kpi-label">Daily Revenue</div>
          <div className="kpi-value num">{formatRwf(report.summary.totalRevenue)}</div>
        </div>
        <div className="kpi-cell">
          <div className="kpi-label">Transactions</div>
          <div className="kpi-value num">{report.summary.transactionCount}</div>
        </div>
        <div className="kpi-cell">
          <div className="kpi-label">Average Basket</div>
          <div className="kpi-value num">{formatRwf(report.summary.averageBasket)}</div>
        </div>
        <div className="kpi-cell">
          <div className="kpi-label">Low-Stock Alerts</div>
          <div
            className="kpi-value num"
            style={{ color: report.summary.lowStockCount > 0 ? 'var(--semantic-danger)' : 'var(--ink)' }}
          >
            {report.summary.lowStockCount}
          </div>
        </div>
      </div>

      <div className="reports-grid">
        <div className="pane">
          <div className="pane-header">
            <h3 className="pane-title">Revenue by Branch</h3>
          </div>
          <div className="pane-body">
            {report.byBranch.map((b) => (
              <div key={b.branchId} className="bar-row">
                <div className="bar-label">
                  <span>
                    <span className="mono pane-meta">{b.branchCode}</span> {b.branchName}{' '}
                    <span className="pane-meta num">({b.transactionCount})</span>
                  </span>
                  <span className="num" style={{ fontWeight: 600 }}>{formatRwf(b.totalRevenue)}</span>
                </div>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{ width: `${Math.round((b.totalRevenue / maxBranchRevenue) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="pane">
          <div className="pane-header">
            <h3 className="pane-title">Payment Breakdown</h3>
          </div>
          <div className="pane-body">
            {report.byPaymentMethod.map((pm) => (
              <div key={pm.paymentMethod} className="bar-row">
                <div className="bar-label">
                  <span>
                    {pm.paymentMethod.toUpperCase()}{' '}
                    <span className="pane-meta num">({pm.count} tx)</span>
                  </span>
                  <span className="num" style={{ fontWeight: 600 }}>{formatRwf(pm.totalAmount)}</span>
                </div>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{ width: `${Math.round((pm.totalAmount / maxPaymentRevenue) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="reports-grid" style={{ flex: 1, borderBottom: 'none' }}>
        <div className="pane">
          <div className="pane-header">
            <h3 className="pane-title">Top Selling SKUs</h3>
          </div>
          {topPagination.totalItems === 0 ? (
            <div className="empty-state">No product sales recorded for {report.date}.</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th style={{ width: '92px' }}>SKU</th>
                    <th>Product</th>
                    <th className="align-right">Units</th>
                    <th className="align-right">Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {topPagination.pageItems.map((p) => (
                    <tr key={p.productId}>
                      <td className="mono">{p.sku}</td>
                      <td style={{ fontWeight: 500 }}>{p.productName}</td>
                      <td className="align-right num">{p.unitsSold}</td>
                      <td className="align-right num" style={{ fontWeight: 600 }}>{formatRwf(p.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <PaginationBar
            currentPage={topPagination.safePage}
            totalPages={topPagination.totalPages}
            totalItems={topPagination.totalItems}
            startIndex={topPagination.startIndex}
            endIndex={topPagination.endIndex}
            pageSize={topPageSize}
            pageSizeOptions={[5, 10]}
            itemLabel="SKUs"
            onPageChange={setTopPage}
            onPageSizeChange={(nextSize) => {
              setTopPageSize(nextSize);
              setTopPage(1);
            }}
          />
        </div>

        <div className="pane">
          <div className="pane-header">
            <h3 className="pane-title">Recent Receipts</h3>
          </div>
          {receiptsPagination.totalItems === 0 ? (
            <div className="empty-state">No receipts found for {report.date}.</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Receipt</th>
                    <th>Branch</th>
                    <th>Payment</th>
                    <th className="align-right">Total</th>
                    <th className="align-right">Time</th>
                  </tr>
                </thead>
                <tbody>
                  {receiptsPagination.pageItems.map((s) => (
                    <tr key={s.id}>
                      <td className="mono" style={{ fontWeight: 600 }}>{s.receiptNumber}</td>
                      <td className="pane-meta">{s.branchName}</td>
                      <td>
                        <span className="tag">{s.paymentMethod}</span>
                      </td>
                      <td className="align-right num" style={{ fontWeight: 600 }}>{formatRwf(s.totalAmount)}</td>
                      <td className="align-right pane-meta num">{formatDateTime(s.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <PaginationBar
            currentPage={receiptsPagination.safePage}
            totalPages={receiptsPagination.totalPages}
            totalItems={receiptsPagination.totalItems}
            startIndex={receiptsPagination.startIndex}
            endIndex={receiptsPagination.endIndex}
            pageSize={receiptsPageSize}
            pageSizeOptions={[5, 10]}
            itemLabel="receipts"
            onPageChange={setReceiptsPage}
            onPageSizeChange={(nextSize) => {
              setReceiptsPageSize(nextSize);
              setReceiptsPage(1);
            }}
          />
        </div>
      </div>
    </div>
  );
}
