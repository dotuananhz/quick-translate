import React, { useId } from 'react';

// The logo in the current text color, so it follows the light or dark theme.
// Gaps are cut out: the background shows through.
export default function Logo({ className }) {
    const mask = useId();
    return (
        <svg
            aria-hidden='true'
            viewBox='0 0 512 512'
            className={className}
        >
            <mask
                id={mask}
                maskUnits='userSpaceOnUse'
                x='0'
                y='0'
                width='512'
                height='512'
            >
                <rect
                    x='46'
                    y='46'
                    width='250'
                    height='250'
                    rx='64'
                    fill='none'
                    stroke='#fff'
                    strokeWidth='48'
                />
                <rect
                    x='186'
                    y='186'
                    width='304'
                    height='304'
                    rx='84'
                    fill='#fff'
                    stroke='#000'
                    strokeWidth='72'
                    paintOrder='stroke'
                />
                <path
                    d='M302 264L376 338L302 412'
                    fill='none'
                    stroke='#000'
                    strokeWidth='54'
                    strokeLinecap='round'
                    strokeLinejoin='round'
                />
            </mask>
            <rect
                width='512'
                height='512'
                fill='currentColor'
                mask={`url(#${mask})`}
            />
        </svg>
    );
}
