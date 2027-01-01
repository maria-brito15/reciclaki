import * as React from 'react';

export type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement>;

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, ...props }, ref) => (
    <select ref={ref} className={['rk-select', className].filter(Boolean).join(' ')} {...props} />
  ),
);
Select.displayName = 'Select';