import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'
export function useData(path, group = 'complaints', options = {}) {
  const { user } = useAuth()
  return useQuery({
    queryKey: [group, user._id, path],
    queryFn: async ({ signal }) => (await api.get(path, { signal })).data,
    ...options,
  })
}
export function useRefresh() {
  const client = useQueryClient()
  return () =>
    Promise.all(
      ['complaints', 'notifications'].map((group) => client.invalidateQueries({ queryKey: [group] })),
    )
}
