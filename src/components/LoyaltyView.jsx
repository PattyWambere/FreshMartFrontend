import { useEffect, useMemo, useState } from 'react';
import { formatRwf } from '../utils/format.js';
import { paginateItems } from '../utils/pagination.js';
import { PaginationBar } from './PaginationBar.jsx';

export function LoyaltyView({ customers, onCreateCustomer }) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setPage(1);
  }, [search]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return customers.filter((c) => (
      !term ||
      c.fullName.toLowerCase().includes(term) ||
      c.loyaltyCode.toLowerCase().includes(term) ||
      c.phone.toLowerCase().includes(term)
    ));
  }, [customers, search]);

  const pagination = useMemo(
    () => paginateItems(filtered, page, pageSize),
    [filtered, page, pageSize]
  );

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onCreateCustomer({ fullName, phone, email });
      setFullName('');
      setPhone('');
      setEmail('');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="workspace-split-form">
      <form className="pane-left-form" onSubmit={handleSubmit}>
        <div className="pane-header">
          <div>
            <h2 className="pane-title">Enroll Loyalty Member</h2>
            <span className="pane-meta">+20 welcome pts (1,000 RWF)</span>
          </div>
        </div>

        <div className="pane-body">
          <div className="form-grid">
            <div className="field">
              <label>Full Name</label>
              <input
                required
                className="input"
                placeholder="Chantal Mukeshimana"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
            <div className="field">
              <label>Phone Number</label>
              <input
                required
                className="input mono"
                placeholder="+250 788 000 000"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <div className="field">
              <label>Email (Optional)</label>
              <input
                type="email"
                className="input"
                placeholder="chantal@example.rw"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Enrolling...' : 'Enroll Member'}
            </button>
          </div>
        </div>
      </form>

      <section className="pane">
        <div className="pane-header">
          <div>
            <h2 className="pane-title">Loyalty Directory</h2>
            <span className="pane-meta num">
              {filtered.length} members · 1 pt / 1,000 RWF · 1 pt = 50 RWF
            </span>
          </div>
          <input
            type="search"
            className="input search-inline"
            placeholder="Search name, code, phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th style={{ width: '104px' }}>Code</th>
                <th>Member</th>
                <th>Phone</th>
                <th>Tier</th>
                <th className="align-right">Points</th>
                <th className="align-right">Total Spent</th>
              </tr>
            </thead>
            <tbody>
              {pagination.pageItems.map((c) => (
                <tr key={c.id}>
                  <td className="mono" style={{ fontWeight: 600 }}>{c.loyaltyCode}</td>
                  <td style={{ fontWeight: 500 }}>{c.fullName}</td>
                  <td className="mono pane-meta">{c.phone}</td>
                  <td>
                    <span
                      className={`tag ${
                        c.tier === 'Gold'
                          ? 'tag-warn'
                          : c.tier === 'Silver'
                          ? 'tag-accent'
                          : ''
                      }`}
                    >
                      {c.tier}
                    </span>
                  </td>
                  <td className="align-right num" style={{ fontWeight: 600 }}>{c.points} pts</td>
                  <td className="align-right num" style={{ fontWeight: 600 }}>{formatRwf(c.totalSpent)}</td>
                </tr>
              ))}
              {pagination.totalItems === 0 && (
                <tr>
                  <td colSpan={6} className="empty-state">
                    No loyalty members match "{search}".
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
          pageSizeOptions={[10, 20, 50]}
          itemLabel="members"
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
