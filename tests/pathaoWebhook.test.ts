import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { normalizePathaoStatus } from '../../oms-panel/src/lib/couriers/normalizers/pathao.ts';

const ROOT = process.cwd();
const require = createRequire(import.meta.url);
const ts = require('typescript');

function loadTsModule(relPath: string): Record<string, any> {
    const absPath = path.resolve(ROOT, relPath);
    const cache: Record<string, { exports: Record<string, any> }> = {};

    function compile(file: string): Record<string, any> {
        if (cache[file]) return cache[file].exports;
        const mod = { exports: {} as Record<string, any> };
        cache[file] = mod;
        const src = fs.readFileSync(file, 'utf-8');
        const { outputText } = ts.transpileModule(src, {
            compilerOptions: {
                module: ts.ModuleKind.CommonJS,
                target: ts.ScriptTarget.ES2022,
                esModuleInterop: true,
            },
        });
        const localRequire = (specifier: string) => {
            if (specifier.startsWith('.')) {
                const candidate = path.resolve(path.dirname(file), specifier);
                const resolved = fs.existsSync(candidate) ? candidate : `${candidate}.ts`;
                return compile(resolved);
            }
            return require(specifier);
        };
        const fn = new Function('require', 'module', 'exports', outputText);
        fn(localRequire, mod, mod.exports);
        return mod.exports;
    }

    return compile(absPath);
}

const { pathaoAdapter } = loadTsModule('../oms-panel/src/lib/couriers/pathao.ts');

describe('Pathao Courier Webhook & Cron Sync', () => {
    it('normalizes Pathao Commerce/Aladdin and event-style statuses accurately', () => {
        assert.equal(normalizePathaoStatus('Delivered').suggestedOrderStatus, 'delivered');
        assert.equal(normalizePathaoStatus('order.delivered').suggestedOrderStatus, 'delivered');
        assert.equal(normalizePathaoStatus('In_Transit').suggestedOrderStatus, 'in_transit');
        assert.equal(normalizePathaoStatus('order.in-transit').suggestedOrderStatus, 'in_transit');
        assert.equal(normalizePathaoStatus('order.picked').suggestedOrderStatus, 'in_transit');
        assert.equal(normalizePathaoStatus('order.delivery-failed').suggestedOrderStatus, 'courier_hold');
        assert.equal(normalizePathaoStatus('Delivery_Failed').suggestedOrderStatus, 'courier_hold');
        assert.equal(normalizePathaoStatus('order.partial-delivery').suggestedOrderStatus, 'partial_delivered');
        assert.equal(normalizePathaoStatus('Returned').suggestedOrderStatus, 'return_received');
        assert.equal(normalizePathaoStatus('Pickup_Requested').suggestedOrderStatus, 'shipped');
    });

    it('parses both order_status payloads and event-only payloads in PathaoAdapter.parseWebhookPayload', () => {
        const standard = pathaoAdapter.parseWebhookPayload({
            consignment_id: 'PT-12345',
            merchant_order_id: 'VC-1001',
            order_status: 'Delivered',
        });
        assert.equal(standard.consignmentId, 'PT-12345');
        assert.equal(standard.orderNumber, 'VC-1001');
        assert.equal(standard.rawStatus, 'Delivered');

        const eventOnly = pathaoAdapter.parseWebhookPayload({
            consignment_id: 'PT-67890',
            merchant_order_id: 'VC-1002',
            event: 'order.delivered',
        });
        assert.equal(eventOnly.consignmentId, 'PT-67890');
        assert.equal(eventOnly.orderNumber, 'VC-1002');
        assert.equal(eventOnly.rawStatus, 'order.delivered');
    });

    it('wires Pathao webhook_integration handshake header and Vercel cron schedule', () => {
        const vercelJsonPath = path.resolve(ROOT, '..', 'oms-panel/vercel.json');
        const vercelJson = JSON.parse(fs.readFileSync(vercelJsonPath, 'utf-8')) as {
            crons?: Array<{ path: string; schedule: string }>;
        };
        assert.ok(
            Array.isArray(vercelJson.crons) &&
                vercelJson.crons.some((c) => c.path === '/api/cron/courier-sync' && Boolean(c.schedule)),
            'Expected oms-panel/vercel.json to schedule /api/cron/courier-sync'
        );

        const routePath = path.resolve(ROOT, '..', 'oms-panel/src/app/api/webhooks/courier/[provider]/route.ts');
        const routeSrc = fs.readFileSync(routePath, 'utf-8');
        assert.match(routeSrc, /webhook_integration/);
        assert.match(routeSrc, /X-Pathao-Merchant-Webhook-Integration-Secret/);
    });
});
