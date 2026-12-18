import { Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import Routes from './App.jsx';
import { RouterProvider } from 'react-router';
import { Provider } from 'react-redux';
import { Store } from './store/Store.js';
import { Toaster } from 'sonner';
import { GoogleOAuthProvider } from '@react-oauth/google';
import CookieConsentBanner from './components/CookieConsentBanner.jsx';

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || '688354520370-361b7iokn0jsar81er54lrvt6lmd4v56.apps.googleusercontent.com';

const RouteFallback = () => (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#F5F5F7] text-[#1D1D1F]">
        <div className="flex flex-col items-center gap-3">
            <div className="w-7 h-7 rounded-full border-2 border-neutral-300 border-t-neutral-900 animate-spin" />
            <span className="text-xs font-medium text-[#52525B] tracking-tight">Loading weeChat...</span>
        </div>
    </div>
);

createRoot(document.getElementById('root')).render(
    <GoogleOAuthProvider clientId={googleClientId}>
        <Provider store={Store}>
            <Toaster position="top-right" theme="dark" />
            <Suspense fallback={<RouteFallback />}>
                <RouterProvider router={Routes} />
            </Suspense>
            <CookieConsentBanner />
        </Provider>
    </GoogleOAuthProvider>
);
