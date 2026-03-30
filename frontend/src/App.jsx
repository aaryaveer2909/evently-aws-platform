import { Routes, Route, Navigate } from 'react-router-dom'

import Layout        from './components/layout/Layout.jsx'
import AuthGuard     from './components/layout/AuthGuard.jsx'

// Public pages
import Home          from './pages/Home.jsx'
import ExploreEvents from './pages/ExploreEvents.jsx'
import EventDetail   from './pages/EventDetail.jsx'
import SubmitEvent   from './pages/SubmitEvent.jsx'
import Login         from './pages/Login.jsx'

// Admin pages
import AdminDashboard    from './pages/admin/AdminDashboard.jsx'
import AnalyticsDashboard from './pages/admin/AnalyticsDashboard.jsx'
import ReviewQueue       from './pages/admin/ReviewQueue.jsx'

// Utility
import NotFound from './pages/NotFound.jsx'

export default function App() {
  return (
    <Routes>
      {/* ── Public routes — wrapped in shared Layout ── */}
      <Route element={<Layout />}>
        <Route path="/"              element={<Home />} />
        <Route path="/events"        element={<ExploreEvents />} />
        <Route path="/events/:id"    element={<EventDetail />} />
        <Route path="/submit"        element={<SubmitEvent />} />
        <Route path="/login"         element={<Login />} />

        {/* ── Admin routes — additionally wrapped in AuthGuard ── */}
        <Route element={<AuthGuard />}>
          <Route path="/admin"             element={<Navigate to="/admin/queue" replace />} />
          <Route path="/admin/queue"       element={<ReviewQueue />} />
          <Route path="/admin/dashboard"   element={<AdminDashboard />} />
          <Route path="/admin/analytics"   element={<AnalyticsDashboard />} />
        </Route>

        {/* ── 404 ── */}
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
