'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
    Shield,
    Sparkles,
    Diamond,
    Crown,
    Award,
    CheckCircle,
    Clock,
    ArrowUpRight,
    Check,
    Lock,
    Layers,
} from 'lucide-react';
import { useRewards } from '@/hooks/useRewards';
import {
    REWARD_TIERS,
    RewardTier,
    TierName,
    TierKey,
    getTierAstryxVars,
} from '@/lib/rewardsConfig';

interface HistoryItem {
    id?: string;
    _id?: string;
    points: number;
    type: 'earned' | 'redeemed' | 'expired' | 'adjusted';
    description: string;
    orderId?: string;
    eligibleAmount?: number;
    createdAt: string;
}

type CategoryFilter = 'all' | 'unlocked' | 'locked';

export default function RewardsPage() {
    const { summary } = useRewards();
    const [history, setHistory] = useState<HistoryItem[]>([]);
    const [loadingHistory, setLoadingHistory] = useState(true);
    const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
    const [previewTierKey, setPreviewTierKey] = useState<TierKey | null>(null);

    useEffect(() => {
        fetch('/api/rewards/history')
            .then(res => res.json())
            .then(data => {
                if (data.success && Array.isArray(data.history)) {
                    setHistory(data.history);
                }
            })
            .catch(() => {})
            .finally(() => setLoadingHistory(false));
    }, []);

    useEffect(() => {
        if (typeof window === 'undefined') return;
        const onActiveTierChange = (ev: Event) => {
            const customEv = ev as CustomEvent<{ key?: TierKey }>;
            if (customEv.detail?.key) {
                setPreviewTierKey(customEv.detail.key);
            }
        };
        window.addEventListener('vc-rewards-active-tier', onActiveTierChange);
        return () => window.removeEventListener('vc-rewards-active-tier', onActiveTierChange);
    }, []);

    const userPoints = summary?.lifetimePoints ?? summary?.points ?? 0;
    const pendingPoints = summary?.pendingPoints ?? 0;
    const currentTierName: TierName = summary?.tier ?? 'Bronze';
    const currentTierKey: TierKey = summary?.tierKey ?? 'bronze';
    const activeFocusedKey = previewTierKey || currentTierKey;

    const unlockedCount = useMemo(
        () => REWARD_TIERS.filter(t => userPoints >= t.minPoints).length,
        [userPoints]
    );
    const lockedCount = REWARD_TIERS.length - unlockedCount;

    const visibleTiers = useMemo(() => {
        if (categoryFilter === 'unlocked') {
            return REWARD_TIERS.filter(t => userPoints >= t.minPoints);
        }
        if (categoryFilter === 'locked') {
            return REWARD_TIERS.filter(t => userPoints < t.minPoints);
        }
        return REWARD_TIERS;
    }, [categoryFilter, userPoints]);

    const handleInspectTier = (tier: RewardTier) => {
        setPreviewTierKey(tier.key);
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('vc-rewards-focus-tier', { detail: { key: tier.key } }));
        }
    };

    const getTierIcon = (name: TierName, size = 18) => {
        switch (name) {
            case 'Bronze': return <Shield size={size} />;
            case 'Silver': return <Shield size={size} />;
            case 'Gold': return <Sparkles size={size} />;
            case 'Diamond': return <Diamond size={size} />;
            case 'Platinum': return <Award size={size} />;
            case 'VIP': return <Crown size={size} />;
            case 'Centia Code Black': return <Crown size={size} />;
            default: return <Shield size={size} />;
        }
    };

    const filterTabs: { id: CategoryFilter; label: string; count: number }[] = [
        { id: 'all', label: 'All Categories', count: REWARD_TIERS.length },
        { id: 'unlocked', label: 'Unlocked', count: unlockedCount },
        { id: 'locked', label: 'Upcoming', count: lockedCount },
    ];

    return (
        <div
            className="astryx-rewards-shell"
            style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 24,
                fontFamily: "'Inter', sans-serif",
            }}
        >
            {/* Tier Ladder & Reward Categories Guide (Astryx-Tokenized Surface Architecture) */}
            <section
                id="tiers"
                className="astryx-panel"
                aria-label="Tier Ladder and Benefits"
                style={{
                    background: '#ffffff',
                    borderRadius: 20,
                    border: '1px solid #EAE2D6',
                    boxShadow: '0 2px 12px rgba(36, 20, 14, 0.04)',
                    overflow: 'hidden',
                }}
            >
                {/* Warm Astryx Chocolate/Cream Header Band */}
                <div
                    className="astryx-panel-header"
                    style={{
                        background: 'linear-gradient(180deg, #FFFCF7 0%, #FAF5EC 100%)',
                        borderBottom: '1px solid #EAE2D6',
                        padding: '22px 24px 18px',
                        display: 'flex',
                        alignItems: 'flex-end',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: 16,
                    }}
                >
                    <div style={{ maxWidth: 560 }}>
                        <div
                            style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 6,
                                padding: '3px 10px',
                                borderRadius: 999,
                                background: '#EDE4D4',
                                border: '1px solid #DFD2BE',
                                color: '#6B3E14',
                                fontSize: 10.5,
                                fontWeight: 700,
                                letterSpacing: '0.07em',
                                textTransform: 'uppercase',
                                marginBottom: 10,
                            }}
                        >
                            <Layers size={11} />
                            <span>Valley Centia Club • Reward Categories</span>
                        </div>

                        <h2
                            style={{
                                fontFamily: "'Outfit', sans-serif",
                                fontSize: 21,
                                fontWeight: 700,
                                color: '#1a1a1a',
                                margin: '0 0 5px',
                                letterSpacing: '-0.015em',
                            }}
                        >
                            Membership Tiers & Privileges
                        </h2>
                        <p style={{ fontSize: 13, color: '#6B4E35', margin: 0, lineHeight: 1.45 }}>
                            Earn 1 point for every ৳100 spent on delivered orders. Select any tier category below to preview its membership card above.
                        </p>
                    </div>

                    {/* Astryx Segmented Category Filter */}
                    <div
                        role="tablist"
                        aria-label="Filter reward tier categories"
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            padding: 4,
                            borderRadius: 12,
                            background: '#EFE7DA',
                            border: '1px solid #E2D4C0',
                        }}
                    >
                        {filterTabs.map((tab) => {
                            const isActive = categoryFilter === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    role="tab"
                                    aria-selected={isActive}
                                    onClick={() => setCategoryFilter(tab.id)}
                                    className="astryx-filter-tab"
                                    style={{
                                        border: 'none',
                                        borderRadius: 9,
                                        padding: '7px 12px',
                                        fontSize: 12,
                                        fontWeight: isActive ? 700 : 600,
                                        cursor: 'pointer',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: 6,
                                        background: isActive ? '#24140e' : 'transparent',
                                        color: isActive ? '#FFFCF7' : '#5C432D',
                                        boxShadow: isActive ? '0 1px 3px rgba(36, 20, 14, 0.2)' : 'none',
                                        transition: 'all 160ms ease',
                                    }}
                                >
                                    <span>{tab.label}</span>
                                    <span
                                        style={{
                                            fontSize: 10.5,
                                            fontWeight: 700,
                                            padding: '1px 6px',
                                            borderRadius: 999,
                                            background: isActive ? 'rgba(226, 201, 146, 0.22)' : 'rgba(140, 89, 39, 0.12)',
                                            color: isActive ? '#E2C992' : '#6B4E35',
                                        }}
                                    >
                                        {tab.count}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Category Cards Grid */}
                <div style={{ padding: '20px 24px 24px' }}>
                    {visibleTiers.length === 0 ? (
                        <div
                            style={{
                                padding: '32px 20px',
                                borderRadius: 14,
                                background: '#FFFCF7',
                                border: '1px dashed #DFD2BE',
                                textAlign: 'center',
                                color: '#6B4E35',
                                fontSize: 13,
                                fontWeight: 500,
                            }}
                        >
                            You have unlocked every tier category in the Valley Centia Club.
                        </div>
                    ) : (
                        <div className="astryx-categories-grid">
                            {visibleTiers.map((tier) => {
                                const isCurrent = tier.name === currentTierName;
                                const isUnlocked = userPoints >= tier.minPoints;
                                const isPreviewed = activeFocusedKey === tier.key;
                                const isObsidian = tier.key === 'centia_black';
                                const astryx = tier.theme.astryx;
                                const pointsNeeded = Math.max(0, tier.minPoints - userPoints);
                                const bdtNeeded = pointsNeeded * 100;
                                const progressPct = tier.minPoints === 0
                                    ? 100
                                    : Math.min(100, Math.max(0, Math.round((userPoints / tier.minPoints) * 100)));

                                return (
                                    <button
                                        key={tier.name}
                                        type="button"
                                        onClick={() => handleInspectTier(tier)}
                                        aria-pressed={isPreviewed}
                                        className={`astryx-tier-card ${isCurrent ? 'is-current' : ''} ${isPreviewed ? 'is-previewed' : ''} ${isObsidian ? 'is-obsidian' : ''}`}
                                        style={{
                                            ...(getTierAstryxVars(tier) as React.CSSProperties),
                                            background: astryx.surfaceBg,
                                            borderRadius: 16,
                                            border: (isCurrent || isPreviewed)
                                                ? `1.5px solid ${astryx.surfaceBorderStrong}`
                                                : `1px solid ${astryx.surfaceBorder}`,
                                            padding: '18px 18px 16px',
                                            position: 'relative',
                                            boxShadow: (isCurrent || isPreviewed)
                                                ? `0 8px 24px -6px ${astryx.haloColor}, 0 2px 6px rgba(0,0,0,0.04)`
                                                : '0 1px 3px rgba(0,0,0,0.03)',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            justifyContent: 'space-between',
                                            textAlign: 'left',
                                            cursor: 'pointer',
                                            width: '100%',
                                            transition: 'transform 160ms ease, box-shadow 180ms ease, border-color 180ms ease',
                                        }}
                                    >
                                        <div style={{ width: '100%' }}>
                                            {/* Top Identity Row: Crest + Tier Title + Status Pills */}
                                            <div
                                                style={{
                                                    display: 'flex',
                                                    alignItems: 'flex-start',
                                                    justifyContent: 'space-between',
                                                    gap: 10,
                                                    marginBottom: 10,
                                                }}
                                            >
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0 }}>
                                                    <div
                                                        style={{
                                                            width: 40,
                                                            height: 40,
                                                            borderRadius: 11,
                                                            background: tier.theme.bgGradient,
                                                            border: `1px solid ${tier.theme.cardBorder}`,
                                                            color: tier.theme.textAccent,
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                            flexShrink: 0,
                                                            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.22), 0 2px 6px rgba(0,0,0,0.08)',
                                                        }}
                                                    >
                                                        {getTierIcon(tier.name, 18)}
                                                    </div>
                                                    <div style={{ minWidth: 0 }}>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                                            <h3
                                                                style={{
                                                                    fontSize: 15.5,
                                                                    fontWeight: 700,
                                                                    color: astryx.surfaceInk,
                                                                    margin: 0,
                                                                    fontFamily: "'Outfit', sans-serif",
                                                                    letterSpacing: '-0.01em',
                                                                }}
                                                            >
                                                                {tier.name}
                                                            </h3>
                                                        </div>
                                                        <div
                                                            style={{
                                                                display: 'inline-flex',
                                                                alignItems: 'center',
                                                                gap: 5,
                                                                marginTop: 3,
                                                                fontSize: 11,
                                                                fontWeight: 700,
                                                                color: astryx.surfaceAccentInk,
                                                            }}
                                                        >
                                                            <span>{astryx.multiplierBadge}</span>
                                                            <span style={{ opacity: 0.45 }}>•</span>
                                                            <span style={{ color: astryx.surfaceSubInk, fontWeight: 600 }}>
                                                                {tier.minPoints === 0 ? 'Entry Tier' : `${tier.minPoints.toLocaleString()} pts`}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Astryx Compact Status Badge */}
                                                {isCurrent ? (
                                                    <span
                                                        style={{
                                                            fontSize: 10.5,
                                                            fontWeight: 700,
                                                            padding: '4px 9px',
                                                            borderRadius: 999,
                                                            background: isObsidian ? '#E2C992' : '#24140e',
                                                            color: isObsidian ? '#111113' : '#FFFCF7',
                                                            letterSpacing: '0.02em',
                                                            display: 'inline-flex',
                                                            alignItems: 'center',
                                                            gap: 5,
                                                            flexShrink: 0,
                                                        }}
                                                    >
                                                        <span
                                                            style={{
                                                                width: 5,
                                                                height: 5,
                                                                borderRadius: '50%',
                                                                background: isObsidian ? '#24140e' : '#f59e0b',
                                                            }}
                                                        />
                                                        Current
                                                    </span>
                                                ) : isUnlocked ? (
                                                    <span
                                                        style={{
                                                            fontSize: 10.5,
                                                            fontWeight: 700,
                                                            padding: '4px 9px',
                                                            borderRadius: 999,
                                                            background: isObsidian ? 'rgba(34, 197, 94, 0.16)' : '#e6f4ea',
                                                            color: isObsidian ? '#86efac' : '#137333',
                                                            display: 'inline-flex',
                                                            alignItems: 'center',
                                                            gap: 4,
                                                            flexShrink: 0,
                                                        }}
                                                    >
                                                        <CheckCircle size={11} /> Unlocked
                                                    </span>
                                                ) : (
                                                    <span
                                                        style={{
                                                            fontSize: 10.5,
                                                            fontWeight: 700,
                                                            padding: '4px 9px',
                                                            borderRadius: 999,
                                                            background: astryx.surfacePillBg,
                                                            color: astryx.surfacePillText,
                                                            display: 'inline-flex',
                                                            alignItems: 'center',
                                                            gap: 4,
                                                            flexShrink: 0,
                                                        }}
                                                    >
                                                        <Lock size={10} /> Locked
                                                    </span>
                                                )}
                                            </div>

                                            {/* Tagline */}
                                            <p
                                                style={{
                                                    fontSize: 12,
                                                    color: astryx.surfaceSubInk,
                                                    margin: '0 0 12px',
                                                    lineHeight: 1.45,
                                                }}
                                            >
                                                {tier.tagline}
                                            </p>

                                            {/* Astryx Recessed Threshold & Progress Band */}
                                            <div
                                                style={{
                                                    borderRadius: 11,
                                                    background: astryx.surfaceTintBg,
                                                    border: `1px solid ${astryx.surfaceBorder}`,
                                                    padding: '9px 11px',
                                                    marginBottom: 13,
                                                }}
                                            >
                                                <div
                                                    style={{
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'space-between',
                                                        gap: 8,
                                                        fontSize: 11,
                                                        fontWeight: 600,
                                                        color: astryx.surfaceInk,
                                                        marginBottom: 6,
                                                    }}
                                                >
                                                    <span>
                                                        {isUnlocked
                                                            ? tier.minPoints === 0
                                                                ? 'Active from first order'
                                                                : `Unlocked (${tier.minPoints.toLocaleString()} pts)`
                                                            : `${pointsNeeded.toLocaleString()} pts to unlock`}
                                                    </span>
                                                    <span style={{ color: astryx.surfaceSubInk, fontSize: 10.5 }}>
                                                        {isUnlocked ? '100%' : `~৳${bdtNeeded.toLocaleString()} • ${progressPct}%`}
                                                    </span>
                                                </div>
                                                <div
                                                    style={{
                                                        width: '100%',
                                                        height: 5,
                                                        borderRadius: 999,
                                                        background: isObsidian ? 'rgba(255, 255, 255, 0.14)' : 'rgba(36, 20, 14, 0.12)',
                                                        overflow: 'hidden',
                                                    }}
                                                >
                                                    <div
                                                        style={{
                                                            width: `${progressPct}%`,
                                                            height: '100%',
                                                            borderRadius: 999,
                                                            background: isObsidian
                                                                ? 'linear-gradient(90deg, #a88a50, #e2c992)'
                                                                : tier.theme.progressFill,
                                                        }}
                                                    />
                                                </div>
                                            </div>

                                            {/* Structured Privileges List */}
                                            <ul
                                                style={{
                                                    margin: 0,
                                                    padding: 0,
                                                    listStyle: 'none',
                                                    display: 'flex',
                                                    flexDirection: 'column',
                                                    gap: 7,
                                                }}
                                            >
                                                {tier.benefits.map((benefit, idx) => (
                                                    <li
                                                        key={idx}
                                                        style={{
                                                            fontSize: 12,
                                                            color: astryx.surfaceInk,
                                                            display: 'flex',
                                                            alignItems: 'flex-start',
                                                            gap: 8,
                                                            lineHeight: 1.4,
                                                        }}
                                                    >
                                                        <span
                                                            style={{
                                                                width: 16,
                                                                height: 16,
                                                                borderRadius: 999,
                                                                background: astryx.surfacePillBg,
                                                                color: astryx.surfaceAccentInk,
                                                                display: 'inline-flex',
                                                                alignItems: 'center',
                                                                justifyContent: 'center',
                                                                flexShrink: 0,
                                                                marginTop: 1,
                                                            }}
                                                        >
                                                            <Check size={10} strokeWidth={2.75} />
                                                        </span>
                                                        <span>{benefit}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>

                                        {/* Footer Preview / Card Sync Cue */}
                                        <div
                                            style={{
                                                marginTop: 14,
                                                paddingTop: 10,
                                                borderTop: `1px solid ${astryx.surfaceBorder}`,
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'space-between',
                                                fontSize: 11.5,
                                                fontWeight: 600,
                                                color: isPreviewed ? astryx.surfaceAccentInk : astryx.surfaceSubInk,
                                            }}
                                        >
                                            <span>{isPreviewed ? 'Showing in card carousel' : 'Preview card above'}</span>
                                            <ArrowUpRight size={14} />
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>
            </section>

            {/* Points History Ledger (Astryx Hairline Surface) */}
            <section
                id="history"
                aria-label="Points History and Ledger"
                style={{
                    background: '#ffffff',
                    borderRadius: 20,
                    border: '1px solid #EAE2D6',
                    boxShadow: '0 2px 12px rgba(36, 20, 14, 0.04)',
                    overflow: 'hidden',
                }}
            >
                <div
                    style={{
                        background: 'linear-gradient(180deg, #FFFCF7 0%, #FAF5EC 100%)',
                        borderBottom: '1px solid #EAE2D6',
                        padding: '20px 24px 16px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: 12,
                    }}
                >
                    <div>
                        <h2 style={{ fontFamily: "'Outfit', sans-serif", fontSize: 18, fontWeight: 700, color: '#1a1a1a', margin: '0 0 4px' }}>
                            Points History
                        </h2>
                        <p style={{ fontSize: 13, color: '#6B4E35', margin: 0 }}>
                            Ledger of points earned from completed orders and promotions.
                        </p>
                    </div>

                    {/* Compact Astryx Ledger Metrics Strip */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span
                            style={{
                                fontSize: 11.5,
                                fontWeight: 700,
                                padding: '5px 11px',
                                borderRadius: 999,
                                background: '#24140e',
                                color: '#FFFCF7',
                            }}
                        >
                            {userPoints.toLocaleString()} pts • {currentTierName}
                        </span>
                        {pendingPoints > 0 && (
                            <span
                                style={{
                                    fontSize: 11.5,
                                    fontWeight: 700,
                                    padding: '5px 11px',
                                    borderRadius: 999,
                                    background: '#EDE4D4',
                                    border: '1px solid #DFD2BE',
                                    color: '#6B3E14',
                                }}
                            >
                                +{pendingPoints.toLocaleString()} pending
                            </span>
                        )}
                    </div>
                </div>

                <div style={{ padding: '18px 24px 22px' }}>
                    {loadingHistory ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                            {Array.from({ length: 3 }).map((_, i) => (
                                <div key={i} style={{ height: 52, borderRadius: 12, background: '#FAF5EC', border: '1px solid #EFE7DA' }} />
                            ))}
                        </div>
                    ) : history.length === 0 ? (
                        <div
                            style={{
                                padding: '36px 20px',
                                textAlign: 'center',
                                color: '#6B4E35',
                                background: '#FFFCF7',
                                borderRadius: 14,
                                border: '1px dashed #DFD2BE',
                            }}
                        >
                            <Clock size={30} style={{ margin: '0 auto 10px', opacity: 0.5, color: '#8C5927' }} />
                            <div style={{ fontSize: 14, fontWeight: 700, color: '#24140e' }}>No Points History Yet</div>
                            <p style={{ fontSize: 12.5, margin: '6px 0 0', color: '#6B4E35' }}>
                                Your delivered orders will automatically earn 1 point for every ৳100 spent.
                            </p>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            {history.map((tx, idx) => {
                                const isCredit = tx.points >= 0;
                                return (
                                    <div
                                        key={tx.id || tx._id || `${tx.createdAt}-${idx}`}
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            gap: 12,
                                            padding: '12px 14px',
                                            borderRadius: 12,
                                            background: '#FFFCF7',
                                            border: '1px solid #EFE7DA',
                                        }}
                                    >
                                        <div style={{ minWidth: 0 }}>
                                            <div style={{ fontSize: 13, fontWeight: 600, color: '#1a1a1a' }}>
                                                {tx.description}
                                            </div>
                                            <div style={{ fontSize: 11.5, color: '#78624D', marginTop: 3 }}>
                                                {new Date(tx.createdAt).toLocaleDateString('en-US', {
                                                    month: 'short',
                                                    day: 'numeric',
                                                    year: 'numeric',
                                                })}
                                                {tx.eligibleAmount && ` • Eligible: ৳${tx.eligibleAmount.toLocaleString()}`}
                                            </div>
                                        </div>
                                        <span
                                            style={{
                                                fontSize: 12.5,
                                                fontWeight: 700,
                                                padding: '4px 10px',
                                                borderRadius: 999,
                                                flexShrink: 0,
                                                background: isCredit ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)',
                                                color: isCredit ? '#047857' : '#b91c1c',
                                            }}
                                        >
                                            {isCredit ? `+${tx.points}` : tx.points} pts
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </section>

            <style jsx>{`
                .astryx-categories-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(290px, 1fr));
                    gap: 16px;
                }

                .astryx-tier-card:hover {
                    transform: translateY(-2px);
                    border-color: var(--astryx-border-strong) !important;
                }

                .astryx-tier-card:focus-visible,
                .astryx-filter-tab:focus-visible {
                    outline: 2px solid #8C5927;
                    outline-offset: 2px;
                }

                .astryx-tier-card.is-obsidian:focus-visible {
                    outline-color: #C9A96E;
                }

                @media (max-width: 640px) {
                    .astryx-panel-header {
                        padding: 18px 16px 14px !important;
                    }
                    .astryx-categories-grid {
                        grid-template-columns: 1fr;
                        gap: 12px;
                    }
                }

                @media (prefers-reduced-motion: reduce) {
                    .astryx-tier-card,
                    .astryx-filter-tab {
                        transition: none !important;
                    }
                    .astryx-tier-card:hover {
                        transform: none !important;
                    }
                }
            `}</style>
        </div>
    );
}
