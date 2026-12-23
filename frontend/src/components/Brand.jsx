import { Link } from 'react-router-dom'
import logo from '../assets/favicon.svg'
import students from '../assets/students.webp'

export function Brand() {
  return (
    <Link className="brand" to="/" aria-label="Campus Pulse home">
      <img width="44" height="44" src={logo} alt="" />
      <span>
        Campus<span>Pulse</span>
      </span>
    </Link>
  )
}

export function CampusArt({ lazy = false }) {
  return (
    <div className="campus-art" aria-hidden="true">
      <img
        src={students}
        alt=""
        width="1402"
        height="1122"
        loading={lazy ? 'lazy' : 'eager'}
        fetchpriority={lazy ? 'auto' : 'high'}
      />
    </div>
  )
}
