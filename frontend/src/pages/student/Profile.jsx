import { useForm } from 'react-hook-form'
import { Check } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../../context/AuthContext'
import api from '../../services/api'
import { Avatar, PageHeader } from '../../components/ui'
import { departments, formatDate } from '../../constants/complaints'
import { getErrorMessage } from '../../utils/errorHandler'
const values = ({ name, department, profilePhoto }) => ({
  name,
  department: department || '',
  profilePhoto: profilePhoto || '',
})
export default function Profile() {
  const { user, updateUser } = useAuth()
  const {
    register,
    handleSubmit,
    reset,
    formState: { isSubmitting, isDirty, errors },
  } = useForm({ defaultValues: values(user) })
  const save = async (fields) => {
    try {
      const { data } = await api.put('/auth/profile', fields)
      updateUser(data.user)
      reset(values(data.user))
      toast.success('Profile saved')
    } catch (e) {
      toast.error(getErrorMessage(e))
    }
  }
  return (
    <div className="stack">
      <PageHeader title="My profile" subtitle="Manage your contact details and campus identity." />
      <div className="split">
        <form className="panel stack" onSubmit={handleSubmit(save)}>
          <h2>Personal information</h2>
          <label className="field">
            Full name
            <input
              {...register('name', { validate: (v) => !!v.trim() || 'Enter your name' })}
              maxLength={60}
              required
              autoComplete="name"
            />
            <small role="alert">{errors.name?.message}</small>
          </label>
          <label className="field">
            Email address
            <input disabled value={user.email} />
          </label>
          <label className="field">
            Department
            <select {...register('department')}>
              <option value="">Choose a department</option>
              {[...new Set([...departments, user.department].filter(Boolean))].map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </label>
          <label className="field">
            Profile photo URL
            <input type="url" placeholder="https://…" maxLength={2048} {...register('profilePhoto')} />
            <small>Leave blank to use your initials.</small>
          </label>
          <div className="actions end">
            <button
              type="button"
              className="btn secondary"
              onClick={() => reset()}
              disabled={!isDirty || isSubmitting}
            >
              Discard
            </button>
            <button className="btn" disabled={!isDirty || isSubmitting}>
              <Check />
              {isSubmitting ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </form>
        <section className="panel profile-card">
          <Avatar user={user} />
          <h2>{user.name}</h2>
          <p className="muted">{user.department || 'LD College of Engineering'}</p>
          <span className="pill purple">Student</span>
          {user.createdAt && <p className="small muted">Joined {formatDate(user.createdAt)}</p>}
        </section>
      </div>
    </div>
  )
}
