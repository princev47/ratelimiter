import React, { useEffect, useState } from 'react'
import { fetchApiKeys, createApiKey, deleteApiKey } from '../api'

export default function UserApiKeys() {
  const [keys, setKeys] = useState([])
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [createdKey, setCreatedKey] = useState(null)
  const [deleting, setDeleting] = useState(null)

  useEffect(() => {
    loadKeys()
  }, [])

  async function loadKeys() {
    setLoading(true)
    try {
      const items = await fetchApiKeys()
      setKeys(items)
      setError(null)
    } catch (err) {
      console.error(err)
      setError('Unable to load API keys')
    } finally {
      setLoading(false)
    }
  }

  async function createKey() {
    setSaving(true)
    try {
      const newKey = await createApiKey({ name })
      setCreatedKey(newKey.apiKey)
      setName('')
      await loadKeys()
      setError(null)
    } catch (err) {
      console.error(err)
      setError(err.response?.data?.error || 'Failed to create API key')
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteKey(keyId) {
    if (!confirm('Are you sure you want to delete this API key?')) return
    setDeleting(keyId)
    try {
      await deleteApiKey(keyId)
      await loadKeys()
      setError(null)
    } catch (err) {
      console.error(err)
      setError(err.response?.data?.error || 'Failed to delete API key')
    } finally {
      setDeleting(null)
    }
  }

  function copyKey() {
    if (!createdKey) return
    navigator.clipboard.writeText(createdKey)
  }

  return (
    <div className="user-keys">
      <div className="section">
        <h2>API Key Management</h2>
        {error && <div className="error">{error}</div>}
        <div className="form-grid">
          <label>Name
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Key description" />
          </label>
          <button onClick={createKey} disabled={saving || !name.trim()}>{saving ? 'Creating…' : 'Create API key'}</button>
        </div>
        {createdKey && (
          <div className="created-key">
            <p><strong>New API key:</strong></p>
            <pre>{createdKey}</pre>
            <button onClick={copyKey}>Copy key</button>
          </div>
        )}
      </div>

      <div className="section">
        <h3>Your API Keys</h3>
        <button onClick={loadKeys} disabled={loading}>{loading ? 'Refreshing…' : 'Refresh'}</button>
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>API Key</th>
              <th>Created At</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {keys.length === 0 ? (
              <tr><td colSpan={5}>No keys found</td></tr>
            ) : keys.map((key) => (
              <tr key={key.id}>
                <td>{key.id}</td>
                <td>{key.name}</td>
                <td><pre>{key.apiKey}</pre></td>
                <td>{new Date(key.createdAt).toLocaleString()}</td>
                <td><button onClick={() => handleDeleteKey(key.id)} disabled={deleting === key.id} className="delete-btn">{deleting === key.id ? 'Deleting…' : 'Delete'}</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
