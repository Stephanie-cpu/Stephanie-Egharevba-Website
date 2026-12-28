import React from 'react';

export interface FilterTabOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

interface FilterTabsProps<T extends string> {
  options: readonly FilterTabOption<T>[];
  value: T;
  onChange: (next: T) => void;
  ariaLabel: string;
  className?: string;
}

export function FilterTabs<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className = '',
}: FilterTabsProps<T>) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={`flex flex-wrap items-center gap-1 p-1 bg-[#F2EFE9] dark:bg-[#1C2230] rounded-xl border border-[#E6E4DD] dark:border-[#262C3A] w-fit ${className}`}
    >
      {options.map((option) => {
        const isActive = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            aria-pressed={isActive}
            className={`px-3 py-1.5 text-xs rounded-lg transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5 ${
              isActive
                ? 'bg-white dark:bg-[#131722] text-[#141413] dark:text-white shadow-xs font-semibold'
                : 'text-[#575652] dark:text-[#CBD5E1] hover:text-[#141413] dark:hover:text-white font-medium'
            }`}
          >
            <span>{option.label}</span>
            {typeof option.count === 'number' && (
              <span className="tabular-nums text-[11px] opacity-70">{option.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
