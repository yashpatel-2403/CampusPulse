import { useSocket } from '../context/SocketContext'
export default function ConnectionStatus() {
  const status = useSocket()
  return (
    <span className={'connection ' + (status === 'Live' ? 'online' : '')} role="status">
      <i />
      {status === 'Live' ? 'Live updates' : status}
    </span>
  )
}
