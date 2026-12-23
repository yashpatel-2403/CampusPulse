import { useSearchParams } from 'react-router-dom'
import ComplaintForm from '../../components/ComplaintForm'
import { categoryNames } from '../../constants/complaints'
export default function NewComplaint() {
  const [params] = useSearchParams()
  const category = params.get('category')
  return <ComplaintForm initialCategory={categoryNames.includes(category) ? category : ''} />
}
