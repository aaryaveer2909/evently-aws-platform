import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="animate-fade-in flex flex-col items-center justify-center min-h-[calc(100vh-16rem)] text-center px-6 py-20">
      <p className="font-display text-8xl font-bold text-edge mb-6 select-none">404</p>
      <h1 className="text-2xl font-display font-bold text-ink mb-3">Page not found</h1>
      <p className="text-sm text-ink-muted max-w-sm mb-8">
        The page you're looking for doesn't exist or may have been moved.
      </p>
      <div className="flex gap-3">
        <Link to="/"       className="btn-primary">Go home</Link>
        <Link to="/events" className="btn-ghost">Browse events</Link>
      </div>
    </div>
  )
}
