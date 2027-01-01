import * as React from 'react';

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ type = 'text', className, ...props }, ref) => (
    <input
      ref={ref}
      type={type}
      className={['rk-input', className].filter(Boolean).join(' ')}
      {...props}
    />
  ),
);
Input.displayName = 'Input';