import React from 'react';

export const AppleGroupedList = ({ header, footer, children, className = '' }) => {
    return (
        <div className={`flex flex-col text-left mb-6 font-sans ${className}`}>
            {header && (
                <div className="px-1 mb-2 text-[11px] font-bold uppercase tracking-[0.12em] text-[#52525B]">
                    {header}
                </div>
            )}
            <div className="bg-white rounded-3xl border border-black/[0.08] shadow-[0_4px_20px_rgba(0,0,0,0.03)] divide-y divide-black/[0.06] overflow-hidden">
                {children}
            </div>
            {footer && (
                <div className="px-1 mt-2 text-xs text-[#52525B] font-normal leading-relaxed">
                    {footer}
                </div>
            )}
        </div>
    );
};

export const AppleGroupedRow = ({
    label,
    subtitle,
    control,
    onClick,
    isDanger = false,
    hasChevron = false,
    className = ''
}) => {
    const Component = onClick ? 'button' : 'div';

    return (
        <Component
            type={onClick ? 'button' : undefined}
            onClick={onClick}
            className={`w-full min-h-[56px] px-4 sm:px-5 py-3.5 flex items-center justify-between text-left transition-colors duration-150 ${
                onClick ? 'hover:bg-[#F5F5F7] active:bg-[#F2F2F7] cursor-pointer active:scale-[0.99]' : ''
            } ${className}`}
        >
            <div className="flex flex-col justify-center min-w-0 pr-3">
                <span className={`text-sm font-semibold tracking-tight truncate ${isDanger ? 'text-rose-600' : 'text-[#1D1D1F]'}`}>
                    {label}
                </span>
                {subtitle && (
                    <span className="text-xs text-[#52525B] mt-0.5 font-normal truncate">
                        {subtitle}
                    </span>
                )}
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
                {control}
                {hasChevron && (
                    <svg className="w-4 h-4 text-[#52525B] stroke-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                    </svg>
                )}
            </div>
        </Component>
    );
};
