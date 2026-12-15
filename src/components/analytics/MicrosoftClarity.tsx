'use client';

import { useEffect } from 'react';
import Script from 'next/script';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/AuthContext';
import {
    buildClarityBootstrapScript,
    getClarityRouteSection,
    identifyClarityUser,
    normalizeClarityProjectId,
    setClarityTag,
    trackClarityEvent,
    upgradeClaritySession,
} from '@/lib/clarity';

export default function MicrosoftClarity() {
    const pathname = usePathname();
    const { user, loading: authLoading } = useAuth();
    const projectId = normalizeClarityProjectId(process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID);

    useEffect(() => {
        if (!projectId) return;

        const currentPath = pathname || '/';
        setClarityTag('route_section', getClarityRouteSection(currentPath));

        if (!authLoading) {
            setClarityTag('user_type', user?.id ? 'member' : 'guest');
            if (user?.id) {
                identifyClarityUser(user.id, user.displayName || undefined, currentPath);
            }
        }

        if (currentPath === '/checkout') {
            trackClarityEvent('checkout_started');
            upgradeClaritySession('checkout_started');
        } else if (currentPath === '/checkout/cod-confirmed' || currentPath === '/checkout/success') {
            trackClarityEvent('order_confirmed');
            upgradeClaritySession('order_confirmed');
        }
    }, [projectId, pathname, user?.id, user?.displayName, authLoading]);

    if (!projectId) return null;

    return (
        <Script id="microsoft-clarity" strategy="afterInteractive">
            {buildClarityBootstrapScript(projectId)}
        </Script>
    );
}
