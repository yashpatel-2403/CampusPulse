import { Link, useParams } from 'react-router-dom'
import { useData } from '../../hooks/useData'
import { Result, Empty } from '../../components/ui'
import ComplaintForm from '../../components/ComplaintForm'
export default function EditComplaint() {
  const { id } = useParams()
  const query = useData('/complaints/' + id)
  return (
    <Result query={query}>
      {({ complaint }) =>
        complaint.status === 'Pending' ? (
          <ComplaintForm item={complaint} />
        ) : (
          <Empty
            title="This complaint can no longer be edited"
            action={
              <Link to={'/dashboard/complaints/' + id} className="btn">
                View complaint
              </Link>
            }
          >
            You can still add details in a comment.
          </Empty>
        )
      }
    </Result>
  )
}
