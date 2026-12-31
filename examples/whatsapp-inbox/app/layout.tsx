import type { Metadata, Viewport } from 'next';
import { business } from '@/lib/business';
import './globals.css';

export const metadata: Metadata = {
    title: `${business.name} inbox`,
    description: 'WhatsApp inbox with a bot that hands over to people, built with meta-cloud-api.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

// Before the first paint, so a dark system never flashes white.
const THEME = `(function(m){var f=function(){document.documentElement.classList.toggle('dark',m.matches)};f();m.addEventListener('change',f)})(matchMedia('(prefers-color-scheme: dark)'))`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en" suppressHydrationWarning>
            <head>
                {/* biome-ignore lint/security/noDangerouslySetInnerHtml: a constant */}
                <script dangerouslySetInnerHTML={{ __html: THEME }} />
            </head>
            <body className="antialiased">{children}</body>
        </html>
    );
}
