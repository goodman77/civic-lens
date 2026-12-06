import { Navigate, Outlet } from "react-router-dom"
import { isLoggedIn } from "../api/token"
import { ROUTES } from "../routes"

// Layout route: renders the nested routes only when a token exists; otherwise sends the user to /login.
// The server still checks the token on every request, this only decides what the browser shows.
export default function ProtectedRoute() {
  if (!isLoggedIn()) {
    return <Navigate to={ROUTES.login} replace />
  }
  return <Outlet />
}
