# Label Works: Product Flow

Haalat: draft, 27 December 2026. Jin cheezon par **(naya)** likha hai wo market research se aayi hain aur abhi final nahi.

## 1. Bara flow

1. Customer signup karta hai, admin approve karta hai, OTP WhatsApp par jata hai, customer verify hota hai.
2. Customer apne integrations jorta hai: Facebook/Instagram, ad account, store, courier.
3. Marketing: posts aur ads chalte hain.
4. Order aata hai (store, manual entry ya DM se).
5. **(naya)** Fake order check: duplicate phone, pichli returns, adhoora address.
6. **(naya)** Order confirmation WhatsApp par: Confirm / Cancel.
7. Confirmed order se shipment banti hai aur rider ko milti hai.
8. Tracking: booked, picked, out for delivery, delivered ya returned.
9. **(naya)** Return (RTO) wapas receive hota hai aur stock update hota hai.
10. **(naya)** COD cash rider/courier se wasool aur match hota hai.
11. **(naya)** Har order ka asli munafa: sale − product cost − delivery − return − ad kharcha.

## 2. Modules

### Design
- Templates: airway bill, sticker, thank-you card ki listing
- Canvas: apna editor (Fabric.js). Abhi hidden hai, storage aane par on hoga (`src/config/features.ts`). Canva connect baad mein
- Service: chote online stores ke liye airway bills, stickers aur thank-you cards

### Product images aur SEO
- Images ek public GitHub repo mein upload hongi (link baad mein milega), manage Products screen se
- Har product: title, description, slug, image alt text
- Public repo mein sirf product images. Airway bill ya customer ka data kabhi nahi
- GitHub token sirf server par rahega. Images barhne par storage service par shift karne ka sochna hoga

### Marketing
- Social Posting: publish, **(naya)** scheduling aur calendar
- Meta Ads: campaigns, kharcha, results
- **(naya)** Inbox: comments aur DMs se order banana

### Customers
- Signup Requests, All Customers, Analytics
- Status: pending → approved → verified → suspended

### OMS
- Orders, Products, Shipments, Couriers, Integrations
- **(naya)** Inventory: stock, low-stock alert
- **(naya)** Confirmations: pending, confirmed, no response
- **(naya)** Returns (RTO)
- **(naya)** COD Payments: wasool, baqi, farq
- **(naya)** Rider screen (mobile): assigned parcels, status, cash, delivery proof
- Couriers adapter se jurte hain. Pehla adapter: Private Rider. Baad mein PostEx, Leopards, TCS waghera.

### Inventory aur orders ka talluq
| Order par | Stock par asar |
|---|---|
| Confirm | quantity **reserved** ho jati hai |
| Cancel | reserved wapas available |
| Shipment rider ko mili | on hand aur reserved dono kam |
| Return receive (sahi haalat) | on hand mein wapas |
| Return kharab | damaged mein, on hand mein nahi |

- Available = on hand − reserved. Available se zyada order confirm nahi hoga
- Har tabdeeli ka record (stock movement): kitni, kyun, kis ne
- Purchase entry, stock adjustment, low-stock alert, variants (size, color) aur SKU

### Operations
- Abandoned, Syncs, Settings
- **(naya)** Team aur roles: admin, staff, rider, customer
- **(naya)** WhatsApp message templates
- **(naya)** Billing: plans, limits, payments
- **(naya)** Activity log aur notifications

## 3. Tarteeb (tajweez)

| Marhala | Kaam |
|---|---|
| 1 | Roles, customer signup, approval, OTP. Har customer ka data alag |
| 2 | Products, inventory, orders (manual entry) |
| 3 | WhatsApp confirmation, Private Rider shipments, tracking |
| 4 | Returns, COD payments, munafa report |
| 5 | Social scheduling, store integration, abandoned orders |
| 6 | Meta Ads, inbox, courier adapters, billing |

Meta App Review aur business verification mein waqt lagta hai, is liye unki darkhwast marhala 1 ke saath hi shuru karein.

## 4. Faisle jo baqi hain

1. Customer kaun hai: SaaS client ya end buyer? (Ye document SaaS client maan kar likha gaya hai.)
2. Signup isi app se ya alag website se?
3. OTP manual WhatsApp se ya WhatsApp Cloud API se?
4. Store integration pehle kaunsi: Shopify, WooCommerce ya apni website?

## 5. Research ke sources

Ye zyada tar companies ke apne marketing pages hain, un ke daawe tasdeeq shuda nahi.

- https://www.orderpulse.co/home
- https://ordimetra.com/
- https://www.pakorders.online/
- https://courierifyapp.com/
- https://shipops.app/shopify-cod-app-pakistan/
- https://developers.facebook.com/docs/marketing-api/get-started/authorization

## 6. OMS ki haalat aur agli website

- Ban chuka: products, inventory, orders, private rider shipments, airway bill, COD, WooCommerce aur Shopify se import (manual "Sync now")
- Baqi: stock wapas store par bhejna, webhooks (auto sync), abandoned orders, rider ki mobile screen
- Website `../label works website` mein hai (port 3001). Content dashboard ke Website section se manage hota hai (settings, pages/blog, menus, components, FAQs, code editor); website `GET /api/store/{SITE_ID}` se sirf public data parhti hai.
- Images ke URL (GitHub repo waghera) product ke saath Firebase (Firestore) mein save hote hain

- Picklist (public link + QR), Dispatch, Load Sheets, Returns (receive good/damaged) aur COD (rider se cash, farq ke saath) ban chuke hain

- Sidebar mein nested menus: Orders (all, new, bulk), Shipments, Products (categories, brands, inventory), Returns (scan, claims, courier batches), POS, COD
