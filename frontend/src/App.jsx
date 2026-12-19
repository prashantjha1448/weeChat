import { lazy } from "react";
import { createBrowserRouter, Navigate } from "react-router";

// Layouts (eager for instant shell transitions)
import PublicLayouts from "./layouts/PublicLayouts";
import ProtectedLayouts from "./layouts/ProtectedLayouts";
import AppLayout from "./layouts/AppLayout";
import CallLayout from "./layouts/CallLayout";
import AuthLayout from "./layouts/AuthLayout";
import AdminLayout from "./layouts/AdminLayout";
import JoinRoomRedirect from "./components/JoinRoomRedirect";

// Code-Split Route Components (React.lazy for faster initial load)
const Publicpage = lazy(() => import("./pages/Publicpage"));
const Home = lazy(() => import("./pages/HomePage"));
const ProfilePage = lazy(() => import("./pages/ProfilePage"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));
const HistoryPage = lazy(() => import("./pages/HistoryPage"));
const SupportPage = lazy(() => import("./pages/SupportPage"));
const AdminPage = lazy(() => import("./pages/AdminPage"));
const VideoCallScreen = lazy(() => import("./components/VideoCallScreen"));
const Register = lazy(() => import("./components/Register"));
const Login = lazy(() => import("./components/Login"));
const ForgotPassword = lazy(() => import("./components/ForgotPassword"));
const RoomsDashboardPage = lazy(() => import("./pages/RoomsDashboardPage"));
const CustomRoomView = lazy(() => import("./components/CustomRoomView"));
const MatchPage = lazy(() => import("./pages/MatchPage"));
const SafetyCenterPage = lazy(() => import("./pages/SafetyCenterPage"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage"));

// Settings Features & Sub-pages (lazy)
const AccountSecuritySettings = lazy(() => import("./features/settings/AccountSecuritySettings"));
const MatchPreferencesSettings = lazy(() => import("./features/settings/MatchPreferencesSettings"));
const CallSettingsSettings = lazy(() => import("./features/settings/CallSettingsSettings"));
const PrivacySafetySettings = lazy(() => import("./features/settings/PrivacySafetySettings"));
const AppearanceLanguageSettings = lazy(() => import("./features/settings/AppearanceLanguageSettings"));
const HelpLegalSettings = lazy(() => import("./features/settings/HelpLegalSettings"));

const ActiveDevicesSubPage = lazy(() => import("./features/settings/subpages/ActiveDevicesSubPage"));
const BlockedUsersSubPage = lazy(() => import("./features/settings/subpages/BlockedUsersSubPage"));
const MyReportsSubPage = lazy(() => import("./features/settings/subpages/MyReportsSubPage"));
const SupportTicketsSubPage = lazy(() => import("./features/settings/subpages/SupportTicketsSubPage"));
const ComparisonPage = lazy(() => import("./pages/ComparisonPage"));
const PrivacyPolicyPage = lazy(() => import("./pages/PrivacyPolicyPage"));
const TermsOfServicePage = lazy(() => import("./pages/TermsOfServicePage"));
const CookiePolicyPage = lazy(() => import("./pages/CookiePolicyPage"));
const RefundPolicyPage = lazy(() => import("./pages/RefundPolicyPage"));
const DataDeletionPage = lazy(() => import("./pages/DataDeletionPage"));
const ChildSafetyPage = lazy(() => import("./pages/ChildSafetyPage"));

const Routes = createBrowserRouter([
    // 1. Public Landing & Join Routes
    {
        path: '/',
        element: <PublicLayouts />,
        children: [
            {
                index: true,
                element: <Publicpage />
            },
            {
                path: 'comparison',
                element: <ComparisonPage />
            },
            {
                path: 'why-weechat',
                element: <ComparisonPage />
            },
            {
                path: 'privacy',
                element: <PrivacyPolicyPage />
            },
            {
                path: 'privacy-policy',
                element: <PrivacyPolicyPage />
            },
            {
                path: 'terms',
                element: <TermsOfServicePage />
            },
            {
                path: 'terms-of-service',
                element: <TermsOfServicePage />
            },
            {
                path: 'join/:roomId',
                element: <JoinRoomRedirect />
            },
            {
                path: 'room/:roomId',
                element: <JoinRoomRedirect />
            }
        ]
    },

    // 1.5 Always-Accessible Public Legal & Data Deletion Routes (logged in or logged out)
    {
        path: '/cookie-policy',
        element: <CookiePolicyPage />
    },
    {
        path: '/cookies',
        element: <CookiePolicyPage />
    },
    {
        path: '/refund-policy',
        element: <RefundPolicyPage />
    },
    {
        path: '/refunds',
        element: <RefundPolicyPage />
    },
    {
        path: '/data-deletion',
        element: <DataDeletionPage />
    },
    {
        path: '/child-safety',
        element: <ChildSafetyPage />
    },
    {
        path: '/csae-policy',
        element: <ChildSafetyPage />
    },

    // 2. Auth Routes (Logo only top bar via AuthLayout)
    {
        element: <AuthLayout />,
        children: [
            {
                path: 'login',
                element: <Login />
            },
            {
                path: 'register',
                element: <Register />
            },
            {
                path: 'forgot-password',
                element: <ForgotPassword />
            }
        ]
    },

    // 3. Protected Routes Layer (Guarded by session auth)
    {
        element: <ProtectedLayouts />,
        children: [
            // App Navigation Routes (AppLayout with DesktopSidebar, TopBar & MobileTabBar)
            {
                path: 'home',
                element: <AppLayout />,
                children: [
                    {
                        index: true,
                        element: <Home />
                    },
                    {
                        path: 'match',
                        element: <MatchPage />
                    },
                    {
                        path: 'history',
                        element: <HistoryPage />
                    },
                    {
                        path: 'messages',
                        element: <HistoryPage />
                    },
                    {
                        path: 'safety',
                        element: <SafetyCenterPage />
                    },
                    {
                        path: 'profile',
                        element: <ProfilePage />
                    },
                    {
                        path: 'rooms',
                        element: <RoomsDashboardPage />
                    },
                    {
                        path: 'rooms/:roomId',
                        element: <CustomRoomView />
                    },
                    {
                        path: 'settings',
                        element: <SettingsPage />,
                        children: [
                            {
                                path: 'account',
                                element: <AccountSecuritySettings />
                            },
                            {
                                path: 'account/devices',
                                element: <ActiveDevicesSubPage />
                            },
                            {
                                path: 'preferences',
                                element: <MatchPreferencesSettings />
                            },
                            {
                                path: 'call',
                                element: <CallSettingsSettings />
                            },
                            {
                                path: 'privacy',
                                element: <PrivacySafetySettings />
                            },
                            {
                                path: 'privacy/blocked',
                                element: <BlockedUsersSubPage />
                            },
                            {
                                path: 'privacy/reports',
                                element: <MyReportsSubPage />
                            },
                            {
                                path: 'appearance',
                                element: <AppearanceLanguageSettings />
                            },
                            {
                                path: 'help',
                                element: <HelpLegalSettings />
                            },
                            {
                                path: 'help/tickets',
                                element: <SupportTicketsSubPage />
                            }
                        ]
                    },
                    {
                        path: 'support',
                        element: <SupportPage />
                    }
                ]
            },

            // Fullscreen Video Call Route (CallLayout - no navbar, no tab bar)
            {
                path: 'home/call',
                element: <CallLayout />,
                children: [
                    {
                        index: true,
                        element: <VideoCallScreen />
                    },
                    {
                        path: ':roomId',
                        element: <VideoCallScreen />
                    }
                ]
            },

            // Role-Guarded Admin Routes (AdminLayout - admin/moderator only)
            {
                path: 'admin/*',
                element: <AdminLayout />,
                children: [
                    {
                        index: true,
                        element: <AdminPage />
                    }
                ]
            }
        ]
    },

    // Wildcard 404 Catch-All Route
    {
        path: '*',
        element: <NotFoundPage />
    }
]);

export default Routes;