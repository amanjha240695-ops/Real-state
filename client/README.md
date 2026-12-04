TRUST-FIRST REAL ESTATE & ESCROW PLATFORM

Overview
A full-stack, multi-role Real Estate Marketplace built with React, Node.js, Express, and MongoDB. It eliminates off-platform fraud, fake listings, and deal dropouts using dual-sided 5% Razorpay escrow locks, mandatory KYC verification, privacy-monitored in-app chat, and automated 48-hour SLA refunds.


Core Problem & Solution

1. KYC-Gated Participation: Both Buyers and Hosts must complete identity verification before booking site visits or publishing listings.
2. Dual 5% Escrow Protection: Buyers lock a refundable 5% commitment fee (split into Rs. 50,000 gateway tranches for high-value properties) to request a visit, and Hosts must match the deposit within 48 hours to confirm.
3. 48-Hour Automated SLA Refund Engine: A background scheduler automatically cancels unapproved requests after 48 hours and triggers a 100% refund to the Buyer.
4. Anti-Bypass Privacy Chat: Direct phone numbers and emails remain masked until a site visit is mutually confirmed. In-app chat actively flags and masks unauthorized contact sharing while preserving original audit logs for Admins.
5. Two-Phase Deal Lock & Digital Vault: Once a visit succeeds, the Host initiates a Deal Lock and the Buyer completes final closure (with optional legal paperwork assistance). The property automatically transitions to SOLD, competing requests are refunded, and a Deal Record Certificate & Legal Deed Vault is generated.


Role-Based Architecture

Public / Guest:
Browse active properties with debounced search, filters, and masked host contact details.

Buyer (/buyer/*):
Complete KYC, book escrow-backed site visits, track visit passes, chat securely, close deals, and download legal deed certificates.

Host (/host/*):
Manage up to 8 active listings (standardized in Sq. Ft.), approve visits within the 48h SLA, initiate deal locks, onboard up to 5 Field Agents via single-use invite links, and record commission payouts.

Field Agent (/agent/*):
Join via time-bound single-use Host or Admin invite tokens, view assigned properties and leads, track commission slabs, and raise payout or exit tickets.

Admin (/admin/*):
Monitor platform escrow revenue, audit flagged chat messages, upload final sale deeds and courier tracking, and oversee all users and listings.


End-to-End Platform Workflow

Step 1: Onboarding & KYC
- Buyer / Host registers and completes KYC verification to unlock booking and listing access.
- Host / Admin generates a single-use invite link; Field Agent registers and auto-links to the hiring Host.

Step 2: Listing Management
- Verified Host creates property listings (area standardized in Sq. Ft., images uploaded to Cloudinary) with an active slot cap of 8 properties.

Step 3: Escrow-Backed Site Visit
- Buyer requests a visit and pays Stage-1 5% escrow via Razorpay.
- If Host approves and matches Stage-1 escrow within 48 hours, status becomes CONFIRMED and contact details unlock.
- If Host misses the 48h SLA, the background job auto-cancels the request and refunds 100% to the Buyer.

Step 4: Two-Phase Deal Lock & Vault
- Host initiates Deal Lock and settles remaining Host escrow (Status: DEAL_LOCK_PENDING_BUYER).
- Buyer completes Deal Closure along with optional legal paperwork assistance.
- Property is marked SOLD (freeing a listing slot for the Host), competing visit requests are auto-refunded, a Digital Deal Certificate is issued, and Admin uploads the final Legal Deed PDF.


Tech Stack

Frontend (client/):
- React 18 + Vite
- React Router v6 (ProtectedRoute with role guards & global AppErrorBoundary)
- AuthContext & ThemeContext (Light & Dark Mode)
- Axios interceptors, custom useDebounce hook, Lucide icons, and custom Building2 SVG/CSS brand loader

Backend (server/):
- Node.js + Express.js (Modular MVC-Service Architecture)
- MongoDB + Mongoose (Atomic findOneAndUpdate concurrency locks & compare-and-swap payment tranches)
- Razorpay Orders, HMAC + Live payment fetch verification, Automated Refunds
- Multer + Cloudinary (with automatic temporary file cleanup)
- Automated 48-hour Host SLA expiry and refund scheduler (slaRefund.job.js)


Project Directory Structure

realstate/
  client/                                 (React + Vite Frontend)
    src/
      components/
        common/                           (Loader, ProtectedRoute, AppErrorBoundary)
        layout/                           (Navbar, Footer, Role Sidebars)
        appointments/                     (In-app privacy-monitored Chat Modal)
      context/                            (AuthContext & ThemeContext)
      features/                           (Domain API service wrappers)
      hooks/                              (useAuth, useDebounce)
      pages/
        public/                           (Home, Properties, Property Details, Login, Register)
        buyer/                            (Buyer Dashboard, Visits, Deals, Agreements, Saved, Profile)
        host/                             (Host Dashboard, My Properties, Add Property, Appointments, Earnings)
        agent/                            (Agent Portal, Leads, Payout Ledger, Tickets)
        admin/                            (Admin Console, Revenue Stats, Legal Vault, Chat Audit)
      routes/                             (AppRoutes.jsx)
      services/                           (Axios API client configuration)

  server/                                 (Node.js + Express Backend)
    jobs/
      slaRefund.job.js                    (48-hour Host SLA auto-refund cron worker)
    src/
      config/                             (Database, Razorpay & Cloudinary configs)
      middleware/                         (JWT auth, RBAC guards, Multer upload, Error handler)
      models/                             (User, Property, Appointment, Transaction, RoleInvite, Message, Notification)
      modules/
        auth/                             (Registration, Login, JWT profile)
        kyc/                              (Identity verification flow)
        properties/                       (CRUD, 8-slot active cap, public contact masking)
        appointments/                     (Dual escrow, Razorpay verification, Deal Lock, Vault)
        invites/                          (Single-use invite tokens, Agent sync, atomic payouts)
        messages/                         (Anti-bypass contact masking & Admin monitoring)
        notifications/                    (Real-time status alerts)
      routes/                             (Centralized RBAC & role-scoped endpoints)
      utils/                              (ApiError, ApiResponse, asyncHandler, constants)

