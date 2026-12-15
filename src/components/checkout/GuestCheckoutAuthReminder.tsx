'use client';

import React from 'react';
import { LogIn, Sparkles, UserPlus, X } from 'lucide-react';

export interface ShouldShowGuestAuthReminderParams {
    authLoading: boolean;
    isAuthenticated: boolean;
    dismissed: boolean;
}

/**
 * Displays the non-blocking sign-in / sign-up reminder only for signed-out
 * guest shoppers who have not dismissed the banner.
 */
export function shouldShowGuestAuthReminder(params: ShouldShowGuestAuthReminderParams): boolean {
    if (params.authLoading || params.isAuthenticated || params.dismissed) {
        return false;
    }
    return true;
}

/**
 * Builds an auth route URL that returns the shopper directly back to their
 * active checkout session (including buy_now or selected item mode).
 */
export function buildCheckoutAuthUrl(type: 'sign-in' | 'sign-up', modeParam: string | null): string {
    const cleanMode = modeParam === 'buy_now' || modeParam === 'selected' ? modeParam : null;
    const callbackUrl = cleanMode ? `/checkout?mode=${encodeURIComponent(cleanMode)}` : '/checkout';
    const basePath = type === 'sign-up' ? '/auth/sign-up' : '/auth/sign-in';
    return `${basePath}?callbackUrl=${encodeURIComponent(callbackUrl)}`;
}

interface GuestCheckoutAuthReminderProps {
    modeParam: string | null;
    onNavigateAuth: (href: string) => void;
    onDismiss: () => void;
}

export default function GuestCheckoutAuthReminder({
    modeParam,
    onNavigateAuth,
    onDismiss,
}: GuestCheckoutAuthReminderProps) {
    return (
        <div
            role="region"
            aria-label="Guest account reminder"
            style={{
                background: '#ffffff',
                border: '1px solid #e8e4d8',
                borderLeft: '4px solid #f5c518',
                borderRadius: '14px',
                padding: '14px 18px',
                boxShadow: '0 2px 10px rgba(0,0,0,0.04)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '14px',
                position: 'relative',
            }}
        >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', flex: '1 1 320px', minWidth: 0 }}>
                <div
                    style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '10px',
                        background: '#fffbeb',
                        border: '1px solid #fde68a',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                    }}
                >
                    <Sparkles size={17} color="#b45309" />
                </div>

                <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span
                            style={{
                                fontFamily: "'Outfit', sans-serif",
                                fontSize: '14px',
                                fontWeight: 700,
                                color: '#1a1a1a',
                            }}
                        >
                            Checking out as a guest
                        </span>
                        <span
                            style={{
                                fontSize: '10px',
                                fontWeight: 700,
                                textTransform: 'uppercase',
                                letterSpacing: '0.4px',
                                padding: '2px 7px',
                                borderRadius: '9999px',
                                background: '#fef3c7',
                                color: '#92400e',
                            }}
                        >
                            Optional
                        </span>
                    </div>
                    <p
                        style={{
                            margin: '3px 0 0',
                            fontSize: '12.5px',
                            lineHeight: 1.45,
                            color: '#555555',
                        }}
                    >
                        Log in or sign up to track your order easily, save addresses, and earn loyalty rewards — or continue below to place your order as a guest.
                    </p>
                </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <button
                    type="button"
                    onClick={() => onNavigateAuth(buildCheckoutAuthUrl('sign-in', modeParam))}
                    style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '8px 14px',
                        borderRadius: '9px',
                        border: '1px solid #d4d4d4',
                        background: '#ffffff',
                        color: '#1a1a1a',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                    }}
                >
                    <LogIn size={14} />
                    <span>Log In</span>
                </button>

                <button
                    type="button"
                    onClick={() => onNavigateAuth(buildCheckoutAuthUrl('sign-up', modeParam))}
                    style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '8px 14px',
                        borderRadius: '9px',
                        border: '1px solid #1a1a1a',
                        background: '#1a1a1a',
                        color: '#ffffff',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                    }}
                >
                    <UserPlus size={14} />
                    <span>Sign Up</span>
                </button>

                <button
                    type="button"
                    onClick={onDismiss}
                    aria-label="Dismiss login reminder"
                    title="Dismiss reminder"
                    style={{
                        width: '30px',
                        height: '30px',
                        borderRadius: '8px',
                        border: 'none',
                        background: 'transparent',
                        color: '#888888',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                    }}
                >
                    <X size={15} />
                </button>
            </div>
        </div>
    );
}
