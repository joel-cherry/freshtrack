import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext';
import Spinner from './Spinner';

export function RequireAuth() {
  const { user, checking } = useAuth();
  const location = useLocation();
  if (checking) return <Spinner fullPage />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  return <Outlet />;
}

export function GuestOnly() {
  const { user, checking } = useAuth();
  if (checking) return <Spinner fullPage />;
  if (user) return <Navigate to="/" replace />;
  return <Outlet />;
}
