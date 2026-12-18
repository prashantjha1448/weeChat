import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'sonner';
import { deleteAccountApi } from '../settings.api';
import { logout_user } from '../../../states/authSlice';

const DeleteAccountModal = ({ isOpen, onClose, onDeleteSuccess }) => {
    const dispatch = useDispatch();
    const { user } = useSelector((state) => state.auth);

    const [step, setStep] = useState(1); // 1: Warning summary, 2: Re-authenticate & confirm, 3: Success
    const [password, setPassword] = useState('');
    const [confirmInput, setConfirmInput] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');

    if (!isOpen) return null;

    const requiresPassword = !user?.googleId;

    const handleClose = () => {
        setStep(1);
        setPassword('');
        setConfirmInput('');
        setErrorMsg('');
        setIsSubmitting(false);
        onClose();
    };

    const isStep2Valid =
        confirmInput.trim() === 'DELETE' && (!requiresPassword || password.length >= 6);

    const handleConfirmDelete = async (e) => {
        e.preventDefault();
        if (!isStep2Valid) return;

        setIsSubmitting(true);
        setErrorMsg('');

        try {
            await deleteAccountApi(requiresPassword ? password : '');
            localStorage.removeItem('token');
            dispatch(logout_user());
            toast.success('Your account has been deleted.');
            setStep(3);
            setTimeout(() => {
                handleClose();
                if (onDeleteSuccess) onDeleteSuccess();
            }, 1500);
        } catch (err) {
            setErrorMsg(
                err?.response?.data?.message ||
                    'Failed to delete account. Please verify your credentials and try again.'
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-account-modal-title"
        >
            <div className="w-full max-w-md bg-white border border-neutral-200/80 rounded-2xl p-6 shadow-2xl animate-in zoom-in-95 duration-200 text-left text-[#1D1D1F]">
                {step === 1 && (
                    <div className="flex flex-col gap-4">
                        <div>
                            <h3 id="delete-account-modal-title" className="text-xl font-semibold tracking-tight text-[#1D1D1F]">
                                Delete your account?
                            </h3>
                            <p className="text-xs sm:text-sm text-neutral-600 mt-1.5 leading-relaxed">
                                This will permanently delete your profile, chat history, and all associated data. This action cannot be undone.
                            </p>
                        </div>

                        <div className="p-4 bg-neutral-50 rounded-xl border border-neutral-200/70 text-xs text-[#1D1D1F] space-y-2">
                            <p className="flex items-center gap-2 font-medium">
                                <span className="w-1.5 h-1.5 rounded-full bg-neutral-500" aria-hidden="true" />
                                Your public profile, preferences &amp; uploaded media
                            </p>
                            <p className="flex items-center gap-2 font-medium">
                                <span className="w-1.5 h-1.5 rounded-full bg-neutral-500" aria-hidden="true" />
                                Your chat history &amp; active sessions (revoked immediately)
                            </p>
                            <p className="flex items-center gap-2 font-medium">
                                <span className="w-1.5 h-1.5 rounded-full bg-neutral-500" aria-hidden="true" />
                                Moderation reports remain anonymized for safety audit compliance
                            </p>
                        </div>

                        <div className="pt-2 flex gap-3 justify-end">
                            <button
                                type="button"
                                onClick={handleClose}
                                className="px-5 py-2.5 rounded-full bg-neutral-100 text-neutral-800 font-semibold text-xs hover:bg-neutral-200 transition-all cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={() => setStep(2)}
                                className="px-6 py-2.5 rounded-full bg-red-600 text-white font-semibold text-xs hover:bg-red-700 transition-all cursor-pointer"
                            >
                                Continue
                            </button>
                        </div>
                    </div>
                )}

                {step === 2 && (
                    <form onSubmit={handleConfirmDelete} className="flex flex-col gap-4">
                        <div>
                            <h3 id="delete-account-modal-title" className="text-xl font-semibold tracking-tight text-[#1D1D1F]">
                                Delete your account?
                            </h3>
                            <p className="text-xs sm:text-sm text-neutral-600 mt-1 leading-relaxed">
                                This will permanently delete your profile, chat history, and all associated data. This action cannot be undone.
                            </p>
                        </div>

                        {errorMsg && (
                            <div role="alert" className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-medium">
                                {errorMsg}
                            </div>
                        )}

                        {requiresPassword && (
                            <div>
                                <label htmlFor="delete-current-password" className="block text-xs font-semibold text-[#1D1D1F] mb-1.5">
                                    Current Password
                                </label>
                                <input
                                    id="delete-current-password"
                                    type="password"
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Enter current password"
                                    className="w-full px-4 py-2.5 bg-neutral-50 border border-neutral-300 rounded-xl text-xs font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-black transition-all"
                                />
                            </div>
                        )}

                        <div>
                            <label htmlFor="delete-confirm-word" className="block text-xs font-semibold text-[#1D1D1F] mb-1.5">
                                Type <span className="font-bold text-red-600">DELETE</span> to confirm
                            </label>
                            <input
                                id="delete-confirm-word"
                                type="text"
                                required
                                value={confirmInput}
                                onChange={(e) => setConfirmInput(e.target.value)}
                                placeholder="DELETE"
                                className="w-full px-4 py-2.5 bg-neutral-50 border border-neutral-300 rounded-xl text-xs font-semibold tracking-wider text-[#1D1D1F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500 transition-all"
                            />
                        </div>

                        <div className="pt-2 flex gap-3 justify-end">
                            <button
                                type="button"
                                onClick={handleClose}
                                className="px-5 py-2.5 rounded-full bg-neutral-100 text-neutral-800 font-semibold text-xs hover:bg-neutral-200 transition-all cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={!isStep2Valid || isSubmitting}
                                className={`px-6 py-2.5 rounded-full text-xs font-semibold transition-all ${
                                    isStep2Valid && !isSubmitting
                                        ? 'bg-red-600 text-white hover:bg-red-700 shadow-md cursor-pointer active:scale-95'
                                        : 'bg-neutral-200 text-neutral-500 cursor-not-allowed'
                                }`}
                            >
                                {isSubmitting ? 'Deleting...' : 'Yes, delete my account'}
                            </button>
                        </div>
                    </form>
                )}

                {step === 3 && (
                    <div className="py-6 text-center flex flex-col items-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center font-bold text-lg">
                            ✓
                        </div>
                        <h3 className="text-lg font-semibold text-[#1D1D1F]">Your account has been deleted.</h3>
                        <p className="text-xs text-neutral-600">Redirecting to home page...</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default DeleteAccountModal;
