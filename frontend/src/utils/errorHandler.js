export function getErrorMessage(error) {
  if (error.code === 'ECONNABORTED') return 'The request timed out. Check your connection and try again.'
  if (error.code === 'ERR_NETWORK') return 'Connection unavailable. Please try again.'
  return error.response?.data?.message || error.message || 'Something went wrong. Please try again.'
}
