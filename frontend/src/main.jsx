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
import RouteFallback from './components/RouteFallback.jsx';

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || '688354520370-361b7iokn0jsar81er54lrvt6lmd4v56.apps.googleusercontent.com';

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
