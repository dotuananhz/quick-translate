import React from 'react';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';

// Icon-only button; `label` is both the tooltip and the accessible name.
export default function IconButton({ label, children, ...props }) {
    return (
        <Tooltip>
            <TooltipTrigger
                render={
                    <Button
                        variant='ghost'
                        size='icon-sm'
                        aria-label={label}
                        {...props}
                    />
                }
            >
                {children}
            </TooltipTrigger>
            <TooltipContent>{label}</TooltipContent>
        </Tooltip>
    );
}
