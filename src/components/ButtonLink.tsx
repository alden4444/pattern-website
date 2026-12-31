import type { AnchorHTMLAttributes } from 'react';

export type ButtonVariant = 'primary' | 'secondary';
export type ButtonSize = 'sm' | 'md';

const base =
  'inline-flex items-center justify-center gap-2 rounded-xs border font-medium leading-[1.2] whitespace-nowrap ' +
  'transition-[background-color,border-color,color,transform] duration-150 ease-out active:translate-y-px ' +
  'motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-60';

const variants: Record<ButtonVariant, string> = {
  primary:
    'border-primary bg-primary text-ink-inverse hover:border-primary-press hover:bg-primary-press',
  secondary: 'border-hairline bg-surface text-ink hover:border-ink-muted',
};

const sizes: Record<ButtonSize, string> = {
  sm: 'px-3.5 py-2 text-xs',
  md: 'px-5 py-3 text-sm',
};

/** Shared PatternButton styling so links and form buttons stay identical. */
export function buttonClasses(variant: ButtonVariant = 'primary', size: ButtonSize = 'md'): string {
  return `${base} ${variants[variant]} ${sizes[size]}`;
}

interface ButtonLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function ButtonLink({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...anchorProps
}: ButtonLinkProps) {
  return (
    <a className={`${buttonClasses(variant, size)} ${className}`} {...anchorProps}>
      {children}
    </a>
  );
}
