'use client';

import React from 'react';
import { X } from 'lucide-react';
import { SignIn } from '@clerk/nextjs';
import { useBodyScrollLock } from '@/hooks/useBodyScrollLock';
import { buildCheckoutAuthUrl, getCheckoutCallbackUrl } from '@/lib/checkoutAuthGate';
import AuthLegalNotice from '@/components/auth/AuthLegalNotice';

interface CheckoutAuthModalProps {
    isOpen: boolean;
    modeParam: string | null;
    onCancel: () => void;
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
    onCancel,
}: CheckoutAuthModalProps) {
    useBodyScrollLock(isOpen);

    if (!isOpen) return null;

    const checkoutCallbackUrl = getCheckoutCallbackUrl(modeParam);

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
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '10px',
                    maxWidth: '100%',
                    margin: 'auto',
                }}
            >
                <div
                    style={{
                        position: 'relative',
                        width: 'fit-content',
                        maxWidth: '100%',
                    }}
                >
                    <button
                        type="button"
                        onClick={onCancel}
                        aria-label="Close sign in popup"
                        title="Close"
                        style={{
                            position: 'absolute',
                            top: 14,
                            right: 14,
                            zIndex: 10,
                            width: 32,
                            height: 32,
                            borderRadius: '50%',
                            background: '#f5f5f3',
                            border: '1px solid #e5e5e0',
                            color: '#1a1a1a',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                        }}
                    >
                        <X size={16} />
                    </button>

                    <SignIn
                        routing="hash"
                        signUpUrl={buildCheckoutAuthUrl('sign-up', modeParam)}
                        fallbackRedirectUrl={checkoutCallbackUrl}
                        forceRedirectUrl={checkoutCallbackUrl}
                        appearance={clerkAppearance}
                    />
                </div>

                <AuthLegalNotice variant="modal" />
            </div>
        </div>
    );
}
