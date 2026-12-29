import { useSelector } from 'react-redux'
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import { selectCurrentUser } from './features/authSlice.js'
import AuthPage from './pages/AuthPage.jsx'
import ExpensePage from './pages/ExpensePage.jsx'
import GroupPage from './pages/GroupPage.jsx'
import GroupsPage from './pages/GroupsPage.jsx'
import NewGroupPage from './pages/NewGroupPage.jsx'

function RequireUser() {
  const user = useSelector(selectCurrentUser)
  const location = useLocation()
  return user ? <Layout /> : <Navigate to="/login" replace state={{ from: location.pathname }} />
}

function GuestOnly() {
  const user = useSelector(selectCurrentUser)
  const location = useLocation()
  return user ? <Navigate to={location.state?.from ?? '/groups'} replace /> : <Outlet />
}

export default function App() {
  return (
    <Routes>
      <Route element={<GuestOnly />}>
        <Route path="/login" element={<AuthPage key="login" mode="login" />} />
        <Route path="/register" element={<AuthPage key="register" mode="register" />} />
      </Route>
      <Route element={<RequireUser />}>
        <Route path="/groups" element={<GroupsPage />} />
        <Route path="/groups/new" element={<NewGroupPage />} />
        <Route path="/groups/:groupId" element={<GroupPage />} />
        <Route path="/groups/:groupId/expenses/new" element={<ExpensePage />} />
        <Route path="/groups/:groupId/expenses/:expenseId" element={<ExpensePage />} />
      </Route>
      <Route path="*" element={<Navigate to="/groups" replace />} />
    </Routes>
  )
}
