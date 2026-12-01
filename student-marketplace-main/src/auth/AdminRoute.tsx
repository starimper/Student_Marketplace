import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from './AuthContext';
import { ProtectedRoute } from './ProtectedRoute';
import { strings } from '../i18n/strings';

/**
 * Admin pages: the user must be logged in AND have role "admin".
 * This only hides the UI — the real protection is on the server (/api/admin/** requires ROLE_ADMIN,
 * so even a student who opens /admin by hand gets 403 from every admin request).
 */
export const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  return (
    <ProtectedRoute>
      {user?.role === 'admin' ? (
        children
      ) : (
        <div className="max-w-md mx-auto mt-16 text-center">
          <ShieldAlert className="w-12 h-12 mx-auto text-coral-500 mb-4" />
          <h1 className="text-xl font-bold text-ink-900 mb-2">403</h1>
          <p className="text-ink-600">{strings.admin.accessDenied}</p>
        </div>
      )}
    </ProtectedRoute>
  );
};
