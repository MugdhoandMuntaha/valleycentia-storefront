'use client';

import React from 'react';
import Link from 'next/link';

interface AuthLegalNoticeProps {
    variant?: 'page' | 'modal';
}

const linkStyle: React.CSSProperties = {
    color: '#1a1a1a',
    fontWeight: 700,
    textDecoration: 'underline',
    textUnderlineOffset: '3px',
};

export default function AuthLegalNotice({ variant = 'page' }: AuthLegalNoticeProps) {
    const isModal = variant === 'modal';

    return (
        <p
            style={{
                margin: isModal ? 0 : '14px 0 0',
                maxWidth: '400px',
                width: '100%',
                textAlign: 'center',
                fontFamily: "'Inter', sans-serif",
                fontSize: '12px',
                lineHeight: 1.5,
                color: isModal ? '#444444' : '#555555',
                ...(isModal
                    ? {
                        background: 'rgba(255, 255, 255, 0.94)',
                        border: '1px solid #eceae2',
                        borderRadius: '12px',
                        padding: '10px 14px',
                        boxShadow: '0 6px 20px rgba(0,0,0,0.12)',
                        boxSizing: 'border-box',
                    }
                    : {}),
            }}
        >
            By continuing you are agreeing to our{' '}
            <Link href="/terms" target="_blank" rel="noopener noreferrer" style={linkStyle}>
                Terms and Conditions
            </Link>{' '}
            and{' '}
            <Link href="/privacy" target="_blank" rel="noopener noreferrer" style={linkStyle}>
                Privacy Policy
            </Link>
            .
        </p>
    );
}
