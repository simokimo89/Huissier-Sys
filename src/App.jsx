import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ToastContainer from './components/Toast';
import { ConfirmProvider } from './context/ConfirmContext';
import ConfirmDialog from './components/ConfirmDialog';
import MainLayout from './layouts/MainLayout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Files from './pages/Files';
import Reports from './pages/Reports';
import Accounting from './pages/Accounting';
import Signature from './pages/Signature';
import Settings from './pages/Settings';
import Users from './pages/Users';
import ProtectedRoute from './components/ProtectedRoute';
import { getRouteRoles } from './config/routes';

function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen text-slate-500 dark:text-slate-400">
      <svg className="w-16 h-16 mb-4" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
      </svg>
      <h2 className="text-xl font-bold text-slate-700 dark:text-slate-300 mb-2">الصفحة غير موجودة</h2>
      <p className="mb-6">عذراً، الصفحة التي تبحث عنها غير متوفرة</p>
      <a href="/" className="btn-primary">العودة إلى الرئيسية</a>
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
          <ConfirmProvider>
        <Router>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <MainLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Dashboard />} />
              <Route path="files" element={<Files />} />
              <Route path="reports" element={<Reports />} />
              <Route path="accounting" element={<Accounting />} />
              <Route path="signature" element={
                <ProtectedRoute allowedRoles={getRouteRoles('/signature')}>
                  <Signature />
                </ProtectedRoute>
              } />
              <Route path="users" element={
                <ProtectedRoute allowedRoles={getRouteRoles('/users')}>
                  <Users />
                </ProtectedRoute>
              } />
              <Route path="settings" element={<Settings />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
          <ToastContainer />
          <ConfirmDialog />
        </Router>
          </ConfirmProvider>
        </ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
