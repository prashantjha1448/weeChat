import React, { useState, useRef, useEffect } from 'react';
import api from '../api/axios';
import { ShieldAlert, CheckCircle2, X } from 'lucide-react';

export const REPORT_REASON_OPTIONS = [
    'Nudity or sexual content',
    'Harassment or abusive behavior',
    'Hate speech or discrimination',
    'Underage user',
    'Spam or scam',
    'Something else'
];

/**
 * ReportModal — Safe Post-Disconnect Abuse Reporting Modal
 */
const ReportModal = ({ reportedUser, callSessionId, onClose }) => {
    const [reason, setReason] = useState('');
    const [details, setDetails] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const closeBtnRef = useRef(null);

    useEffect(() => {
        closeBtnRef.current?.focus();
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMsg('');

        if (!reason) {
            setErrorMsg('Please select a reason for your report.');
            return;
        }

        if (!reportedUser?.userId) {
            setErrorMsg('Unable to identify the reported user for this call.');
            return;
        }

        setSubmitting(true);
        try {
            await api.post('reports/', {
                reportedUserId: reportedUser.userId,
                callSessionId: callSessionId || null,
                reason,
                details: details.trim()
            });
            setSubmitted(true);
        } catch (err) {
            console.error('Report Submission Error:', err);
            setErrorMsg(err?.response?.data?.message || 'Failed to submit report. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 backdrop-blur-md bg-black/50 flex items-center justify-center p-4 sm:p-6 animate-fade-in"
            role="dialog"
            aria-modal="true"
            aria-labelledby="report-modal-title"
        >
            <div className="w-full max-w-md bg-white border border-neutral-200 rounded-3xl p-6 shadow-2xl text-left relative text-neutral-900">
                {/* Modal Header */}
                <div className="flex items-start justify-between pb-4 mb-4 border-b border-neutral-100 gap-3">
                    <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                            <ShieldAlert className="w-5 h-5" aria-hidden="true" />
                        </div>
                        <div>
                            <h2 id="report-modal-title" className="text-lg font-bold text-neutral-900">
                                Report this user
                            </h2>
                            <p className="text-xs text-neutral-500 mt-0.5">
                                Call disconnected for your safety{reportedUser?.username ? ` • @${reportedUser.username}` : ''}
                            </p>
                        </div>
                    </div>
                    <button
                        ref={closeBtnRef}
                        type="button"
                        onClick={onClose}
                        aria-label="Close report dialog"
                        className="p-1.5 rounded-full text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100 transition-colors cursor-pointer"
                    >
                        <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                </div>

                {submitted ? (
                    <div className="py-6 text-center flex flex-col items-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                            <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
                        </div>
                        <p className="text-sm font-semibold text-neutral-900 max-w-xs leading-relaxed">
                            Thank you. We&apos;ve received your report and will review it.
                        </p>
                        <p className="text-xs text-neutral-500">
                            This user has also been blocked so you won&apos;t be matched with them again.
                        </p>
                        <button
                            type="button"
                            onClick={onClose}
                            className="mt-2 px-6 py-2.5 rounded-full bg-black text-white text-xs font-semibold hover:bg-neutral-800 transition-colors cursor-pointer"
                        >
                            Done
                        </button>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
                        {/* Reason Selection */}
                        <fieldset>
                            <legend className="block text-xs font-bold text-neutral-600 uppercase tracking-wider mb-2">
                                Select a reason
                            </legend>
                            <div className="space-y-2">
                                {REPORT_REASON_OPTIONS.map((option) => {
                                    const optionId = `report-reason-${option.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
                                    const isSelected = reason === option;
                                    return (
                                        <label
                                            key={option}
                                            htmlFor={optionId}
                                            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-medium cursor-pointer transition-all ${
                                                isSelected
                                                    ? 'border-red-500 bg-red-50/70 text-neutral-900'
                                                    : 'border-neutral-200 bg-neutral-50/70 text-neutral-700 hover:bg-neutral-100/70'
                                            }`}
                                        >
                                            <input
                                                id={optionId}
                                                type="radio"
                                                name="reportReason"
                                                value={option}
                                                checked={isSelected}
                                                onChange={(e) => {
                                                    setReason(e.target.value);
                                                    if (errorMsg) setErrorMsg('');
                                                }}
                                                className="w-4 h-4 accent-red-600 cursor-pointer shrink-0"
                                            />
                                            <span>{option}</span>
                                        </label>
                                    );
                                })}
                            </div>
                        </fieldset>

                        {/* Additional Details */}
                        <div>
                            <label
                                htmlFor="report-details"
                                className="block text-xs font-semibold text-neutral-700 mb-1.5"
                            >
                                Additional details (optional)
                            </label>
                            <textarea
                                id="report-details"
                                name="details"
                                value={details}
                                onChange={(e) => setDetails(e.target.value)}
                                placeholder="Describe what happened during the call..."
                                rows={3}
                                maxLength={1000}
                                className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-xs sm:text-sm text-neutral-900 placeholder-neutral-400 focus:outline-none focus:bg-white focus:border-neutral-900 focus:ring-2 focus:ring-black/10 resize-y"
                            />
                        </div>

                        {errorMsg && (
                            <p role="alert" className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                                {errorMsg}
                            </p>
                        )}

                        {/* Actions */}
                        <div className="flex gap-3 pt-1">
                            <button
                                type="button"
                                onClick={onClose}
                                className="w-1/2 py-3 rounded-full bg-neutral-100 text-neutral-700 text-xs sm:text-sm font-semibold hover:bg-neutral-200 transition-all cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={submitting}
                                className="w-1/2 py-3 rounded-full bg-red-600 text-white text-xs sm:text-sm font-semibold hover:bg-red-700 transition-all cursor-pointer shadow-md shadow-red-200 disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                                {submitting ? 'Submitting...' : 'Submit Report'}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
};

export default ReportModal;
