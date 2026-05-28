import { useEffect } from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import { config } from '@/config';
import OperationalState from '@/components/ui/OperationalState';

const DefaultFallback = () => (
  <div className="fixed inset-0 flex items-center justify-center">
    <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
  </div>
);

export default function ProtectedRoute({ allowedRoles, fallback = <DefaultFallback />, unauthenticatedElement }) {
  const { user, isAuthenticated, isLoadingAuth, authChecked, authError, checkUserAuth } = useAuth();

  useEffect(() => {
    if (!authChecked && !isLoadingAuth) {
      checkUserAuth();
    }
  }, [authChecked, isLoadingAuth, checkUserAuth]);

  // If a specific role is required (like admin), ALWAYS enforce auth
  if (!config.enableAuth && !allowedRoles) {
    return <Outlet />;
  }

  if (isLoadingAuth || !authChecked) {
    return fallback;
  }

  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    }
    return unauthenticatedElement || <Navigate to="/login" replace />;
  }

  if (!isAuthenticated) {
    return unauthenticatedElement || <Navigate to="/login" replace />;
  }

  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    return (
      <OperationalState
        status="access_restricted"
        code="403"
        title="Access Restricted"
        description="You do not have the required permissions to view this secure administrative route. If you think this is a mistake, contact your supervisor."
        actionLabel="Return Home"
        onAction={() => window.location.href = '/'}
        theme="light"
      />
    );
  }

  return <Outlet />;
}
