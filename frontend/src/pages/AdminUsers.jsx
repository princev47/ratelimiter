import React, { useEffect, useState } from 'react'
import { fetchAllUsers, updateUserAdminStatus } from '../api'

export default function AdminUsers() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [updating, setUpdating] = useState(null)

  useEffect(() => {
    loadUsers()
  }, [])

  async function loadUsers() {
    setLoading(true)
    try {
      const items = await fetchAllUsers()
      setUsers(items)
      setError(null)
    } catch (err) {
      console.error(err)
      setError('Unable to load users')
    } finally {
      setLoading(false)
    }
  }

  async function handleToggleAdmin(userId, currentStatus) {
    const newStatus = !currentStatus
    const action = newStatus ? 'promote' : 'demote'
    
    if (!confirm(`Are you sure you want to ${action} this user?`)) return
    
    setUpdating(userId)
    try {
      await updateUserAdminStatus(userId, newStatus)
      await loadUsers()
      setError(null)
    } catch (err) {
      console.error(err)
      const errMsg = err.response?.data?.error || 'Failed to update user'
      setError(errMsg)
    } finally {
      setUpdating(null)
    }
  }

  if (loading) return <div className="admin-users"><p>Loading users...</p></div>

  return (
    <div className="admin-users">
      <div className="section">
        <h2>User Management</h2>
        {error && <div className="error">{error}</div>}
        <button onClick={loadUsers} disabled={loading}>{loading ? 'Refreshing…' : 'Refresh'}</button>
        
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Email</th>
              <th>Name</th>
              <th>Admin</th>
              <th>Created</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {users.length === 0 ? (
              <tr><td colSpan={6}>No users found</td></tr>
            ) : users.map((user) => (
              <tr key={user.id}>
                <td>{user.id}</td>
                <td>{user.email}</td>
                <td>{user.name || 'N/A'}</td>
                <td><span className={user.isAdmin ? 'badge-admin' : 'badge-user'}>{user.isAdmin ? 'Yes' : 'No'}</span></td>
                <td>{new Date(user.createdAt).toLocaleDateString()}</td>
                <td>
                  <button 
                    onClick={() => handleToggleAdmin(user.id, user.isAdmin)}
                    disabled={updating === user.id}
                    className={user.isAdmin ? 'demote-btn' : 'promote-btn'}
                  >
                    {updating === user.id ? 'Updating…' : (user.isAdmin ? 'Demote' : 'Promote')}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
