import React, { useEffect, useState } from 'react';
import { Outlet, Navigate, useLocation } from 'react-router';
import { useSelector } from 'react-redux';
import { useAuthentication } from '../hooks/auth.hooks';
import AgeConsentModal from '../components/AgeConsentModal';
import { needsUserAgeConsent } from '../utils/ageValidation';

const ProtectedLayouts = () => {
  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const [loading, setLoading] = useState(true);
  const { getCurrentUserStatus } = useAuthentication();
  const location = useLocation();

  useEffect(() => {
    const verifySession = async () => {
      await getCurrentUserStatus();
      setLoading(false);
    };
    verifySession();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F5F7] text-neutral-900 flex items-center justify-center">
        <div className="w-8 h-8 border-3 border-neutral-300 border-t-black rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    if (location.pathname && location.pathname !== '/login' && location.pathname !== '/') {
      sessionStorage.setItem('redirect_after_auth', location.pathname + location.search);
    }
    return <Navigate to="/login" replace />;
  }

  if (needsUserAgeConsent(user)) {
    return (
      <div className="min-h-screen bg-[#F5F5F7] text-neutral-900">
        <AgeConsentModal isOpen={true} />
      </div>
    );
  }

  return (
    <div>
      <Outlet />
    </div>
  );
};

export default ProtectedLayouts;