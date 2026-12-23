import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import api from '../services/api'
const AuthContext = createContext(null)
const currentToken = () => localStorage.getItem('cp_token')
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(() => !!currentToken())
  const [error, setError] = useState(false)
  const client = useQueryClient()
  const logout = useCallback(() => {
    localStorage.removeItem('cp_token')
    client.clear()
    setUser(null)
    setError(false)
    setLoading(false)
  }, [client])
  const restore = useCallback(
    async (signal) => {
      const token = currentToken()
      if (!token) return
      setLoading(true)
      setError(false)
      try {
        const { data } = await api.get('/auth/me', { signal })
        if (!signal?.aborted && token === currentToken()) setUser(data.user)
      } catch (err) {
        if (signal?.aborted || token !== currentToken()) return
        if (err.response?.status === 401) logout()
        else setError(true)
      } finally {
        if (!signal?.aborted && token === currentToken()) setLoading(false)
      }
    },
    [logout],
  )
  useEffect(() => {
    const controller = new AbortController()
    restore(controller.signal)
    const sync = (e) => {
      if (e.key === 'cp_token' || e.key === null) window.location.reload()
    }
    window.addEventListener('storage', sync)
    return () => {
      controller.abort()
      window.removeEventListener('storage', sync)
    }
  }, [restore])
  const authenticate = async (action, values) => {
    const { data } = await api.post('/auth/' + action, values)
    localStorage.setItem('cp_token', data.token)
    client.clear()
    setError(false)
    setUser(data.user)
    setLoading(false)
  }
  return (
    <AuthContext.Provider
      value={{ user, loading, error, restore: () => restore(), authenticate, logout, updateUser: setUser }}
    >
      {children}
    </AuthContext.Provider>
  )
}
export const useAuth = () => useContext(AuthContext)
