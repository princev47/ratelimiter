import { render, screen, fireEvent } from '@testing-library/react'
import '@testing-library/jest-dom'
import { vi } from 'vitest'
import LoginPanel from './LoginPanel'

describe('LoginPanel', () => {
  test('renders login form and toggles to register', () => {
    const onLogin = vi.fn()
    render(<LoginPanel onLogin={onLogin} />)

    expect(screen.getByText('Sign in to RateLimiter')).toBeInTheDocument()
    expect(screen.getByLabelText(/Email/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/Password/i)).toBeInTheDocument()

    fireEvent.click(screen.getByText(/Register/i))
    expect(screen.getByText('Create your account')).toBeInTheDocument()
  })
})
