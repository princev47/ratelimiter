import React, { useState, useEffect } from 'react'
import { fetchAuditLogs } from '../api'

function formatDate(d) {
  if (!d) return ''
  return new Date(d).toISOString().slice(0, 19).replace('T', ' ')
}

export default function AuditLogs() {
  const [filters, setFilters] = useState({ actor: '', action: '', from: '', to: '' })
  const [page, setPage] = useState(1)
  const [pageSize] = useState(25)
  const [data, setData] = useState({ items: [], total: 0 })
  const [loading, setLoading] = useState(false)

  useEffect(() => { fetchPage(1) }, [])

  async function fetchPage(p = 1) {
    setLoading(true)
    try {
      const params = { page: p, pageSize }
      if (filters.actor) params.actor = filters.actor
      if (filters.action) params.action = filters.action
      if (filters.from) params.from = filters.from
      if (filters.to) params.to = filters.to

      const res = await fetchAuditLogs(params)
      setData({ items: res.items || [], total: res.total || 0 })
      setPage(p)
    } catch (err) {
      console.error(err)
      alert('Failed to fetch audit logs (check console)')
    } finally {
      setLoading(false)
    }
  }

  function onChange(e) { setFilters({ ...filters, [e.target.name]: e.target.value }) }

  return (
    <div className="audit-logs">
      <div className="controls">
        <label>Actor ID <input name="actor" value={filters.actor} onChange={onChange} /></label>
        <label>Action <input name="action" value={filters.action} onChange={onChange} /></label>
        <label>From <input type="date" name="from" value={filters.from} onChange={onChange} /></label>
        <label>To <input type="date" name="to" value={filters.to} onChange={onChange} /></label>
        <button onClick={() => fetchPage(1)}>Search</button>
        <button onClick={() => { localStorage.removeItem('token'); alert('Token cleared') }}>Clear Token</button>
      </div>

      <div style={{ marginTop: 12 }}>
        <small>Logged in as admin. Use the login panel to authenticate and manage audit logs.</small>
      </div>

      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Actor</th>
            <th>Action</th>
            <th>Details</th>
            <th>Created At</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr><td colSpan={5}>Loading…</td></tr>
          ) : data.items.length === 0 ? (
            <tr><td colSpan={5}>No results</td></tr>
          ) : data.items.map(row => (
            <tr key={row.id}>
              <td>{row.id}</td>
              <td>{row.actor_user_id}</td>
              <td>{row.action}</td>
              <td><pre>{JSON.stringify(row.details, null, 2)}</pre></td>
              <td>{formatDate(row.created_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="pagination">
        <button disabled={page <= 1} onClick={() => fetchPage(page - 1)}>Prev</button>
        <span>Page {page} — Total {data.total}</span>
        <button disabled={page * pageSize >= data.total} onClick={() => fetchPage(page + 1)}>Next</button>
      </div>
    </div>
  )
}
