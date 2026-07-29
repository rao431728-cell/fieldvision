import { BrowserRouter, Routes, Route, Link, NavLink } from 'react-router-dom'
import Dashboard from './pages/Dashboard'
import Upload from './pages/Upload'
import FootageReport from './pages/FootageReport'
import Progress from './pages/Progress'

function TopBar() {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-bg/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
        <div className="flex items-center gap-8">
          <Link to="/" className="text-lg font-bold tracking-[0.25em] text-text">
            FIELD<span className="text-lime">VISION</span>
          </Link>
          <nav className="flex gap-1">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                  isActive ? 'text-lime' : 'text-secondary hover:text-text'
                }`
              }
            >
              Footage
            </NavLink>
            <NavLink
              to="/progress"
              className={({ isActive }) =>
                `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                  isActive ? 'text-lime' : 'text-secondary hover:text-text'
                }`
              }
            >
              Progress
            </NavLink>
          </nav>
        </div>
        <Link
          to="/upload"
          className="rounded-xl bg-lime px-4 py-2 text-sm font-semibold text-bg transition-opacity hover:opacity-90"
        >
          + Upload Footage
        </Link>
      </div>
    </header>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-bg text-text">
        <TopBar />
        <main className="pt-8">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/upload" element={<Upload />} />
            <Route path="/session/:id" element={<FootageReport />} />
            <Route path="/progress" element={<Progress />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}
