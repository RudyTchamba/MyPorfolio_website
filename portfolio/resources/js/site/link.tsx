import { Link } from '@inertiajs/react';
import type { AnchorHTMLAttributes, ReactNode } from 'react';

/** A page of this site is visited in place; a file or another site opens in a new tab. */
export function A({ href, children, ...rest }: { href: string; children: ReactNode } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>) {
    if (href.startsWith('mailto:')) return <a {...rest} href={href}>{children}</a>;
    if (!href.startsWith('/') || href.startsWith('/media/')) return <a {...rest} href={href} target="_blank" rel="noreferrer">{children}</a>;
    return <Link {...(rest as object)} href={href}>{children}</Link>;
}

/** Markdown turned into HTML on the server, with raw HTML stripped. */
export const Prose = ({ html, className = '' }: { html: string; className?: string }) => (
    <div className={`prose ${className}`} data-flip-children dangerouslySetInnerHTML={{ __html: html }} />
);
