import { NextResponse } from 'next/server';
import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';

const isProtectedRoute = createRouteMatcher([
    '/profile(.*)',
    '/account(.*)',
    '/admin(.*)',
]);

export default clerkMiddleware(async (auth, req) => {
    const isDevPreview =
        process.env.NODE_ENV === 'development' && req.nextUrl.searchParams.get('preview') === '1';
    if (req.nextUrl.pathname === '/checkout' && !isDevPreview) {
        const { userId } = await auth();
        if (!userId) {
            const callbackPath = `${req.nextUrl.pathname}${req.nextUrl.search}`;
            const signInUrl = new URL('/auth/sign-in', req.url);
            signInUrl.searchParams.set('callbackUrl', callbackPath);
            return NextResponse.redirect(signInUrl);
        }
    }
    if (isProtectedRoute(req) && !isDevPreview) {
        await auth.protect();
    }
});

export const config = {
    matcher: [
        // Skip Next.js internals and all static files, unless found in search params
        '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
        // Always run for API routes
        '/(api|trpc)(.*)',
    ],
};
