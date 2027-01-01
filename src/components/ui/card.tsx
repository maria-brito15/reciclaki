import * as React from 'react';

type SecaoProps = React.HTMLAttributes<HTMLElement>;

export function Card({ className, ...props }: SecaoProps) {
  return <section className={['rk-card', className].filter(Boolean).join(' ')} {...props} />;
}

export function CardHeader({ className, ...props }: SecaoProps) {
  return <header className={['rk-card-header', className].filter(Boolean).join(' ')} {...props} />;
}

export function CardTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={['rk-card-title', className].filter(Boolean).join(' ')} {...props} />;
}

export function CardDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={['rk-card-description', className].filter(Boolean).join(' ')} {...props} />
  );
}

export function CardContent({ className, ...props }: SecaoProps) {
  return <div className={['rk-card-content', className].filter(Boolean).join(' ')} {...props} />;
}

export function CardFooter({ className, ...props }: SecaoProps) {
  return <footer className={['rk-card-footer', className].filter(Boolean).join(' ')} {...props} />;
}