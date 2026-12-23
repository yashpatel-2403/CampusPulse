import { departments } from '../constants/complaints'
export default function SignupFields({ register, errors }) {
  return (
    <>
      <label className="field">
        Full name
        <input
          autoComplete="name"
          placeholder="Your full name"
          maxLength={60}
          {...register('name', { validate: (v) => !!v.trim() || 'Enter your name' })}
        />
        <small role="alert">{errors.name?.message}</small>
      </label>
      <label className="field">
        Department
        <select {...register('department', { required: 'Choose a department' })}>
          <option value="">Select department</option>
          {departments.map((dept) => (
            <option key={dept}>{dept}</option>
          ))}
        </select>
        <small role="alert">{errors.department?.message}</small>
      </label>
    </>
  )
}
