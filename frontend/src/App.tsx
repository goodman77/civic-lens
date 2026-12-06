import { BrowserRouter, Routes, Route, Navigate, useParams } from "react-router-dom"
import ProtectedRoute from "./components/ProtectedRoute"
import DashboardLayout from "./components/dashboard/DashboardLayout"
import PublicLayout from "./components/layout/PublicLayout"
import { ROUTES } from "./routes"
import AboutPage from "./pages/AboutPage"
import CommunityPage from "./pages/CommunityPage"
import ContactPage from "./pages/ContactPage"
import DashboardPage from "./pages/DashboardPage"
import ForgotPasswordPage from "./pages/ForgotPasswordPage"
import HomePage from "./pages/HomePage"
import LoginPage from "./pages/LoginPage"
import NotFoundPage from "./pages/NotFoundPage"
import RegisterPage from "./pages/RegisterPage"
import NewReportPage from "./pages/NewReportPage"
import ReportDetailsPage from "./pages/ReportDetailsPage"
import ReportsPage from "./pages/ReportsPage"
import SettingsPage from "./pages/SettingsPage"
import StatusRequestsPage from "./pages/StatusRequestsPage"
import StaffUsersPage from "./pages/StaffUsersPage"

// Old /issues/:id links (bookmarks) keep working by forwarding to /reports/:id
function LegacyIssueRedirect() {
  const { id = "" } = useParams<{ id: string }>()
  return <Navigate to={ROUTES.report(id)} replace />
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public pages share the public header and footer */}
        <Route element={<PublicLayout />}>
          <Route path={ROUTES.home} element={<HomePage />} />
          <Route path={ROUTES.about} element={<AboutPage />} />
          <Route path={ROUTES.contact} element={<ContactPage />} />
          <Route path={ROUTES.login} element={<LoginPage />} />
          <Route path={ROUTES.register} element={<RegisterPage />} />
          <Route path={ROUTES.forgotPassword} element={<ForgotPasswordPage />} />
        </Route>

        {/* Signed-in pages: must have a token, and share the dashboard sidebar layout */}
        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
            <Route path={ROUTES.dashboard} element={<DashboardPage />} />
            <Route path={ROUTES.reports} element={<ReportsPage />} />
            {/* Static "new" wins over the ":id" route below (React Router ranks static segments first) */}
            <Route path={ROUTES.newReport} element={<NewReportPage />} />
            <Route path="/reports/:id" element={<ReportDetailsPage />} />
            <Route path={ROUTES.community} element={<CommunityPage />} />
            <Route path={ROUTES.statusRequests} element={<StatusRequestsPage />} />
            <Route path={ROUTES.staffUsers} element={<StaffUsersPage />} />
            <Route path={ROUTES.settings} element={<SettingsPage />} />
          </Route>
        </Route>

        {/* The /issues URLs from the first version of the app now live under /reports */}
        <Route path="/issues" element={<Navigate to={ROUTES.reports} replace />} />
        <Route path="/issues/new" element={<Navigate to={ROUTES.newReport} replace />} />
        <Route path="/issues/:id" element={<LegacyIssueRedirect />} />

        {/* Anything else gets a real 404 page inside the public layout */}
        <Route element={<PublicLayout />}>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
