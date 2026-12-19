import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { ArrowLeft, ArrowRight, KeyRound, Mail, RefreshCw, ShieldCheck } from 'lucide-react';
import {
    forgotPasswordService,
    verifyResetOtpService,
    resetPasswordService
} from '../services/auth.services';

const ForgotPassword = () => {
    const navigate = useNavigate();

    const [step, setStep] = useState('email'); // 'email' | 'otp' | 'reset'
    const [email, setEmail] = useState('');
    const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
    const [devOtp, setDevOtp] = useState('');
    const [resetToken, setResetToken] = useState('');

    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [timer, setTimer] = useState(0);
    const [isSending, setIsSending] = useState(false);
    const [isVerifying, setIsVerifying] = useState(false);
    const [isResetting, setIsResetting] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');

    const inputRefs = useRef([]);

    useEffect(() => {
        if (step !== 'otp' || timer <= 0) return undefined;
        const interval = setInterval(() => {
            setTimer((prev) => (prev > 0 ? prev - 1 : 0));
        }, 1000);
        return () => clearInterval(interval);
    }, [step, timer]);

    const handleSendOtp = async (e) => {
        e?.preventDefault?.();
        const trimmedEmail = email.trim().toLowerCase();
        if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
            setErrorMessage('Please enter a valid email address.');
            return;
        }

        try {
            setErrorMessage('');
            setIsSending(true);
            const response = await forgotPasswordService({ email: trimmedEmail });
            setEmail(trimmedEmail);
            setOtpDigits(['', '', '', '', '', '']);
            setDevOtp(response?.data?.devOtp || '');
            setTimer(60);
            setStep('otp');
            toast.success('Verification Code Sent', {
                description: response?.message || 'Check your email for the 6-digit OTP code.'
            });
        } catch (err) {
            const msg = err.response?.data?.message || 'Failed to send reset OTP.';
            setErrorMessage(msg);
            toast.error('Request Failed', { description: msg });
        } finally {
            setIsSending(false);
        }
    };

    const handleOtpChange = (index, value) => {
        const cleaned = value.replace(/\D/g, '');
        if (!cleaned) {
            const next = [...otpDigits];
            next[index] = '';
            setOtpDigits(next);
            return;
        }

        if (cleaned.length > 1) {
            const pasted = cleaned.slice(0, 6).split('');
            const next = ['', '', '', '', '', ''];
            pasted.forEach((digit, idx) => {
                next[idx] = digit;
            });
            setOtpDigits(next);
            const targetIdx = Math.min(pasted.length, 5);
            inputRefs.current[targetIdx]?.focus();
            return;
        }

        const next = [...otpDigits];
        next[index] = cleaned;
        setOtpDigits(next);
        if (index < 5) {
            inputRefs.current[index + 1]?.focus();
        }
    };

    const handleOtpKeyDown = (index, e) => {
        if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
            inputRefs.current[index - 1]?.focus();
        }
    };

    const handleVerifyOtp = async (e) => {
        e?.preventDefault?.();
        const code = otpDigits.join('');
        if (code.length !== 6) {
            setErrorMessage('Please enter the 6-digit verification code.');
            return;
        }

        try {
            setErrorMessage('');
            setIsVerifying(true);
            const response = await verifyResetOtpService({ email, otp: code });
            const issuedToken = response?.data?.resetToken;
            if (!issuedToken) {
                throw new Error('Reset session token missing from server response.');
            }
            setResetToken(issuedToken);
            setStep('reset');
            toast.success('OTP Verified', {
                description: 'Now set a new password for your account.'
            });
        } catch (err) {
            const msg = err.response?.data?.message || err.message || 'Invalid or expired OTP code.';
            setErrorMessage(msg);
            toast.error('Verification Failed', { description: msg });
        } finally {
            setIsVerifying(false);
        }
    };

    const handleResetPassword = async (e) => {
        e.preventDefault();
        if (newPassword.length < 6) {
            setErrorMessage('Password must be at least 6 characters long.');
            return;
        }
        if (newPassword !== confirmPassword) {
            setErrorMessage('Passwords do not match.');
            return;
        }

        try {
            setErrorMessage('');
            setIsResetting(true);
            const response = await resetPasswordService({
                resetToken,
                newPassword,
                confirmPassword
            });
            toast.success('Password Reset Complete', {
                description: response?.message || 'Sign in now with your new password.'
            });
            navigate('/login', {
                replace: true,
                state: { email, passwordResetSuccess: true }
            });
        } catch (err) {
            const msg = err.response?.data?.message || 'Failed to reset password.';
            setErrorMessage(msg);
            toast.error('Reset Failed', { description: msg });
        } finally {
            setIsResetting(false);
        }
    };

    return (
        <div className="w-full max-w-lg sm:max-w-xl p-8 sm:p-10 md:p-12 rounded-3xl bg-white border border-neutral-200/80 shadow-2xl shadow-neutral-200/50 my-auto">
            {step === 'email' && (
                <>
                    <div className="w-14 h-14 rounded-full bg-neutral-100 border border-neutral-200 flex items-center justify-center mx-auto mb-5 text-neutral-900 shadow-xs">
                        <KeyRound className="w-6 h-6 stroke-[1.75]" />
                    </div>
                    <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-neutral-900 text-center">
                        Forgot Password
                    </h2>
                    <p className="text-xs sm:text-sm text-neutral-500 text-center mt-2 mb-8 leading-relaxed">
                        Enter your registered email address and we&apos;ll send a 6-digit OTP to verify your identity.
                    </p>

                    <form onSubmit={handleSendOtp} className="flex flex-col gap-5">
                        <div>
                            <label className="block text-xs sm:text-sm font-semibold text-neutral-700 mb-2">
                                Email Address
                            </label>
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => {
                                    setEmail(e.target.value);
                                    if (errorMessage) setErrorMessage('');
                                }}
                                placeholder="you@example.com"
                                required
                                autoFocus
                                className="w-full px-4 sm:px-5 py-3.5 bg-neutral-50 border border-neutral-200 rounded-2xl text-sm sm:text-base text-neutral-900 placeholder-neutral-400 focus:outline-none focus:bg-white focus:border-neutral-900 focus:ring-2 focus:ring-black/10 transition-all"
                            />
                        </div>

                        {errorMessage && (
                            <p className="text-xs sm:text-sm text-red-600 font-medium">{errorMessage}</p>
                        )}

                        <button
                            type="submit"
                            disabled={isSending || !email.trim()}
                            className={`w-full py-4 rounded-full text-sm sm:text-base font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                                isSending || !email.trim()
                                    ? 'bg-neutral-200 text-neutral-400 cursor-not-allowed'
                                    : 'bg-black text-white hover:bg-neutral-800 active:scale-[0.98] shadow-lg shadow-black/10'
                            }`}
                        >
                            <span>{isSending ? 'Sending OTP...' : 'Send Verification OTP'}</span>
                            {!isSending && <ArrowRight className="w-4 h-4" />}
                        </button>

                        <button
                            type="button"
                            onClick={() => navigate('/login')}
                            className="inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold text-neutral-600 hover:text-black cursor-pointer py-1"
                        >
                            <ArrowLeft className="w-4 h-4" />
                            Back to Sign In
                        </button>
                    </form>
                </>
            )}

            {step === 'otp' && (
                <form onSubmit={handleVerifyOtp} className="flex flex-col items-center text-center py-1">
                    <div className="w-16 h-16 rounded-full bg-neutral-100 border border-neutral-200 flex items-center justify-center mb-5 text-neutral-900 shadow-xs">
                        <Mail className="w-7 h-7 stroke-[1.6]" />
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900">
                        Verify Your Email OTP
                    </h2>
                    <p className="text-sm text-neutral-500 max-w-md mt-2 mb-6 leading-relaxed">
                        Enter the 6-digit code sent to <span className="font-semibold text-neutral-900">{email}</span>.{' '}
                        <button
                            type="button"
                            onClick={() => {
                                setStep('email');
                                setErrorMessage('');
                            }}
                            className="text-black font-semibold hover:underline cursor-pointer"
                        >
                            Change email
                        </button>
                    </p>

                    {devOtp && (
                        <div className="w-full max-w-sm mb-6 p-3 bg-neutral-50 border border-neutral-200/80 rounded-2xl flex items-center justify-between gap-3 text-left shadow-xs">
                            <div className="flex items-center gap-2 text-xs text-neutral-700">
                                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                                <div>
                                    <span className="font-medium text-neutral-500">Dev OTP: </span>
                                    <span className="font-mono font-bold text-neutral-900 text-sm tracking-widest">{devOtp}</span>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setOtpDigits(devOtp.split('').slice(0, 6))}
                                className="px-3 py-1 bg-black text-white text-xs font-semibold rounded-full hover:bg-neutral-800 transition-all cursor-pointer shrink-0"
                            >
                                Fill OTP
                            </button>
                        </div>
                    )}

                    <div className="flex justify-center gap-2 sm:gap-3 mb-5">
                        {otpDigits.map((digit, idx) => (
                            <input
                                key={idx}
                                ref={(el) => (inputRefs.current[idx] = el)}
                                type="text"
                                inputMode="numeric"
                                maxLength={6}
                                value={digit}
                                onChange={(e) => handleOtpChange(idx, e.target.value)}
                                onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                                className="w-11 h-13 sm:w-13 sm:h-15 text-center text-xl sm:text-2xl font-bold font-mono bg-neutral-50 border border-neutral-200 rounded-2xl focus:outline-none focus:bg-white focus:border-black focus:ring-2 focus:ring-black/10 transition-all text-neutral-900 shadow-xs"
                            />
                        ))}
                    </div>

                    {errorMessage && (
                        <p className="text-xs sm:text-sm text-red-600 font-medium mb-4">{errorMessage}</p>
                    )}

                    <div className="flex items-center justify-center gap-2 text-xs sm:text-sm text-neutral-500 mb-7">
                        <span>Didn&apos;t receive the code?</span>
                        {timer > 0 ? (
                            <span className="font-medium text-neutral-700">Resend in {timer}s</span>
                        ) : (
                            <button
                                type="button"
                                onClick={handleSendOtp}
                                disabled={isSending}
                                className="font-semibold text-black hover:underline inline-flex items-center gap-1 cursor-pointer"
                            >
                                <RefreshCw className={`w-3.5 h-3.5 ${isSending ? 'animate-spin' : ''}`} />
                                Resend Code
                            </button>
                        )}
                    </div>

                    <button
                        type="submit"
                        disabled={otpDigits.join('').length !== 6 || isVerifying}
                        className={`w-full py-4 rounded-full text-sm sm:text-base font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                            otpDigits.join('').length !== 6 || isVerifying
                                ? 'bg-neutral-200 text-neutral-400 cursor-not-allowed'
                                : 'bg-black text-white hover:bg-neutral-800 active:scale-[0.98] shadow-lg shadow-black/10'
                        }`}
                    >
                        <span>{isVerifying ? 'Verifying OTP...' : 'Verify OTP & Continue'}</span>
                        {!isVerifying && <ArrowRight className="w-4 h-4" />}
                    </button>
                </form>
            )}

            {step === 'reset' && (
                <>
                    <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto mb-5 text-emerald-700 shadow-xs">
                        <ShieldCheck className="w-7 h-7 stroke-[1.75]" />
                    </div>
                    <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-neutral-900 text-center">
                        Set New Password
                    </h2>
                    <p className="text-xs sm:text-sm text-neutral-500 text-center mt-2 mb-8 leading-relaxed">
                        Email verified for <span className="font-semibold text-neutral-800">{email}</span>. Choose a strong password to sign in.
                    </p>

                    <form onSubmit={handleResetPassword} className="flex flex-col gap-5">
                        <div>
                            <label className="block text-xs sm:text-sm font-semibold text-neutral-700 mb-2">
                                New Password
                            </label>
                            <div className="relative">
                                <input
                                    type={showNewPassword ? 'text' : 'password'}
                                    value={newPassword}
                                    onChange={(e) => {
                                        setNewPassword(e.target.value);
                                        if (errorMessage) setErrorMessage('');
                                    }}
                                    placeholder="Minimum 6 characters"
                                    required
                                    autoFocus
                                    className="w-full px-4 sm:px-5 py-3.5 pr-14 bg-neutral-50 border border-neutral-200 rounded-2xl text-sm sm:text-base text-neutral-900 placeholder-neutral-400 focus:outline-none focus:bg-white focus:border-neutral-900 focus:ring-2 focus:ring-black/10 transition-all"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowNewPassword((prev) => !prev)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-xs sm:text-sm font-semibold text-neutral-500 hover:text-black cursor-pointer"
                                >
                                    {showNewPassword ? 'Hide' : 'Show'}
                                </button>
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs sm:text-sm font-semibold text-neutral-700 mb-2">
                                Confirm New Password
                            </label>
                            <div className="relative">
                                <input
                                    type={showConfirmPassword ? 'text' : 'password'}
                                    value={confirmPassword}
                                    onChange={(e) => {
                                        setConfirmPassword(e.target.value);
                                        if (errorMessage) setErrorMessage('');
                                    }}
                                    placeholder="Re-enter your new password"
                                    required
                                    className="w-full px-4 sm:px-5 py-3.5 pr-14 bg-neutral-50 border border-neutral-200 rounded-2xl text-sm sm:text-base text-neutral-900 placeholder-neutral-400 focus:outline-none focus:bg-white focus:border-neutral-900 focus:ring-2 focus:ring-black/10 transition-all"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-xs sm:text-sm font-semibold text-neutral-500 hover:text-black cursor-pointer"
                                >
                                    {showConfirmPassword ? 'Hide' : 'Show'}
                                </button>
                            </div>
                        </div>

                        {errorMessage && (
                            <p className="text-xs sm:text-sm text-red-600 font-medium">{errorMessage}</p>
                        )}

                        <button
                            type="submit"
                            disabled={isResetting}
                            className={`w-full py-4 rounded-full text-sm sm:text-base font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                                isResetting
                                    ? 'bg-neutral-200 text-neutral-400 cursor-not-allowed'
                                    : 'bg-black text-white hover:bg-neutral-800 active:scale-[0.98] shadow-lg shadow-black/10'
                            }`}
                        >
                            <span>{isResetting ? 'Updating Password...' : 'Reset Password & Login'}</span>
                            {!isResetting && <ArrowRight className="w-4 h-4" />}
                        </button>
                    </form>
                </>
            )}
        </div>
    );
};

export default ForgotPassword;
