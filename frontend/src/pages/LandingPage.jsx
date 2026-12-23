import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  MapPin,
  Menu,
  X,
  ClipboardList,
  Camera,
  MapPinned,
  BellRing,
  Plus,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { Brand, CampusArt } from '../components/Brand'
import { categories, categoryLabel, categoryNames } from '../constants/complaints'
import './landing.css'

const sections = [
  ['home', 'Home'],
  ['categories', 'Categories'],
  ['how', 'How it works'],
  ['faq', 'FAQs'],
]
const steps = [
  [Camera, 'Share the details', 'Pick a category and tell us what happened. Add a photo if it helps.'],
  [MapPinned, 'Mark the location', 'Drop a pin on the campus map or select the building from the list.'],
  [
    BellRing,
    'Follow the fix',
    'Track status changes, reply to the campus team and get a notification when the issue is resolved.',
  ],
]
const questions = [
  [
    'Who can use Campus Pulse?',
    'Campus Pulse is built for students and administrators at LD College of Engineering, Ahmedabad. Create a student account to report a problem.',
  ],
  [
    'Do I need a photo or GPS access?',
    'No. You can choose a building manually. Photos are optional, and the map lets you place a pin without sharing your device location.',
  ],
  [
    'Who can see my complaint?',
    'You and campus administrators can view it. Administrators can see your contact information, assign the issue and update its priority.',
  ],
  [
    'Can I change a submitted complaint?',
    'You can edit or delete a pending complaint from My complaints. Once work starts, add a comment to share more details.',
  ],
]
export default function LandingPage() {
  const { user } = useAuth()
  const [menu, setMenu] = useState(false)
  const menuToggle = useRef(null)
  const mainNav = useRef(null)
  const [all, setAll] = useState(false)
  const [active, setActive] = useState('home')
  const admin = user?.role === 'admin'
  const home = admin ? '/admin' : '/dashboard'
  const issue = admin ? '/admin/complaints' : '/dashboard/complaints/new'
  useEffect(() => {
    if (menu) mainNav.current?.querySelector('a')?.focus({ preventScroll: true })
  }, [menu])
  useEffect(() => {
    const update = () =>
      setActive(
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 1
          ? 'faq'
          : sections
              .filter(([id]) => document.getElementById(id)?.getBoundingClientRect().top <= 135)
              .at(-1)?.[0] || 'home',
      )
    update()
    const outside = (e) => {
      if (!e.target.closest('.public-header')) setMenu(false)
    }
    window.addEventListener('scroll', update, { passive: true })
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    return () => {
      window.removeEventListener('scroll', update)
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
    }
  }, [])
  return (
    <div id="home" className="home">
      <header
        className="public-header"
        onKeyDown={(event) => {
          if (menu && event.key === 'Escape') {
            setMenu(false)
            menuToggle.current?.focus()
          }
        }}
      >
        <div className="wrap">
          <Brand />
          <nav ref={mainNav} id="main-nav" aria-label="Main" className={menu ? 'expanded' : ''}>
            {sections.map(([id, label]) => (
              <a
                key={id}
                href={'#' + id}
                aria-current={active === id ? 'location' : undefined}
                onClick={() => setMenu(false)}
              >
                {label}
              </a>
            ))}
            {!user && (
              <Link className="hidden small-signup" to="/signup">
                Get started
              </Link>
            )}
          </nav>
          <div className="actions">
            {!user && (
              <Link className="sign-in" to="/login">
                Sign in
              </Link>
            )}
            <Link className="btn" to={user ? home : '/signup'}>
              {user ? 'Dashboard' : 'Get started'}
              <ArrowUpRight />
            </Link>
            <button
              ref={menuToggle}
              aria-controls="main-nav"
              aria-expanded={menu}
              aria-label={menu ? 'Close navigation' : 'Open navigation'}
              className="mobile-nav icon-btn"
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <main>
        <section className="hero">
          <div className="wrap hero-inner">
            <div className="hero-copy">
              <div className="campus-label">
                <MapPin size={16} strokeWidth={2.5} />
                LD College of Engineering, Ahmedabad
              </div>
              <h1>
                Your campus.
                <br />
                <em>
                  Your{' '}
                  <span>
                    voice.
                    <svg viewBox="0 0 275 24" preserveAspectRatio="none" aria-hidden="true">
                      <path
                        d="M4 17Q107 -4 270 10M43 21Q135 8 228 14"
                        fill="none"
                        stroke="#ffbf28"
                        strokeWidth="6"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                  <svg className="rays" viewBox="0 0 56 50" aria-hidden="true">
                    <path
                      d="M7 25 13 4M20 31 41 12M26 44 50 41"
                      stroke="currentColor"
                      strokeWidth="6"
                      fill="none"
                      strokeLinecap="round"
                    />
                  </svg>
                </em>
              </h1>
              <p>
                Spot a problem on campus? Report it in a few clicks and follow the fix from start to finish.
              </p>
              <div className="actions">
                <Link className="btn big" to={issue}>
                  {admin ? 'Manage complaints' : 'Report an issue'}
                  <ArrowRight />
                </Link>
                <Link className="btn secondary big" to={admin ? '/admin/heatmap' : home + '/complaints'}>
                  {admin ? <MapPinned /> : <ClipboardList />}
                  {admin ? 'Campus heatmap' : 'Track a complaint'}
                </Link>
              </div>
            </div>
            <CampusArt />
          </div>
        </section>
        <section id="categories" className="wrap public-section categories">
          <div className="between">
            <h2>{admin ? 'Browse by category' : 'What needs fixing?'}</h2>
            <button
              className="text-btn"
              aria-controls="category-links"
              aria-expanded={all}
              onClick={() => setAll(!all)}
            >
              {all ? 'Show fewer' : 'View all categories'}
              {all ? <ChevronUp /> : <ArrowRight />}
            </button>
          </div>
          <div className="category-grid" id="category-links">
            {categoryNames.slice(0, all ? undefined : 6).map((name) => {
              const [Icon, tone] = categories[name]
              return (
                <Link key={name} className={tone} to={issue + '?category=' + name}>
                  <Icon className="category-symbol" strokeWidth={2.35} />
                  <strong>{categoryLabel(name)}</strong>
                  <ArrowUpRight className="corner" />
                </Link>
              )
            })}
          </div>
        </section>
        <section id="how" className="how public-section">
          <div className="wrap">
            <span className="eyebrow">How it works</span>
            <h2>
              From report to <em>resolution.</em>
            </h2>
            <div className="steps">
              {steps.map(([Icon, title, desc], i) => (
                <article key={title}>
                  <div className="between">
                    <Icon size={32} />
                    <span>0{i + 1}</span>
                  </div>
                  <h3>{title}</h3>
                  <p>{desc}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
        <section className="wrap public-section faq" id="faq">
          <div>
            <span className="eyebrow">FAQs</span>
            <h2>Common questions</h2>
          </div>
          <div>
            {questions.map(([question, answer]) => (
              <details name="faq" key={question}>
                <summary>
                  {question}
                  <Plus />
                </summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <footer className="wrap between">
        <Brand />
        <small>© {new Date().getFullYear()} Campus Pulse · LDCE, Ahmedabad</small>
        <a className="text-btn" href="#home">
          Back to top <ChevronUp />
        </a>
      </footer>
    </div>
  )
}
