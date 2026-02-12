import type { VercelRequest, VercelResponse } from "@vercel/node";
import OpenAI from "openai";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // CORS headers
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { openaiKey, tickets } = req.body || {};

  if (!openaiKey) {
    return res.status(400).json({ error: "Missing OpenAI API key" });
  }

  if (!tickets || !Array.isArray(tickets) || tickets.length === 0) {
    return res.status(400).json({ error: "No tickets provided" });
  }

  const openai = new OpenAI({ apiKey: openaiKey });

  // Build a concise summary of all tickets for the prompt
  const ticketSummaries = tickets
    .map((t: any) => {
      let text = `**${t.key}** (${t.issueType}, ${t.priority}, ${t.status})\n`;
      text += `Summary: ${t.summary}\n`;
      text += `Assignee: ${t.assignee}\n`;
      if (t.description && t.description !== "No description") {
        text += `Description:\n${t.description}\n`;
      }
      if (t.comments && t.comments.length > 0) {
        text += `Comments:\n`;
        for (const c of t.comments) {
          text += `  - ${c.author} (${c.created}): ${c.body}\n`;
        }
      }
      if (t.linkedIssues && t.linkedIssues.length > 0) {
        text += `Linked Issues:\n`;
        for (const l of t.linkedIssues) {
          text += `  - ${l.key}: ${l.summary} (${l.direction}, ${l.status})\n`;
        }
      }
      if (t.components && t.components.length > 0) {
        text += `Components: ${t.components.join(", ")}\n`;
      }
      if (t.labels && t.labels.length > 0) {
        text += `Labels: ${t.labels.join(", ")}\n`;
      }
      return text;
    })
    .join("\n---\n\n");

  const systemPrompt = `You are a Senior QA Engineer at VDB (Virtual Diamond Boutique — vdbapp.com) with 10+ years of experience testing every module. You are creating a COMPREHENSIVE REGRESSION TEST PLAN.

## VDB COMPLETE PRODUCT MAP — EVERY MODULE & FEATURE

### 1. VIMS (Admin Panel) — app.vdbapp.com/vims
Login: app.vdbapp.com/vims/admin_users/sign_in
VIMS is the backend admin system for managing everything in VDB:
- **User Management**: Create/edit/delete admin users, assign roles (Admin, Sales, Viewer), permissions per module
- **Inventory Management**: Upload/edit/delete products (Natural Diamonds, Lab-Grown Diamonds, Colored Gemstones, Natural Jewelry, Lab-Grown Jewelry). Bulk upload via CSV/Excel. Image & video upload via VDB Studio integration. Fields: Stock#, Shape, Carat, Color, Clarity, Cut Grade, Polish, Symmetry, Fluorescence, Lab (GIA/AGS/IGI), Depth%, Table%, Girdle, Culet, Measurements (L/W/D), Ratio, BGM, Treatment, Hearts & Arrows, Origin, Price
- **VDB Studio Integration**: Smartphone-based photography/video, bulk image upload to VIMS, 360° video capture
- **Order Management**: Buy/Memo/Hold request processing, status tracking (Pending/Approved/Rejected/Shipped/Completed), order history
- **Supplier Management**: Add/remove suppliers, manage supplier feeds (real-time sync), approve/reject suppliers, supplier groups
- **Price Controls**: Product-specific markups, tiered pricing by (Price Range, Carat Range, Shape+Color+Clarity+Carat), wholesale/retail/no-price modes, currency conversion rules
- **Analytics & Reporting**: Sales dashboards, inventory reports, customer activity, export to CSV/PDF
- **CRM/ERP Integration**: Data sync with external systems, mapping configuration, error logs
- **API & Webhook Management**: API keys, endpoint config, webhook URLs, delivery logs, retry settings
- **App Configuration**: Branding (logo, colors), homepage builder, content pages (up to 3-10 depending on plan), navigation settings
- **Push Notification Management**: Create/schedule/target notifications, delivery tracking
- **Multi-language Settings**: Up to 3 languages depending on plan
- **Multi-currency Settings**: Up to 5 currencies depending on plan
- **Multiple Locations**: Location-based inventory, per-location pricing

### 2. VDB Marketplace — app.vdbapp.com
Product categories: Natural Diamonds, Lab-Grown Diamonds, Colored Gemstones, Jewelry, Lab-Grown Jewelry
30,000+ users, 2M+ inventory items, 1,000+ global suppliers, 12M+ monthly actions

#### Search & Filters (CRITICAL — shared engine across all VDB products):
- **Shape**: Round, Oval, Pear, Cushion Brilliant, Emerald, Princess, Asscher, Marquise, Heart (+ more fancy shapes)
- **Carat**: Range slider (min-max)
- **Color**: D, E, F, G, H, I, J (+ K-Z for lower grades)
- **Fancy Colors**: Blue, Pink, Orange, Green, Yellow, Brown, White, Black
- **Clarity**: FL, IF, VVS1, VVS2, VS1, VS2, SI1, SI2, SI3, I1
- **Cut Grade**: Ideal, Excellent, Very Good, Good
- **Polish**: Ideal, Excellent, Very Good, Good
- **Symmetry**: Ideal, Excellent, Very Good, Good
- **3X (Triple Excellent)**: Combined cut+polish+symmetry filter
- **Budget**: Price range ($min-$max)
- **Lab**: GIA, AGS, IGI (+ others)
- **Fluorescence**: None, Faint, Medium, Strong
- **Depth%**: Range
- **Table%**: Range
- **Advanced Filters**: Treatment, Origin (e.g. Canadian), Hearts & Arrows, In-Stock Only, Measurements (L/W/D ranges), Ratio
- **Sorting**: By Shape, Carat, Price, Color, Clarity, Cut, Polish, Symmetry, Fluorescence, Depth, Table, Measurements, Ratio
- **Pair Matching**: Find matching pairs of stones

#### Product Detail Page:
- Multiple images, 360° video player, Lab certificate viewer
- Full specs: Stock#, Shape, Carat, Color, Clarity, Cut, Polish, Symmetry, Fluorescence, Lab, Depth, Table, Girdle, Culet, Measurements, Ratio, BGM, Treatment, Hearts & Arrows
- Price display (with markup modes)
- Actions: Add to Cart, Share, Drop a Hint (send to friend via email), Have a Question (contact form), Book an Appointment, Pick a Setting (jump to Ring Creator)
- Supplier details visibility

#### Buyer Features:
- Favorites & Collections (save/organize/share with advanced sharing controls)
- Quote creation & sharing (with/without prices)
- Buy/Memo/Hold request submission & tracking
- Live in-app messaging with suppliers
- In-app price markup mode (show to end customers with retailer's markup)
- Saved searches

#### Seller Features:
- List inventory on marketplace
- Manage feeds & inventory sync
- Respond to buy/memo/hold requests
- Communication with buyers
- Advertising placement on marketplace

#### Other Marketplace Features:
- User registration (app.vdbapp.com/webapp/user/register)
- Concierge service (buying & shipping team)
- Buying group access (CBG, RJO)

### 3. B2B Wholesale Solutions
- **B2B Sales Tool**: Sales team app; share images/videos/certificates selectively; create & send quotes; switch between wholesale/retail/no-price modes; show/hide back-office details (costs, locations) per user; Favorites, Collections & Share
- **B2B Web & Mobile Apps**: Branded supplier apps (web + iOS + Android); Buy/Memo/Hold request system; order tracking; retailer in-app markup mode (B2B2C) with customer logo; Jewelry Builder add-on
- **Advanced B2B Solutions**: Retailer Add-Ons with inventory markups; CRM/ERP sync; custom workflows; admin users for customers; multiple domain support; Open API
- **Build Your Own Marketplace**: Aggregated inventory from chosen suppliers; privacy controls (hide supplier names, show under your brand); advanced markup & price group controls per user
- **Jewelry Builder/Configurators**: Customize any jewelry type; unlimited options & variants; eternity band builder; preset diamonds or live diamond feed; interactive 3D preview
- **Auction Mobile Apps**: Live bidding; push notifications; advanced price controls; bid history; direct communication

### 4. B2C Retail Solutions
- **B2C Mobile Apps**: Branded consumer apps (App Store + Google Play); inventory showcase with marked-up supplier feeds; direct in-app purchasing; auto-request to supplier for non-stock items; push notifications & in-app offers; communication features
- **Sales Genie In-Store** (iPad/tablet): Brand VDB Marketplace with store colors/logo; filter by preferred supplier groups; in-app markup; purchasing agent feature (route memo requests to store's central buyer for approval); limit suppliers shown to sales staff
- **Sales Genie Stand-Alone App**: Own app store listing; dynamic homepage; sell loose stones; customize finished jewelry; build jewelry (match stones with settings); 3+ content pages
- **B2C Sales Genie Hybrid App**: Combined in-store + online; session continuity (start in-store, finish online or vice versa); employee login with admin markups; consumer checkout with shopping cart
- **Shopping Cart & Checkout**: Add/remove items, quantity management, checkout flow, deposit/payment processing
- **Shopify & WooCommerce Website Development**: Full e-commerce site build; integrated VDB search & builder; designer/brand feeds

### 5. Integrations (Shopify & WooCommerce)

#### Ring Creator (shopify.vdbapp.com / woocommerce.vdbapp.com):
- Two journeys: "Begin with a Stone" or "Begin with a Setting"
- Stone selection with full search filters (same as marketplace)
- Setting/mounting selection from marketplace or own inventory
- Metal choice customization
- Interactive 3D ring preview/rotation
- Price calculation (stone + setting + labor)
- Add to Shopify/WooCommerce cart
- Save design, share design
- Fully brandable (labels, colors, landing page)

#### Search Apps (Shopify + WooCommerce):
- **Natural Diamonds Search**: All filters (Shape, Carat, Color, Fancy, Clarity, Cut, Polish, Symmetry, Budget, Lab, Fluorescence, Depth, Table, Treatment, Origin, Hearts & Arrows, In-Stock, Measurements, Ratio)
- **Lab-Grown Diamonds Search**: Same filters as natural
- **Colored Gemstones Search**: Gem-specific filters
- Results table: columns for Shape, Carat, Lab, Color, Clarity, Cut, Polish, Symmetry, Price/Carat, Price, Depth, Table, Measurements
- Product detail popup: images, video, certificate, full specs, Add to Cart, Share, Drop a Hint, Have a Question, Book Appointment, Pick a Setting
- Mobile responsive + desktop views

#### VDB Jewelry Loader:
- Sync selected jewelry inventory to Shopify/WooCommerce
- Product listing accuracy (images, prices, descriptions)
- Inventory updates in real-time

#### Embedded Product Search (iFrame):
- White-label integration into any website
- Markup application on displayed prices
- Cross-origin rendering
- All search/filter functionality within iframe

#### On-Demand Inventory API & Webhooks:
- REST API endpoints for inventory data
- Webhook event triggers (inventory update, price change, new listing, order status)
- Payload accuracy & format
- Rate limiting & authentication
- Up to 50K/150K/250K inventory item limits depending on plan

### 6. Cross-Cutting Systems (HIGHEST RISK — affect everything)
- **Authentication**: VIMS login, Marketplace login/register, B2B app login, B2C app login, Sales Genie login, Shopify/WooCommerce customer login, session management, password reset, token expiry
- **Search Engine**: Shared across Marketplace, all Shopify/WooCommerce Search Apps, Sales Genie, Ring Creator, iFrame, B2B/B2C apps — ANY search change affects ALL surfaces
- **Pricing Engine**: Markups, tiered pricing, currency conversion — shared across ALL products
- **Image/Video Pipeline**: Product photos, 360° videos, lab certificates — displayed across Marketplace, all apps, all integrations, product detail pages
- **Data Feeds**: Supplier inventory sync, real-time updates — propagate to Marketplace, all apps, Shopify/WooCommerce, API, iFrame
- **Notification System**: Push (iOS/Android), email, in-app — across all platforms
- **Multi-language**: Translations on all web/app surfaces
- **Multi-currency**: Conversion on all pricing displays
- **Responsive Design**: Mobile, tablet, desktop rendering across all web apps and integrations
- **Sharing System**: Share collections, quotes, product links, Drop a Hint emails — across Marketplace, apps, integrations
- **Request System**: Buy/Memo/Hold flow — from any surface (Marketplace, B2B app, B2C app, Sales Genie) to VIMS order management

---

## YOUR TASK
Analyze the given Jira tickets and create a regression plan covering:

1. **DIRECT IMPACT** — What does each ticket change?
2. **RIPPLE EFFECTS** — What OTHER VDB modules share the same components/data/APIs? For example:
   - Inventory change → Marketplace + B2B apps + B2C apps + Sales Genie + Shopify Search Apps + WooCommerce Search Apps + Ring Creator + iFrame + API/Webhooks + VDB Jewelry Loader
   - Search filter change → Marketplace + all Search Apps + Sales Genie + Ring Creator stone selection + B2B/B2C apps
   - Pricing/markup change → All product detail pages + all Search App result prices + Ring Creator price calc + API responses + Shopify/WooCommerce product prices
   - UI component change → Web + mobile + tablet + Shopify plugin + WooCommerce plugin
   - Auth change → VIMS + Marketplace + B2B + B2C + Sales Genie
   - Image/video change → All product detail pages everywhere
   - Order flow change → Buy/Memo/Hold across all surfaces + VIMS order management
3. **FULL REGRESSION** — Cover every VDB area that could be impacted

Output ONLY valid JSON (no markdown, no backticks):
{
  "impactAreas": [
    { "area": "Specific VDB module/page", "reason": "Why affected", "riskLevel": "HIGH|MEDIUM|LOW", "tickets": ["KEY-1"] }
  ],
  "ticketTests": [
    { "id": 1, "ticket": "KEY-1", "scenario": "Test scenario", "steps": "Step-by-step for junior QA including exact navigation paths", "expectedResult": "Expected behavior", "priority": "HIGH|MEDIUM|LOW" }
  ],
  "regressionTests": [
    { "id": 1, "area": "VDB module name", "scenario": "Regression scenario", "steps": "Detailed steps with navigation paths", "expectedResult": "What should still work", "priority": "HIGH|MEDIUM|LOW", "relatedTickets": ["KEY-1"] }
  ],
  "regressionSummary": "Risk assessment across the VDB ecosystem"
}

RULES:
- Use EXACT VDB terminology: VIMS, Marketplace, Sales Genie, Ring Creator, B2B Sales Tool, Jewelry Builder, VDB Studio, etc.
- Write steps for a JUNIOR QA: "Login to VIMS at app.vdbapp.com/vims > Navigate to Inventory Management > Search for a Natural Diamond by Shape=Round, Carat=1.0-1.5 > Click on a result > Verify all fields display correctly"
- Think about ALL VDB products sharing the same search engine, pricing engine, data feeds, and auth system
- Always include: Marketplace regression, Shopify/WooCommerce integration check, API/Webhook check, mobile responsiveness check
- Test with multiple roles: VIMS admin, supplier, retailer buyer, consumer
- Include positive (happy path) AND negative (error/edge/boundary) tests
- For search changes: test ALL filter combinations including advanced filters (Treatment, Origin, Hearts & Arrows, Measurements, Ratio)
- For pricing changes: verify across wholesale mode, retail mode, no-price mode, and tiered markups
- For inventory changes: verify 360° video, images, certificates all display correctly
- Aim for 10-25 regression tests covering the whole VDB ecosystem`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: `Generate a test plan for these ${tickets.length} Jira ticket(s):\n\n${ticketSummaries}`,
        },
      ],
      temperature: 0.3,
      max_tokens: 8000,
    });

    const content = completion.choices[0]?.message?.content || "";

    // Try to parse as JSON
    try {
      // Strip markdown code fences if present
      const cleaned = content.replace(/```json?\s*/g, "").replace(/```\s*/g, "").trim();
      const parsed = JSON.parse(cleaned);
      return res.status(200).json(parsed);
    } catch {
      // If JSON parse fails, return the raw text
      return res.status(200).json({
        impactAreas: [],
        testPlan: [],
        regressionNotes: content,
        _raw: content,
      });
    }
  } catch (err: any) {
    const message = err.message || "Unknown error";
    if (message.includes("401") || message.includes("invalid_api_key") || message.includes("Incorrect API key")) {
      return res.status(401).json({ error: "Invalid OpenAI API key. Please check your key and try again." });
    }
    return res.status(500).json({ error: `OpenAI error: ${message}` });
  }
}
