import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, MapPin } from 'lucide-react'
import { Brand, CampusArt } from '../components/Brand'
import { useAuth } from '../context/AuthContext'
import { Load, Failure } from '../components/ui'
import { getErrorMessage } from '../utils/errorHandler'
import SignupFields from './SignupPage'
import './landing.css'
export default function Account({ signupMode = false }) {
  const { state } = useLocation()
  const { user, authenticate, loading, error, restore, logout } = useAuth()
  if (loading) return <Load />
  if (error)
    return (
      <div className="center-page">
        <Failure retry={restore} message="Your session couldn’t be restored." />
        <button className="text-btn" onClick={logout}>
          Sign out
        </button>
      </div>
    )
  if (user) {
    const base = user.role === 'admin' ? '/admin' : '/dashboard'
    return <Navigate replace to={state?.from?.startsWith(base + '/') ? state.from : base} />
  }
  return (
    <div className="account">
      <div className="account-art">
        <Brand />
        <div>
          <h2>
            Your campus.
            <br />
            <em>Your voice.</em>
          </h2>
        </div>
        <CampusArt lazy />
        <span>
          <MapPin size={16} />
          LD College of Engineering, Ahmedabad
        </span>
      </div>
      <main>
        <div className="account-mobile">
          <Brand />
        </div>
        <AccountForm key={String(signupMode)} signup={signupMode} authenticate={authenticate} state={state} />
      </main>
    </div>
  )
}
function AccountForm({ signup, authenticate, state }) {
  const [visible, setVisible] = useState(false)
  const [error, setError] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm()
  async function submit(values) {
    setError('')
    try {
      await authenticate(signup ? 'signup' : 'login', values)
    } catch (e) {
      setError(getErrorMessage(e))
    }
  }
  return (
    <form noValidate onSubmit={handleSubmit(submit)} className="account-form stack">
      <div>
        <span className="eyebrow">{signup ? 'Student registration' : 'LD College of Engineering'}</span>
        <h1>{signup ? 'Create your account' : 'Welcome back'}</h1>
        <p>{signup ? 'Use your email to get started.' : 'Sign in to manage your campus complaints.'}</p>
      </div>
      {signup && <SignupFields register={register} errors={errors} />}
      <label className="field">
        Email address
        <input
          autoComplete="email"
          placeholder="you@college.edu"
          type="email"
          {...register('email', {
            required: 'Enter your email address',
            maxLength: { value: 254, message: 'Email is too long' },
            pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email address' },
          })}
        />
        <small role="alert">{errors.email?.message}</small>
      </label>
      <div className="field">
        <label htmlFor="password">Password</label>
        <div className="input-icon">
          <input
            id="password"
            autoComplete={signup ? 'new-password' : 'current-password'}
            type={visible ? 'text' : 'password'}
            placeholder={signup ? 'At least 6 characters' : 'Enter your password'}
            {...register('password', {
              required: 'Enter your password',
              validate: (v) =>
                !signup ||
                (v.length >= 6 && new TextEncoder().encode(v).length <= 72) ||
                'Use at least 6 characters and at most 72 UTF-8 bytes',
            })}
          />
          <button
            type="button"
            className="icon-btn"
            aria-label={visible ? 'Hide password' : 'Show password'}
            onClick={() => setVisible(!visible)}
          >
            {visible ? <EyeOff /> : <Eye />}
          </button>
        </div>
        <small role="alert">{errors.password?.message}</small>
      </div>
      {error && (
        <p role="alert" className="error-text">
          {error}
        </p>
      )}
      <button className="btn big" disabled={isSubmitting}>
        {isSubmitting ? 'Please wait…' : signup ? 'Create account' : 'Sign in'}
        <ArrowRight />
      </button>
      <p>
        {signup ? 'Already registered?' : 'New to Campus Pulse?'}{' '}
        <Link className="text-btn" state={state} to={signup ? '/login' : '/signup'}>
          {signup ? 'Sign in' : 'Create an account'}
        </Link>
      </p>
    </form>
  )
}
