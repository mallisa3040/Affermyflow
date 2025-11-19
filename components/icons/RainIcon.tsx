import React from 'react';

const RainIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9.75v6.75m0 0-3-3m3 3 3-3m-8.25 6a4.5 4.5 0 0 1-1.42-8.774 4.5 4.5 0 0 1 8.249-2.31 4.5 4.5 0 0 1 4.496 4.496A4.5 4.5 0 0 1 18 19.5H6.75Z" />
    </svg>
);

export default RainIcon;
