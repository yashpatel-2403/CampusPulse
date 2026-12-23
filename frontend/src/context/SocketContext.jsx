import { createContext, useContext, useState, useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { io } from 'socket.io-client'
import toast from 'react-hot-toast'
import { API_ORIGIN } from '../services/api'
import { useAuth } from './AuthContext'
const SocketContext = createContext(null)
export function SocketProvider({ children }) {
  const { user } = useAuth()
  const client = useQueryClient()
  const [status, setStatus] = useState('Connecting')
  useEffect(() => {
    const socket = io(API_ORIGIN || window.location.origin, {
      auth: { token: localStorage.getItem('cp_token') },
      transports: ['websocket', 'polling'],
      tryAllTransports: true,
      reconnectionDelay: 2000,
    })
    const refresh = () => {
      for (const key of ['complaints', 'notifications'])
        client.invalidateQueries({ queryKey: [key, user._id] })
    }
    let wasConnected = false
    socket.on('connect', () => {
      setStatus('Live')
      if (wasConnected) refresh()
      wasConnected = true
    })
    socket.on('disconnect', (reason) =>
      setStatus(reason === 'io server disconnect' ? 'Session ended' : 'Reconnecting'),
    )
    socket.on('connect_error', () => setStatus('Offline'))
    socket.on('status_update', ({ title, status }) => {
      refresh()
      toast(title + ' · ' + status)
    })
    socket.on('priority_update', ({ title, priority }) => {
      refresh()
      toast(title + ' · ' + priority + ' priority')
    })
    socket.on('new_complaint', ({ complaint }) => {
      refresh()
      toast('New complaint · ' + complaint.title)
    })
    return () => {
      socket.off()
      socket.disconnect()
    }
  }, [user._id, client])
  return <SocketContext.Provider value={status}>{children}</SocketContext.Provider>
}
export const useSocket = () => useContext(SocketContext)
