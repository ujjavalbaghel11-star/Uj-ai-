# UJ AI Creator Studio and Subscription Plan

Status: product proposal only. This document does not enable billing, trial enforcement, paid features, or public release.

## Product direction

UJ AI is planned as a personal AI ecosystem with an optional Creator Studio. The first release should prioritize a reliable core assistant before monetization or advanced media generation.

### Creator Studio (planned)

- Text-to-post and caption drafting.
- Social post and thumbnail concept generation.
- Image generation only when a compatible model/service is configured and its cost is known.
- Video creation should remain marked as planned until a real, tested generation backend is available.
- Export/download controls and clear notices about generated content.
- User approval before publishing or sharing anything externally.

## Proposed subscription tiers (not final)

| Tier | Proposed monthly price | Intended scope |
|---|---:|---|
| Personal | ₹149 | Core chat, basic voice, personal settings and limited memory |
| Pro | ₹299 | Higher usage limits and eligible Creator Studio tools |
| Premium | ₹499 | Highest planned limits and advanced tools, subject to actual infrastructure capacity |

These are draft prices for discussion, not active offers. Confirm model, hosting, payment, support, tax, and store/distribution costs before publishing final prices. Do not promise unlimited usage unless capacity and unit economics have been verified.

## Trial and billing rules

- Proposed trial: 30 days for eligible new accounts.
- Show the exact trial end date, plan price, renewal interval, and cancellation method before activation.
- Do not charge automatically without explicit, informed user consent and a compliant payment mandate.
- Send clear reminders before trial expiry and before any renewal.
- If a user does not opt into paid renewal, end paid-only access at trial expiry; do not create a debt or silently charge.
- Provide a clear cancellation path, payment history, receipts, and support contact.
- Do not store raw card details. Use a reputable payment processor and verify payment webhooks server-side.
- Keep subscription entitlements server-authoritative; never trust a client-side "paid" flag.
- Apply rate limits and fair-use quotas based on tested infrastructure cost.
- Avoid invasive device fingerprinting to prevent trial reuse. Use proportionate account verification, explain data use, and provide an appeal/support route.
- Publish privacy, refund, terms, and data-retention policies before accepting payments.

## Delivery phases

1. Finish and test the core assistant, model routing, voice, memory controls, and Android experience.
2. Build Creator Studio's text-first tools and export flow; keep unimplemented image/video capabilities visibly unavailable.
3. Measure real per-user infrastructure and model costs, then finalize pricing and quotas.
4. Add subscription backend, payment processor integration, webhook verification, receipts, cancellation, and admin support tools.
5. Test trial expiry, failed payments, refunds, cancellation, account deletion, abuse handling, and security.
6. Launch only after explicit owner approval. Production deployment and public pricing require separate approval.

## Current implementation status

This file is a planning document only. It does not mean Creator Studio, a 30-day trial, payment processing, or subscriptions have been implemented. No payment credentials or production settings should be added to source control.
