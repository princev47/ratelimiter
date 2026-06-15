import React, { useEffect, useState } from 'react'
import { fetchRateLimitConfigs, saveRateLimitConfig, deleteRateLimitConfig } from '../api'

const initialForm = { subject_type: 'api_key', subject_id: '', algorithm: 'fixed', request_limit: 100, window_seconds: 60 }

export default function RateLimitConfigs() {
  const [configs, setConfigs] = useState([])
  const [form, setForm] = useState(initialForm)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => { loadConfigs() }, [])

  async function loadConfigs() {
    setLoading(true)
    try {
      const data = await fetchRateLimitConfigs()
      setConfigs(data)
      setError(null)
    } catch (err) {
      console.error(err)
      setError('Failed to load configs')
    } finally {
      setLoading(false)
    }
  }

  function onChange(e) {
    const { name, value } = e.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  async function save() {
    setSaving(true)
    try {
      await saveRateLimitConfig({
        subject_type: form.subject_type,
        subject_id: form.subject_id || null,
        algorithm: form.algorithm,
        request_limit: Number(form.request_limit),
        window_seconds: Number(form.window_seconds)
      })
      setForm(initialForm)
      await loadConfigs()
      setError(null)
    } catch (err) {
      console.error(err)
      setError('Failed to save config')
    } finally {
      setSaving(false)
    }
  }

  async function removeConfig(id) {
    if (!window.confirm('Delete this config?')) return
    try {
      await deleteRateLimitConfig(id)
      await loadConfigs()
    } catch (err) {
      console.error(err)
      alert('Failed to delete config')
    }
  }

  return (
    <div className="rate-configs">
      <div className="section">
        <h2>Rate Limit Configs</h2>
        {error && <div className="error">{error}</div>}
        <div className="form-grid">
          <label>Subject Type
            <select name="subject_type" value={form.subject_type} onChange={onChange}>
              <option value="api_key">API Key</option>
              <option value="user">User</option>
              <option value="default">Default</option>
            </select>
          </label>
          <label>Subject ID
            <input name="subject_id" value={form.subject_id} onChange={onChange} placeholder="api_key or user id" />
          </label>
          <label>Algorithm
            <select name="algorithm" value={form.algorithm} onChange={onChange}>
              <option value="fixed">Fixed Window</option>
              <option value="sliding">Sliding Window</option>
              <option value="token">Token Bucket</option>
            </select>
          </label>
          <label>Limit
            <input type="number" name="request_limit" value={form.request_limit} onChange={onChange} min="1" />
          </label>
          <label>Window (seconds)
            <input type="number" name="window_seconds" value={form.window_seconds} onChange={onChange} min="1" />
          </label>
        </div>
        <button onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save config'}</button>
      </div>

      <div className="section">
        <h3>Existing configs</h3>
        <button onClick={loadConfigs} disabled={loading}>{loading ? 'Refreshing…' : 'Refresh'}</button>
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Subject</th>
              <th>Algorithm</th>
              <th>Limit</th>
              <th>Window</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {configs.length === 0 ? (
              <tr><td colSpan={6}>No configs found</td></tr>
            ) : configs.map((row) => (
              <tr key={row.id}>
                <td>{row.id}</td>
                <td>{`${row.subject_type}${row.subject_id ? `:${row.subject_id}` : ''}`}</td>
                <td>{row.algorithm}</td>
                <td>{row.request_limit}</td>
                <td>{row.window_seconds}</td>
                <td><button onClick={() => removeConfig(row.id)}>Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
