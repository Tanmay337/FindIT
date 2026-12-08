# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

College and university students and campus staff who have lost or found an item on campus and need to report, verify, and recover it quickly—often on mobile between classes or at a campus desk.

## Product Purpose

FindIt is a campus lost-and-found web application that connects people who lost items with finders or campus security/offices, tracks item custody, and coordinates verified handovers. Success means a lost item is reported in seconds, matched or claimed with clear ownership verification, and handed back with minimal friction.

## Positioning

Unlike generic bulletin boards or social-media group posts, FindIt provides structured campus-specific reporting, explicit custody status (with the finder vs. turned in to campus security/office), and an end-to-end claim and handover workflow.

## Operating Context

- **Core workflows:** Landing/sign-in, Home dashboard, Browse/Search lost & found items, Report a lost or found item, Claim an item, and Handover/Custody tracking.
- **Usage environment:** Desktop and mobile browsers on campus; light and dark themes supported.
- **Deployment:** Live on Vercel (`https://find-itt.vercel.app`) backed by Vercel serverless API routes and static `index.html`, `style.css`, and `script.js`.

## Capabilities and Constraints

- **Stack:** Vanilla HTML, CSS, and JavaScript (`index.html`, `style.css`, `script.js`, `api-client.js`) with Vercel serverless functions (`api/`). No build step or frontend framework.
- **Preserved flows:** Authentication (sign in, sign up, log out), item reporting, browsing/filtering, claiming, custody/handover status, notifications, and light/dark mode toggle.
- **Existing DOM/JS contracts:** Redesigns must preserve working IDs, event bindings, and API integration.

## Brand Commitments

- **Name:** FindIt
- **Voice:** Clear, helpful, campus-appropriate, and trustworthy.

## Product Principles

1. **Speed to report and find:** Reporting or searching for an item should take minimal steps, especially on mobile.
2. **Trust through clarity:** Custody status, claim state, and handover steps must always be unambiguous.
3. **Zero-friction campus utility:** Works reliably in both light and dark mode, on any screen size, without unnecessary clutter.
