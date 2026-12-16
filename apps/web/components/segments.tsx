"use client";

import type { ReactNode } from "react";

type Props<T extends string | number | null> = {
  legend: string;
  name: string;
  options: readonly { value: T; label: ReactNode }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
};

/** A native radio group, so arrow keys work without any code. */
export function Segments<T extends string | number | null>({ legend, name, options, value, onChange, className = "" }: Props<T>) {
  return (
    <fieldset className={className}>
      <legend className="type-ui mb-2">{legend}</legend>
      <div className="segments">
        {options.map((option) => (
          <label key={String(option.value)} className="segment">
            <input
              type="radio" name={name} value={option.value ?? ""}
              checked={value === option.value} onChange={() => onChange(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
