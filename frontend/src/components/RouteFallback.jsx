import React from 'react';

const RouteFallback = () => (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#F5F5F7] text-[#1D1D1F]">
        <div className="flex flex-col items-center gap-3">
            <div className="w-7 h-7 rounded-full border-2 border-neutral-300 border-t-neutral-900 animate-spin" />
            <span className="text-xs font-medium text-[#52525B] tracking-tight">Loading Wizz-Me...</span>
        </div>
    </div>
);

export default RouteFallback;
