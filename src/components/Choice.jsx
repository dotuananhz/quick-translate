import React from 'react';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';

// Grey pill that opens a list. `options` is [{ value, label, style? }].
export default function Choice({ value, onChange, options, label, placeholder, className, size, align = 'end' }) {
    return (
        <Select
            items={options}
            value={value}
            onValueChange={onChange}
        >
            <SelectTrigger
                aria-label={label}
                size={size}
                className={cn(
                    'rounded-full! border-transparent bg-secondary pr-2.5 pl-3.5 hover:bg-accent dark:bg-secondary dark:hover:bg-accent',
                    className
                )}
            >
                <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent
                align={align}
                alignItemWithTrigger={false}
                className='max-h-[min(20rem,var(--available-height))] w-auto min-w-(--anchor-width)'
            >
                {options.map((option) => (
                    <SelectItem
                        key={option.value}
                        value={option.value}
                        style={option.style}
                    >
                        {option.label}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}
