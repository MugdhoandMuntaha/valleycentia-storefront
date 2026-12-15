'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { SignIn, SignUp } from '@clerk/nextjs';
import { useBodyScrollLock } from '@/hooks/useBodyScrollLock';
import { buildCheckoutAuthUrl, getCheckoutCallbackUrl } from '@/lib/checkoutAuthGate';

interface CheckoutAuthModalProps {
    isOpen: boolean;
    modeParam: string | null;
    returnHref: string;
}

const clerkAppearance = {
    elements: {
        rootBox: {
            width: '100%',
            maxWidth: '420px',
        },
        card: {
            borderRadius: '20px',
            boxShadow: '0 20px 60px rgba(0,0,0,0.22)',
            border: '1px solid #f0f0f0',
        },
        headerTitle: {
            fontFamily: "'Outfit', sans-serif",
            fontWeight: 700,
        },
        headerSubtitle: {
            fontFamily: "'Inter', sans-serif",
        },
        formButtonPrimary: {
            background: '#f5c518',
            color: '#1a1a1a',
            fontWeight: 700,
            textTransform: 'uppercase' as const,
            letterSpacing: '0.5px',
            borderRadius: '12px',
            fontSize: '15px',
        },
        formFieldInput: {
            borderRadius: '10px',
            fontFamily: "'Inter', sans-serif",
        },
        footerActionLink: {
            color: '#1a1a1a',
            fontWeight: 700,
        },
    },
};

export default function CheckoutAuthModal({
    isOpen,
    modeParam,
    returnHref,
}: CheckoutAuthModalProps) {
    const [authView, setAuthView] = useState<'sign-in' | 'sign-up'>('sign-in');

    useBodyScrollLock(isOpen);

    if (!isOpen) return null;

    const checkoutCallbackUrl = getCheckoutCallbackUrl(modeParam);
    const backLabel = modeParam === 'buy_now' ? 'Back to Product' : 'Back to Cart';

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label="Sign in or sign up to continue checkout"
            data-checkout-auth-modal="true"
            style={{
                position: 'fixed',
                inset: 0,
                zIndex: 300,
                background: 'rgba(15, 15, 18, 0.42)',
                backdropFilter: 'blur(8px)',
                WebkitBackdropFilter: 'blur(8px)',
                overflowY: 'auto',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '24px 16px',
                boxSizing: 'border-box',
            }}
        >
            <div
                style={{
                    width: '100%',
                    maxWidth: '420px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '12px',
                    margin: 'auto',
                }}
            >
                {/* Compact Action Bar above Clerk Card */}
                <div
                    style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                        padding: '8px 10px',
                        borderRadius: '14px',
                        background: 'rgba(255, 255, 255, 0.94)',
                        border: '1px solid rgba(255, 255, 255, 0.85)',
                        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.14)',
                        boxSizing: 'border-box',
                    }}
                >
                    <Link
                        href={returnHref || '/cart'}
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            color: '#1a1a1a',
                            fontSize: '12.5px',
                            fontWeight: 700,
                            textDecoration: 'none',
                            padding: '6px 8px',
                            borderRadius: '8px',
                        }}
                    >
                        <ArrowLeft size={14} />
                        <span>{backLabel}</span>
                    </Link>

                    <div
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            background: '#f2f2ef',
                            borderRadius: '10px',
                            padding: '3px',
                            gap: '2px',
                        }}
                    >
                        <button
                            type="button"
                            onClick={() => setAuthView('sign-in')}
                            style={{
                                padding: '6px 12px',
                                borderRadius: '8px',
                                border: 'none',
                                cursor: 'pointer',
                                fontSize: '12px',
                                fontWeight: 700,
                                background: authView === 'sign-in' ? '#1a1a1a' : 'transparent',
                                color: authView === 'sign-in' ? '#ffffff' : '#555555',
                            }}
                        >
                            Sign In
                        </button>
                        <button
                            type="button"
                            onClick={() => setAuthView('sign-up')}
                            style={{
                                padding: '6px 12px',
                                borderRadius: '8px',
                                border: 'none',
                                cursor: 'pointer',
                                fontSize: '12px',
                                fontWeight: 700,
                                background: authView === 'sign-up' ? '#1a1a1a' : 'transparent',
                                color: authView === 'sign-up' ? '#ffffff' : '#555555',
                            }}
                        >
                            Sign Up
                        </button>
                    </div>
                </div>

                {authView === 'sign-in' ? (
                    <SignIn
                        routing="hash"
                        signUpUrl={buildCheckoutAuthUrl('sign-up', modeParam)}
                        fallbackRedirectUrl={checkoutCallbackUrl}
                        forceRedirectUrl={checkoutCallbackUrl}
                        appearance={clerkAppearance}
                    />
                ) : (
                    <SignUp
                        routing="hash"
                        signInUrl={buildCheckoutAuthUrl('sign-in', modeParam)}
                        fallbackRedirectUrl={checkoutCallbackUrl}
                        forceRedirectUrl={checkoutCallbackUrl}
                        appearance={clerkAppearance}
                    />
                )}
            </div>
        </div>
    );
}
