# E‑Commerce Web Application — Master Plan

## 1. App Overview & Objectives
This project is a production‑ready, responsive MERN‑stack e‑commerce web application built as a long‑term internal business asset for a local/small business. The primary objective is to sell physical products online with strong admin control, strict data integrity, and flexible content management, while keeping operational complexity manageable for a single administrator.

Core goals:
- Enable customers to browse products freely and purchase securely after login
- Give the admin full control over products, categories, orders, payments, inventory, and homepage content
- Enforce strict business rules to prevent revenue, inventory, and data consistency issues
- Design for clarity, maintainability, and future expansion (not premature scale)

---

## 2. Target Audience
### Customers
- Local or regional customers
- Mobile‑first but desktop‑friendly users
- Expect simple navigation, clear pricing, and trust signals

### Admin
- Single business owner/operator
- Needs fast, safe, and predictable workflows
- Prefers confirmations and logs over complex permission systems

---

## 3. Core Features & Functionality

### Customer‑Facing Features
- Browse products without authentication
- User authentication (email/password + Google login)
- Saved shipping address
- Cart and checkout flow
- Order history and order tracking view
- Notifications for order lifecycle events
- Product listing pages with:
  - Grid‑based product layout
  - Search by name/SKU
  - Filters (category, price range, availability)
  - Sorting (price, newest, popularity)
- Static content pages:
  - About Us
  - Contact Us

All customer‑facing pages (Home, Product Listing, About Us, Contact Us) are driven by admin‑managed content.

### Admin Panel

#### Dashboard
- KPI cards: total orders, total revenue, active products
- Order status breakdown
- Low‑stock alerts
- System health indicators (payment gateway, order API, image upload)

#### Product Management
- Add, edit, disable products
- Mandatory SKU uniqueness (numeric SKUs must start from 1000 and increase sequentially)
- Controlled edits (prices and order relationships never altered for existing orders)
- Image validation and status control
- Bulk upload via CSV/Excel with:
  - Parse → Validate → Preview → Confirm → Commit → Log

#### Category Management
- Nested category hierarchy
- Enable/disable categories
- Reordering and parent reassignment
- Safe disabling (products preserved, URLs not instantly broken)

#### Order Management
- Strict order state machine:
  - PLACED → CONFIRMED → SHIPPED → DELIVERED
  - Optional: CANCELLED, RETURN_REQUESTED, RETURNED, FAILED
- Filterable order list
- Read‑only order pricing and customer data
- Manual tracking number entry

#### Payment Management
- COD + one online gateway (gateway‑agnostic design)
- Separate payment lifecycle from order lifecycle
- Admin‑initiated refunds only after approval
- Full payment logs and filters

#### Coupon & Discount Management
- Create, edit, enable, and disable coupons
- Coupon attributes:
  - Unique coupon code
  - Discount type (flat amount or percentage)
  - Discount value
  - Minimum order value
  - Maximum discount cap (for percentage coupons)
  - Validity period (start / end date)
  - Usage limits (global and per user)
  - Applicable categories or products (optional)
  - Status (active / inactive)

**Coupon Validation Rules (Checkout)**
- Coupon must be active and within validity period
- Coupon code must exist and not exceed usage limits
- Order value must meet minimum amount
- Coupon applicability must match cart contents
- Discount calculation is backend‑validated only

**Price Reduction Rules**
- Coupon discount is applied before tax and delivery charges (configurable)
- Discounted order value must never fall below zero
- Final payable amount is calculated and locked at order creation
- Coupon impact is stored as part of the order snapshot

❌ Admin must NOT:
- Modify coupon discount after order placement
- Manually adjust discounted order totals

#### Inventory Control
- Stock reduced at order placement
- Stock restored on cancellation or failed payment
- No stock changes during shipping

#### Content Management (CMS‑like)
- Fully dynamic homepage sections
- Admin can:
  - Add/remove sections
  - Reorder sections
  - Edit text and images
- Hero banner slider with scheduling
- Offer bars, curated product sections, trust blocks, footer management

**Additional CMS‑Controlled Pages**
- Product Listing Page
  - Control visible filters
  - Default sort order
  - Grid layout rules (columns per device)
- About Us Page
  - Rich text content
  - Images / brand story sections
- Contact Us Page
  - Contact details
  - Map/embed links
  - Support text and visibility controls

All CMS pages follow guardrails to prevent layout breakage while remaining fully admin‑editable.

#### Safety & Audit
- Confirmation dialogs for destructive actions
- Mandatory confirmation for bulk upload
- Activity logs for admin actions

---

## 4. High‑Level Technical Stack (Conceptual)

### Frontend
**Options:**
- SPA with REST APIs
- Server‑side rendering (SSR)

**Recommended:**
- SPA‑first responsive web app

**Why:**
- Simpler mental model
- Faster iteration for admin‑heavy interfaces
- Sufficient for local business scale

### Backend
**Options:**
- Monolithic API with Node.js
- Serverless Functions (Firebase Cloud Functions)

**Recommended:**
- **Hybrid Node.js + Firebase**
- Node.js server maintains custom business logic and API compatibility
- Firebase Storage for files
- Firebase Authentication for identity

**Why:**
- Allows simplified migration while keeping existing "MERN" structure logic.
- Maintains strict backend control over stock and payments.

### Database
**Recommended:**
- **Firebase Firestore**
- NoSQL document database.
- Scalable and flexible.

### Authentication
- **Firebase Auth**
- Handled via Client SDK for login.
- Verified on Server via Admin SDK.

**Recommended:**
- **Firebase Firestore** with structured collections and validation rules

**Why:**
- Naturally document‑based, ideal for products, orders, categories, and dynamic homepage sections
- Supports nested data models and flexible schemas needed for CMS‑like content
- Scales well for small to medium businesses with minimal operational overhead
- Strong security rules allow enforcement of admin vs user access and data integrity

### Storage
- **Firebase Cloud Storage** for product images, banners, and media
- Metadata (URLs, references, status) stored alongside documents in Firestore

### Payments
- Gateway‑agnostic payment abstraction
- COD treated as first‑class flow

---

## 5. Conceptual Data Model (High Level)

Core entities:
- User
- Address
- Product
- Category
- Inventory
- Order
- OrderItem (snapshot of product at purchase time)
- Payment
- Refund
- Coupon
- HomepageSection
- Page (About Us, Contact Us, Product Listing config)
- Banner
- AdminActionLog

Key principles:
- Orders store product snapshots, not live references
- Payments are linked but not merged with orders
- Content entities are independent of product logic

---

## 6. User Interface & Experience Principles
- Mobile‑first responsive layout
- Clear hierarchy and predictable navigation
- Admin UI optimized for speed and safety
- Visual distinction between destructive and safe actions
- Guardrails for dynamic content (section types, layout constraints)

---

## 7. Security Considerations
- Secure authentication with password reset
- OAuth for social login
- Backend‑verified payments only
- Webhook validation for online payments
- Admin actions logged
- No manual success marking for online payments

---

## 8. Development Phases & Milestones

### Phase 1: Foundation
- Authentication
- Product & category management
- Basic customer browsing

### Phase 2: Orders & Payments
- Cart and checkout
- Order lifecycle
- COD + online gateway
- Inventory enforcement

### Phase 3: Admin Depth
- Dashboard KPIs
- Bulk upload
- Logs and confirmations

### Phase 4: Content Management
- Dynamic homepage sections
- Banner scheduling
- UI controls and previews

### Phase 5: Polish & Hardening
- Edge cases
- Performance tuning
- UX refinements

---

## 9. Potential Challenges & Mitigations

- **Dynamic homepage breaking layouts** → Section‑type constraints
- **Inventory mismatches** → Single source of truth + strict transitions
- **Payment confusion** → Separate order/payment states
- **Admin mistakes** → Confirmations + logs

---

## 10. Future Expansion Possibilities
- Shipping provider integration
- Admin roles and permissions
- Mobile app consuming same APIs
- Advanced analytics
- Advanced promotional engines (rule‑based coupons, auto‑applied offers)
- SEO‑driven landing pages

---

**This master plan intentionally favors correctness, clarity, and controlled flexibility over rapid but fragile development.**

