import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="mt-2 text-stone-600">The page you are looking for does not exist.</p>
      <Link to="/tickets" className="mt-4 font-medium text-amber-800 hover:underline">
        Go to my tickets
      </Link>
    </div>
  )
}
