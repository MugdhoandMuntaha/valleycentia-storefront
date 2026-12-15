'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Gift, LogIn, Truck, UserPlus, X } from 'lucide-react';
import { useBodyScrollLock } from '@/hooks/useBodyScrollLock';
import AuthLegalNotice from '@/components/auth/AuthLegalNotice';

export const POST_ORDER_POPUP_DELAY_MS = 3000;

export interface ShouldShowPostOrderGuestModalParams {
    authLoading: boolean;
    isAuthenticated: boolean;
    dismissed: boolean;
    hasOrder: boolean;
}

/**
 * Shows the post-order sign-up / log-in popup only when the order is loaded,
 * auth has finished resolving, the customer is a guest, and it has not been dismissed.
 */
export function shouldShowPostOrderGuestModal(params: ShouldShowPostOrderGuestModalParams): boolean {
    if (params.authLoading || params.isAuthenticated || params.dismissed || !params.hasOrder) {
        return false;
    }
    return true;
}

/**
 * Builds the Sign-Up or Sign-In URL returning the customer to track their order
 * or open their account orders page after authenticating.
 */
export function buildPostOrderAuthUrl(type: 'sign-in' | 'sign-up', orderNumber?: string | null): string {
    const cleanOrder = typeof orderNumber === 'string' ? orderNumber.trim() : '';
    const callbackUrl = cleanOrder
        ? `/track?order=${encodeURIComponent(cleanOrder)}`
        : '/account/orders';
    const basePath = type === 'sign-up' ? '/auth/sign-up' : '/auth/sign-in';
    return `${basePath}?callbackUrl=${encodeURIComponent(callbackUrl)}`;
}

interface PostOrderGuestAuthModalProps {
    isOpen: boolean;
    orderNumber?: string | null;
    delayMs?: number;
    onClose: () => void;
}

export default function PostOrderGuestAuthModal({
    isOpen,
    orderNumber,
    delayMs = POST_ORDER_POPUP_DELAY_MS,
    onClose,
}: PostOrderGuestAuthModalProps) {
    const [isVisible, setIsVisible] = useState(false);
    const prefersReducedMotion = useReducedMotion();

    useEffect(() => {
        if (!isOpen) {
            setIsVisible(false);
            return;
        }
        const waitMs = Math.max(0, delayMs);
        if (waitMs === 0) {
            setIsVisible(true);
            return;
        }
        const timer = window.setTimeout(() => setIsVisible(true), waitMs);
        return () => window.clearTimeout(timer);
    }, [isOpen, delayMs]);

    useEffect(() => {
        if (!isVisible) return;
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isVisible, onClose]);

    useBodyScrollLock(isVisible);

    const signUpHref = buildPostOrderAuthUrl('sign-up', orderNumber);
    const signInHref = buildPostOrderAuthUrl('sign-in', orderNumber);

    return (
        <AnimatePresence>
            {isVisible && (
                <motion.div
                    className="no-print"
                    role="dialog"
                    aria-modal="true"
                    aria-label="Sign up or log in to claim your reward and track your order"
                    onClick={onClose}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: prefersReducedMotion ? 0.15 : 0.24, ease: 'easeOut' }}
                    style={{
                        position: 'fixed',
                        inset: 0,
                        zIndex: 300,
                        background: 'rgba(15, 15, 18, 0.45)',
                        backdropFilter: 'blur(6px)',
                        WebkitBackdropFilter: 'blur(6px)',
                        overflowY: 'auto',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '24px 16px',
                        boxSizing: 'border-box',
                        fontFamily: "'Inter', sans-serif",
                    }}
                >
                    <motion.div
                        onClick={(e) => e.stopPropagation()}
                        initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.98 }}
                        transition={{ duration: prefersReducedMotion ? 0.15 : 0.28, ease: [0.16, 1, 0.3, 1] }}
                        style={{
                            position: 'relative',
                            width: '100%',
                            maxWidth: '440px',
                            background: '#ffffff',
                            borderRadius: '20px',
                            padding: '28px 24px 24px',
                            border: '1px solid #eceae2',
                            boxShadow: '0 24px 64px rgba(0, 0, 0, 0.22)',
                            margin: 'auto',
                            boxSizing: 'border-box',
                        }}
                    >
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close popup"
                    title="Close"
                    style={{
                        position: 'absolute',
                        top: 14,
                        right: 14,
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

                <div style={{ textAlign: 'center', marginBottom: '18px' }}>
                    <div
                        style={{
                            width: '52px',
                            height: '52px',
                            borderRadius: '14px',
                            background: '#fffbeb',
                            border: '1px solid #fde68a',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginBottom: '12px',
                        }}
                    >
                        <Gift size={24} color="#b45309" />
                    </div>

                    <div
                        style={{
                            fontSize: '11px',
                            fontWeight: 700,
                            textTransform: 'uppercase',
                            letterSpacing: '0.6px',
                            color: '#92400e',
                            marginBottom: '6px',
                        }}
                    >
                        Order Confirmed{orderNumber ? ` • #${orderNumber}` : ''}
                    </div>

                    <h2
                        style={{
                            fontFamily: "'Outfit', sans-serif",
                            fontSize: '21px',
                            fontWeight: 800,
                            color: '#1a1a1a',
                            lineHeight: 1.25,
                            margin: '0 0 8px',
                        }}
                    >
                        Sign up or log in to claim your reward &amp; track your order
                    </h2>
                    <p
                        style={{
                            fontSize: '13px',
                            color: '#666666',
                            lineHeight: 1.5,
                            margin: 0,
                        }}
                    >
                        Your order has been placed. Create an account or log in now so you don&apos;t miss out:
                    </p>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '20px' }}>
                    <div
                        style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: '10px',
                            padding: '11px 12px',
                            borderRadius: '12px',
                            background: '#f8f8f5',
                            border: '1px solid #eceae2',
                        }}
                    >
                        <Gift size={18} color="#b45309" style={{ flexShrink: 0, marginTop: '1px' }} />
                        <div>
                            <div style={{ fontSize: '13px', fontWeight: 700, color: '#1a1a1a' }}>
                                Claim Your Reward
                            </div>
                            <div style={{ fontSize: '12px', color: '#666666', marginTop: '2px' }}>
                                Earn loyalty points from this purchase and unlock member discounts on future orders.
                            </div>
                        </div>
                    </div>

                    <div
                        style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: '10px',
                            padding: '11px 12px',
                            borderRadius: '12px',
                            background: '#f8f8f5',
                            border: '1px solid #eceae2',
                        }}
                    >
                        <Truck size={18} color="#1a1a1a" style={{ flexShrink: 0, marginTop: '1px' }} />
                        <div>
                            <div style={{ fontSize: '13px', fontWeight: 700, color: '#1a1a1a' }}>
                                Track Your Order
                            </div>
                            <div style={{ fontSize: '12px', color: '#666666', marginTop: '2px' }}>
                                View live courier status updates and manage delivery notifications in one place.
                            </div>
                        </div>
                    </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <Link
                        href={signUpHref}
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '8px',
                            width: '100%',
                            padding: '13px 18px',
                            borderRadius: '12px',
                            background: '#f5c518',
                            color: '#1a1a1a',
                            fontSize: '14px',
                            fontWeight: 800,
                            textDecoration: 'none',
                            boxSizing: 'border-box',
                        }}
                    >
                        <UserPlus size={16} />
                        <span>Sign Up &amp; Claim Reward</span>
                        <ArrowRight size={15} />
                    </Link>

                    <Link
                        href={signInHref}
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '8px',
                            width: '100%',
                            padding: '12px 18px',
                            borderRadius: '12px',
                            background: '#1a1a1a',
                            color: '#ffffff',
                            fontSize: '13.5px',
                            fontWeight: 700,
                            textDecoration: 'none',
                            boxSizing: 'border-box',
                        }}
                    >
                        <LogIn size={15} />
                        <span>Log In</span>
                    </Link>

                    <button
                        type="button"
                        onClick={onClose}
                        style={{
                            width: '100%',
                            padding: '9px 12px',
                            border: 'none',
                            background: 'transparent',
                            color: '#777777',
                            fontSize: '12.5px',
                            fontWeight: 600,
                            cursor: 'pointer',
                        }}
                    >
                        Continue as Guest
                    </button>
                </div>

                        <AuthLegalNotice variant="page" />
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
