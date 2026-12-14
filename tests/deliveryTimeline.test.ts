import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
    buildDeliveryTimeline,
    isLiveTrackableStatus,
} from '../src/components/account/deliveryTimelineUtils.ts';
import type { UserOrder } from '../src/lib/db/queries/types.ts';

function makeOrder(overrides: Partial<UserOrder> = {}): UserOrder {
    return {
        id: '6745a1b2c3d4e5f6a7b8c9d0',
        order_number: 'VC-3011-000111',
        status: 'pending',
        payment_status: 'pending',
        payment_method: 'cod',
        subtotal: 1200,
        shipping_cost: 60,
        discount_amount: 0,
        tax: 0,
        total: 1260,
        shipping_name: 'Test Customer',
        shipping_phone: '01711111111',
        shipping_city: 'Dhaka',
        shipping_state: 'Dhaka',
        created_at: '2026-11-30T10:00:00.000Z',
        order_items: [],
        status_history: [
            {
                status: 'pending',
                note: 'COD order placed — awaiting staff confirmation',
                created_at: '2026-11-30T10:00:00.000Z',
            },
        ],
        ...overrides,
    };
}

describe('Delivery Timeline & OMS Lifecycle Wiring', () => {
    it('renders all 7 lifecycle steps from Order Placed through Delivered', () => {
        const pendingTimeline = buildDeliveryTimeline(makeOrder({ status: 'pending' }));
        assert.deepEqual(
            pendingTimeline.steps.map((s) => s.label),
            [
                'Order Placed',
                'Pending',
                'Confirmed / Cancelled',
                'Processing',
                'Shipped',
                'In Transit',
                'Delivered',
            ]
        );
        assert.equal(pendingTimeline.steps[0].state, 'completed');
        assert.equal(pendingTimeline.steps[1].state, 'current');
        assert.equal(pendingTimeline.steps[2].state, 'upcoming');
        assert.equal(isLiveTrackableStatus('pending'), true);
    });

    it('progresses step states accurately across confirmed -> processing -> shipped -> in_transit -> delivered', () => {
        const processing = buildDeliveryTimeline(
            makeOrder({
                status: 'processing',
                status_history: [
                    { status: 'pending', note: 'Placed', created_at: '2026-11-30T10:00:00.000Z' },
                    { status: 'confirmed', note: 'Confirmed by staff', created_at: '2026-11-30T10:15:00.000Z' },
                    { status: 'processing', note: 'Packing items', created_at: '2026-11-30T10:30:00.000Z' },
                ],
            })
        );
        assert.equal(processing.steps[2].label, 'Confirmed');
        assert.equal(processing.steps[2].state, 'completed');
        assert.equal(processing.steps[3].label, 'Processing');
        assert.equal(processing.steps[3].state, 'current');
        assert.equal(processing.steps[4].state, 'upcoming');

        const inTransit = buildDeliveryTimeline(
            makeOrder({
                status: 'in_transit',
                tracking_number: 'SF-998877',
                status_history: [
                    { status: 'pending', note: 'Placed', created_at: '2026-11-30T10:00:00.000Z' },
                    { status: 'confirmed', note: 'Confirmed', created_at: '2026-11-30T10:15:00.000Z' },
                    { status: 'processing', note: 'Packed', created_at: '2026-11-30T10:30:00.000Z' },
                    { status: 'shipped', note: 'Dispatched', created_at: '2026-11-30T11:00:00.000Z' },
                    { status: 'in_transit', note: 'Courier hub transit', created_at: '2026-11-30T14:00:00.000Z' },
                ],
            })
        );
        assert.equal(inTransit.steps[4].state, 'completed');
        assert.equal(inTransit.steps[5].label, 'In Transit');
        assert.equal(inTransit.steps[5].state, 'current');
        assert.equal(inTransit.steps[6].state, 'upcoming');

        const delivered = buildDeliveryTimeline(
            makeOrder({
                status: 'delivered',
                delivered_at: '2026-12-01T16:00:00.000Z',
            })
        );
        assert.equal(delivered.steps[6].label, 'Delivered');
        assert.equal(delivered.steps[6].state, 'completed');
        assert.equal(delivered.steps[6].timestamp, '2026-12-01T16:00:00.000Z');
        assert.equal(isLiveTrackableStatus('delivered'), false);
    });

    it('handles cancellation before fulfillment and later-stage cancellation cleanly', () => {
        const earlyCancel = buildDeliveryTimeline(
            makeOrder({
                status: 'cancelled',
                cancelled_at: '2026-11-30T10:20:00.000Z',
                cancellation_reason: 'Customer requested cancellation',
                status_history: [
                    { status: 'pending', note: 'Placed', created_at: '2026-11-30T10:00:00.000Z' },
                    { status: 'cancelled', note: 'Customer requested cancellation', created_at: '2026-11-30T10:20:00.000Z' },
                ],
            })
        );
        assert.equal(earlyCancel.isCancelled, true);
        assert.equal(earlyCancel.steps[0].state, 'completed');
        assert.equal(earlyCancel.steps[1].state, 'completed');
        assert.equal(earlyCancel.steps[2].label, 'Cancelled');
        assert.equal(earlyCancel.steps[2].state, 'cancelled');
        assert.equal(earlyCancel.steps[3].state, 'skipped');
        assert.equal(earlyCancel.exceptionBanner?.tone, 'error');
        assert.equal(isLiveTrackableStatus('cancelled'), false);

        const lateCancel = buildDeliveryTimeline(
            makeOrder({
                status: 'cancelled',
                cancellation_reason: 'Out of stock during packing',
                status_history: [
                    { status: 'pending', note: 'Placed', created_at: '2026-11-30T10:00:00.000Z' },
                    { status: 'confirmed', note: 'Confirmed', created_at: '2026-11-30T10:15:00.000Z' },
                    { status: 'processing', note: 'Packing', created_at: '2026-11-30T10:30:00.000Z' },
                    { status: 'cancelled', note: 'Out of stock during packing', created_at: '2026-11-30T11:00:00.000Z' },
                ],
            })
        );
        assert.equal(lateCancel.steps[2].label, 'Confirmed');
        assert.equal(lateCancel.steps[2].state, 'completed');
        assert.equal(lateCancel.steps[3].state, 'completed');
        assert.equal(lateCancel.steps[4].state, 'skipped');
        assert.match(lateCancel.exceptionBanner?.detail || '', /Out of stock/);
    });

    it('backfills skipped intermediate milestone timestamps without overwriting existing timestamps or leaking cancellations', () => {
        // Multi-step skips: pending (10:00) -> processing (10:30) -> delivered (16:00)
        const multiSkip = buildDeliveryTimeline(
            makeOrder({
                status: 'delivered',
                created_at: '2026-11-24T10:00:00.000Z',
                delivered_at: '2026-11-24T16:00:00.000Z',
                status_history: [
                    { status: 'pending', created_at: '2026-11-24T10:00:00.000Z', note: null },
                    { status: 'processing', created_at: '2026-11-24T10:30:00.000Z', note: null },
                    { status: 'delivered', created_at: '2026-11-24T16:00:00.000Z', note: null },
                ],
            })
        );
        const multiTimestamps = Object.fromEntries(multiSkip.steps.map((s) => [s.key, s.timestamp]));
        assert.equal(multiTimestamps.placed, '2026-11-24T10:00:00.000Z');
        assert.equal(multiTimestamps.pending, '2026-11-24T10:00:00.000Z');
        assert.equal(multiTimestamps.decision, '2026-11-24T10:30:00.000Z');
        assert.equal(multiTimestamps.processing, '2026-11-24T10:30:00.000Z');
        assert.equal(multiTimestamps.shipped, '2026-11-24T16:00:00.000Z');
        assert.equal(multiTimestamps.in_transit, '2026-11-24T16:00:00.000Z');
        assert.equal(multiTimestamps.delivered, '2026-11-24T16:00:00.000Z');

        // Direct pending -> processing -> cancelled: Confirmed inherits Processing timestamp, skipped steps stay null
        const directCancel = buildDeliveryTimeline(
            makeOrder({
                status: 'cancelled',
                created_at: '2026-11-24T10:00:00.000Z',
                cancelled_at: '2026-11-24T12:00:00.000Z',
                status_history: [
                    { status: 'pending', created_at: '2026-11-24T10:00:00.000Z', note: null },
                    { status: 'processing', created_at: '2026-11-24T10:30:00.000Z', note: null },
                    { status: 'cancelled', created_at: '2026-11-24T12:00:00.000Z', note: null },
                ],
            })
        );
        const directCancelSteps = Object.fromEntries(directCancel.steps.map((s) => [s.key, { state: s.state, timestamp: s.timestamp }]));
        assert.deepEqual(directCancelSteps.decision, { state: 'completed', timestamp: '2026-11-24T10:30:00.000Z' });
        assert.deepEqual(directCancelSteps.processing, { state: 'completed', timestamp: '2026-11-24T10:30:00.000Z' });
        assert.deepEqual(directCancelSteps.shipped, { state: 'skipped', timestamp: null });
        assert.deepEqual(directCancelSteps.in_transit, { state: 'skipped', timestamp: null });
        assert.deepEqual(directCancelSteps.delivered, { state: 'skipped', timestamp: null });

        // Normal step-by-step progression preserves original Confirmed timestamp
        const sequential = buildDeliveryTimeline(
            makeOrder({
                status: 'processing',
                created_at: '2026-11-24T10:00:00.000Z',
                status_history: [
                    { status: 'pending', created_at: '2026-11-24T10:00:00.000Z', note: null },
                    { status: 'confirmed', created_at: '2026-11-24T10:15:00.000Z', note: null },
                    { status: 'processing', created_at: '2026-11-24T10:30:00.000Z', note: null },
                ],
            })
        );
        const sequentialTimestamps = Object.fromEntries(sequential.steps.map((s) => [s.key, s.timestamp]));
        assert.equal(sequentialTimestamps.decision, '2026-11-24T10:15:00.000Z');
        assert.equal(sequentialTimestamps.processing, '2026-11-24T10:30:00.000Z');

        // Partial Return: customer did NOT receive the order and did NOT pay the return charge
        const partialReturn = buildDeliveryTimeline(
            makeOrder({
                status: 'partial_return',
                created_at: '2026-11-24T10:00:00.000Z',
                status_history: [
                    { status: 'pending', created_at: '2026-11-24T10:00:00.000Z', note: null },
                    { status: 'shipped', created_at: '2026-11-24T12:00:00.000Z', note: null },
                    { status: 'partial_return', created_at: '2026-11-25T14:00:00.000Z', note: 'Customer did not receive parcel' },
                ],
            })
        );
        const partialSteps = Object.fromEntries(partialReturn.steps.map((s) => [s.key, s.state]));
        assert.notEqual(partialSteps.delivered, 'completed');
        assert.equal(partialReturn.exceptionBanner?.tone, 'warning');
        assert.equal(partialReturn.exceptionBanner?.title, 'Partial Return — Undelivered');
        assert.equal(partialReturn.exceptionBanner?.detail, 'Customer did not receive parcel');

        // Paid Return: customer returned the order and paid the return charge
        const paidReturn = buildDeliveryTimeline(
            makeOrder({
                status: 'paid_return',
                created_at: '2026-11-24T10:00:00.000Z',
                status_history: [
                    { status: 'pending', created_at: '2026-11-24T10:00:00.000Z', note: null },
                    { status: 'shipped', created_at: '2026-11-24T12:00:00.000Z', note: null },
                    { status: 'paid_return', created_at: '2026-11-25T15:00:00.000Z', note: 'Returned with paid return fee' },
                ],
            })
        );
        const paidSteps = Object.fromEntries(paidReturn.steps.map((s) => [s.key, s.state]));
        assert.notEqual(paidSteps.delivered, 'completed');
        assert.equal(paidReturn.exceptionBanner?.tone, 'warning');
        assert.equal(paidReturn.exceptionBanner?.title, 'Paid Return — Returned');
        assert.equal(paidReturn.exceptionBanner?.detail, 'Returned with paid return fee');
    });

    it('wires backend queries, live API route, revalidate tags, /track, and OMS controls', () => {
        const queriesSrc = fs.readFileSync(path.join(process.cwd(), 'src/lib/db/queries/order.queries.ts'), 'utf8');
        const revalidateSrc = fs.readFileSync(path.join(process.cwd(), 'src/app/api/revalidate/route.ts'), 'utf8');
        const liveOrderApi = fs.readFileSync(path.join(process.cwd(), 'src/app/api/orders/[id]/route.ts'), 'utf8');
        const trackPage = fs.readFileSync(path.join(process.cwd(), 'src/app/track/page.tsx'), 'utf8');
        const omsDetailPage = fs.readFileSync(path.resolve(process.cwd(), '..', 'oms-panel/src/app/admin/orders/[id]/page.tsx'), 'utf8');
        const omsCommandCenter = fs.readFileSync(path.resolve(process.cwd(), '..', 'oms-panel/src/app/admin/orders/OrdersCommandCenterClient.tsx'), 'utf8');
        const courierWebhook = fs.readFileSync(path.resolve(process.cwd(), '..', 'oms-panel/src/app/api/webhooks/courier/[provider]/route.ts'), 'utf8');

        assert.match(queriesSrc, /courier_provider/);
        assert.match(queriesSrc, /courier_status/);
        assert.match(revalidateSrc, /orders:\s*\['\/account\/orders',\s*'\/track'\]/);
        assert.match(liveOrderApi, /getUserOrderById/);
        assert.match(liveOrderApi, /no-store/);
        assert.match(trackPage, /<DeliveryTimeline/);
        assert.match(omsDetailPage, /Delivery Lifecycle Pipeline Strip/);
        assert.match(omsDetailPage, /VALID_ORDER_TRANSITIONS/);
        assert.match(omsCommandCenter, /value="in_transit"/);
        assert.match(courierWebhook, /notifyStorefront\(\['orders'\]\)/);
    });
});
