# 🚀 Teanbris Studio — #1 Ranking Action Plan
### Complete Step-by-Step SEO Deployment & Ranking Guide

---

## ⏱️ Estimated Timeline
| Phase | Time | Impact |
|-------|------|--------|
| Phase 1: Google Search Console | 15 min | 🔴 Critical |
| Phase 2: Google Analytics 4 | 10 min | 🔴 Critical |
| Phase 3: Deploy Updated Site | 10 min | 🔴 Critical |
| Phase 4: Submit for Indexing | 20 min | 🔴 Critical |
| Phase 5: Google Business Profile | 30 min | 🟡 High |
| Phase 6: Build Backlinks | Ongoing | 🟡 High |
| Phase 7: Content Strategy | Ongoing | 🟢 Growth |
| Phase 8: Monitor & Optimize | Weekly | 🟢 Growth |

---

## Phase 1: Google Search Console (GSC) Setup
**Time: 15 minutes | Impact: CRITICAL**

Google Search Console is the #1 most important tool. It tells Google your site EXISTS and controls how it appears in search.

### Step 1.1: Go to Google Search Console
1. Open: https://search.google.com/search-console
2. Sign in with your Google account (use the same account as your domain)

### Step 1.2: Add Your Property
1. Click **"Add Property"** (top-left dropdown)
2. Choose **"URL prefix"** method
3. Enter: `https://teanbrisstudio.in`
4. Click **Continue**

### Step 1.3: Verify Ownership
You already have the verification file! (`googlea7b0a652115ca939.html`)

1. Select **"HTML file"** verification method
2. Google will check: `https://teanbrisstudio.in/googlea7b0a652115ca939.html`
3. Make sure your site is deployed first (see Phase 3)
4. Click **"Verify"**
5. ✅ You should see "Ownership verified"

> **Alternative method:** If HTML file doesn't work, use "HTML tag" method — add the meta tag to your `<head>` section. Google gives you the exact tag.

### Step 1.4: Submit Your Sitemap
1. In GSC, go to **"Sitemaps"** (left sidebar)
2. Enter: `sitemap.xml`
3. Click **"Submit"**
4. Wait for status to show **"Success"**
5. ✅ Google now knows about ALL your pages

### Step 1.5: Check URL Inspection
1. Go to **"URL Inspection"** (left sidebar)
2. Enter your homepage URL: `https://teanbrisstudio.in/`
3. Click **"Request Indexing"** if it says "URL is not on Google"
4. Repeat for these URLs:
   - `https://teanbrisstudio.in/ai-data-services.html`
   - `https://teanbrisstudio.in/services.html`
   - `https://teanbrisstudio.in/about.html`
   - `https://teanbrisstudio.in/contact.html`
   - `https://teanbrisstudio.in/process.html`
   - `https://teanbrisstudio.in/portfolio.html`
   - `https://teanbrisstudio.in/philosophy.html`

> ⚠️ **Note:** Google allows ~10-15 indexing requests per day. Do the most important pages first.

---

## Phase 2: Google Analytics 4 (GA4) Setup
**Time: 10 minutes | Impact: CRITICAL**

GA4 tracks visitors AND sends ranking signals to Google.

### Step 2.1: Create GA4 Property
1. Go to: https://analytics.google.com
2. Sign in with your Google account
3. Click **"Admin"** (gear icon, bottom left)
4. Click **"+ Create Property"**
5. Fill in:
   - **Property name:** `Teanbris Studio`
   - **Reporting time zone:** `India (GMT+5:30)`
   - **Currency:** `Indian Rupee (₹)`
6. Click **Next**
7. Select **Business Industry:** `Technology`
8. Select **Business Size:** `Small`
9. Click **Create**

### Step 2.2: Set Up Web Data Stream
1. Choose **"Web"** platform
2. Enter:
   - **Website URL:** `https://teanbrisstudio.in`
   - **Stream name:** `Teanbris Studio Website`
3. Click **"Create stream"**
4. 🔑 **Copy your Measurement ID** — it looks like: `G-XXXXXXXXXX`

### Step 2.3: Add Measurement ID to Your Site
1. Open `public/site-config.js`
2. Find the line: `gaId: '',`
3. Replace with your actual ID, example: `gaId: 'G-XXXXXXXXXX',`
4. Save the file
5. Deploy the update (Phase 3)

### Step 2.4: Verify It Works
1. Go to GA4 → **"Reports"** → **"Realtime"**
2. Open your website in another tab
3. You should see yourself appear as an active user
4. ✅ Analytics is live!

---

## Phase 3: Deploy Updated Site
**Time: 10 minutes | Impact: CRITICAL**

All the SEO changes we made need to go LIVE.

### Option A: Deploy to Netlify (If using Netlify)
1. If using Git:
   ```
   git add .
   git commit -m "SEO optimization: structured data, keyword targeting, FAQ schema"
   git push
   ```
   Netlify auto-deploys on push.

2. If manual:
   - Go to https://app.netlify.com
   - Open your site
   - Go to **"Deploys"** tab
   - Drag and drop the `public` folder

### Option B: Deploy to Firebase Hosting
1. Make sure Firebase CLI is installed and logged in
2. Run:
   ```
   firebase deploy --only hosting
   ```

### Post-Deploy Verification Checklist
After deploying, verify these URLs are accessible:
- [ ] `https://teanbrisstudio.in/` → Homepage loads
- [ ] `https://teanbrisstudio.in/sitemap.xml` → Sitemap shows
- [ ] `https://teanbrisstudio.in/robots.txt` → Robots file shows
- [ ] `https://teanbrisstudio.in/manifest.json` → Manifest loads
- [ ] `https://teanbrisstudio.in/googlea7b0a652115ca939.html` → Verification file accessible
- [ ] `https://teanbrisstudio.in/logo.png` → Logo loads

---

## Phase 4: Submit for Indexing
**Time: 20 minutes | Impact: CRITICAL**

### Step 4.1: Ping Google About Your Sitemap
Open these URLs in your browser (just visit them):
```
https://www.google.com/ping?sitemap=https://teanbrisstudio.in/sitemap.xml
```

### Step 4.2: Request Indexing in GSC
Go to Google Search Console → URL Inspection:
1. Enter each URL one by one
2. Click **"Request Indexing"** for each
3. Priority order:
   1. `https://teanbrisstudio.in/` (homepage — most important)
   2. `https://teanbrisstudio.in/ai-data-services.html`
   3. `https://teanbrisstudio.in/services.html`
   4. `https://teanbrisstudio.in/about.html`
   5. `https://teanbrisstudio.in/contact.html`
   6. `https://teanbrisstudio.in/process.html`
   7. `https://teanbrisstudio.in/portfolio.html`
   8. `https://teanbrisstudio.in/philosophy.html`

### Step 4.3: Test Rich Results
1. Go to: https://search.google.com/test/rich-results
2. Enter: `https://teanbrisstudio.in/`
3. Click **"Test URL"**
4. You should see these detected:
   - ✅ FAQ (from our FAQ schema)
   - ✅ Local Business
   - ✅ Organization
   - ✅ Breadcrumbs
   - ✅ Website / SearchAction
5. Test `ai-data-services.html` and `services.html` too

### Step 4.4: Validate Structured Data
1. Go to: https://validator.schema.org
2. Enter your homepage URL
3. Check for any errors in the structured data
4. Fix any issues if found

### Step 4.5: Submit to Bing Too
1. Go to: https://www.bing.com/webmasters
2. Sign in with Microsoft account
3. Add site: `https://teanbrisstudio.in`
4. Submit sitemap: `https://teanbrisstudio.in/sitemap.xml`
5. Bing = 10-15% of all search traffic, don't ignore it!

---

## Phase 5: Google Business Profile (GBP)
**Time: 30 minutes | Impact: HIGH — Critical for Local SEO**

This makes you appear in Google Maps and the local business panel.

### Step 5.1: Create Profile
1. Go to: https://business.google.com
2. Sign in with your Google account
3. Click **"Manage now"** or **"Add your business"**

### Step 5.2: Fill Business Details
```
Business Name:      Teanbris Studio
Category:           IT Services and IT Consulting (primary)
                    Artificial Intelligence Consultant (secondary)
                    Data Processing Service (secondary)
Description:        Teanbris Studio is an enterprise AI data operations 
                    company providing professional data annotation, 
                    AI training data preparation, SOP-driven execution, 
                    and production-ready AI data delivery services.
Website:            https://teanbrisstudio.in
Phone:              +91-8882396834
Email:              official@teanbrisstudio.inAddress:            Delhi, India (your actual address)
Service Area:       Worldwide
Operating Hours:    Monday-Friday, 9:00 AM - 6:00 PM IST
Founded Year:       2025
```

### Step 5.3: Verify Your Business
Google will verify through one of these methods:
- **Postcard** — Google mails a postcard with a code (takes 1-2 weeks)
- **Phone** — Instant verification via phone call
- **Email** — Verification via email
- **Video** — Record a video showing your business

### Step 5.4: Optimize Your Profile
After verification:
1. **Add Photos** — Upload your logo, team photos, office/workspace photos
2. **Add Services** — List all your AI services individually
3. **Write Posts** — Share updates about your AI data operations
4. **Get Reviews** — Ask satisfied clients to leave Google reviews (HUGE ranking factor)

---

## Phase 6: Build Backlinks
**Time: Ongoing | Impact: HIGH**

Backlinks (other sites linking to you) are the single biggest ranking factor after content.

### Step 6.1: Immediate Backlinks (Day 1)

**LinkedIn (Most Important for B2B):**
1. Go to your LinkedIn profile: https://www.linkedin.com/in/arfat-ansari-1536753a4/
2. Edit **"Contact info"** → Add `https://teanbrisstudio.in`
3. Edit **"About"** section → Mention Teanbris Studio with the link
4. Create a **Company Page** for Teanbris Studio on LinkedIn
5. Post about your AI services with the link

**Social Profiles:**
- Twitter/X → Create profile, add website link
- GitHub → If you have repos, add website URL
- Facebook → Create business page, add website

### Step 6.2: Business Directories (Week 1)
Submit to these free directories:
1. **Crunchbase** — https://www.crunchbase.com → Add Teanbris Studio
2. **AngelList** — https://angel.co → Add startup profile
3. **Clutch.co** — https://clutch.co → List as AI/data services company
4. **GoodFirms** — https://www.goodfirms.co → List AI services
5. **G2** — https://www.g2.com → List your services
6. **IndiaMART** — https://www.indiamart.com → Indian business directory
7. **JustDial** — https://www.justdial.com → Indian local directory
8. **Sulekha** — https://www.sulekha.com → Indian services directory

### Step 6.3: Industry & AI Directories (Week 2)
1. **Product Hunt** — Launch Teanbris Studio as a product
2. **AI directories:**
   - https://www.aitools.fyi
   - https://theresanaiforthat.com
   - https://www.futurepedia.io
3. **Freelance/Agency directories:**
   - https://www.sortlist.com
   - https://www.designrush.com

### Step 6.4: Content-Based Backlinks (Month 1+)
1. **Guest Posts** — Write articles about AI data operations on:
   - Medium.com (free)
   - Dev.to (free, tech-focused)
   - LinkedIn Articles (free, professional)
   - Towards Data Science (apply to contribute)
2. **Quora/Reddit** — Answer questions about AI data annotation, link to your site
3. **YouTube** — Create a channel explaining AI data operations (link in description)

---

## Phase 7: Content Strategy (Ongoing Growth)
**Impact: Long-term ranking dominance**

### Step 7.1: Blog Section (Recommended)
Consider adding a blog to your site. Blog posts help you:
- Rank for long-tail keywords
- Establish topical authority
- Generate organic backlinks

**Blog Post Ideas:**
1. "What is AI Data Annotation? A Complete Guide"
2. "How SOP-Driven Workflows Improve AI Data Quality"
3. "Top 10 Challenges in AI Training Data Preparation"
4. "Why Enterprise AI Projects Need Multi-Layer Validation"
5. "Computer Vision vs NLP: Data Annotation Differences"
6. "How Teanbris Studio Delivers Production-Ready AI Data"
7. "The Future of AI Data Operations in 2026"
8. "Data Labeling Best Practices for Machine Learning"
9. "How to Choose an AI Data Annotation Company"
10. "Quality Assurance in AI: Defect-Rate Monitoring Explained"

### Step 7.2: Use Keywords Strategically
Every blog post should target ONE primary keyword: 
- Use it in the title, URL, first paragraph, H2s
- Include 2-3 related secondary keywords naturally
- Write 1500+ words (longer content ranks better)

---

## Phase 8: Monitor & Optimize (Weekly)
**Time: 30 min/week | Impact: Continuous improvement**

### Step 8.1: Weekly GSC Check
1. Go to Google Search Console
2. Check **"Performance"** tab:
   - **Impressions** — How many times you appeared in search
   - **Clicks** — How many clicked through
   - **CTR** — Click-through rate (aim for 3%+)
   - **Position** — Average ranking position
3. Check **"Queries"** tab — see what people search to find you
4. Check **"Pages"** tab — see which pages get most traffic

### Step 8.2: Monthly Actions
- Check for crawl errors in GSC → Coverage report
- Update sitemap `lastmod` dates when you change pages
- Add new content or update existing content
- Check Google Business Profile for new reviews
- Post on LinkedIn at least 2x/month with website links

### Step 8.3: Key Metrics to Track
| Metric | Target (3 months) | Target (6 months) |
|--------|-------------------|-------------------|
| "Teanbris Studio" → Position | Top 3 | #1 |
| "Teanbris Studio AI" → Position | Top 5 | #1 |
| "AI data services" → Position | Top 20 | Top 10 |
| Monthly Impressions | 500+ | 2000+ |
| Monthly Clicks | 50+ | 300+ |
| Backlinks | 20+ | 50+ |

---

## 🏆 Priority Order — What to Do RIGHT NOW

### Today (30 minutes):
1. ✅ Deploy updated site with all SEO changes
2. ✅ Set up Google Search Console & verify
3. ✅ Submit sitemap in GSC
4. ✅ Request indexing for homepage + top 3 pages

### This Week:
5. Set up GA4 and add Measurement ID
6. Request indexing for remaining pages
7. Create LinkedIn Company Page
8. Submit to Bing Webmasters
9. Test rich results at https://search.google.com/test/rich-results

### This Month:
10. Google Business Profile setup + verification
11. Submit to 5+ business directories
12. Write and post 2 LinkedIn articles
13. Answer 5 AI data questions on Quora

### Ongoing:
14. Check GSC weekly
15. Post content regularly
16. Build backlinks
17. Get client reviews on Google

---

## 📱 Quick Links Reference
| Tool | URL |
|------|-----|
| Google Search Console | https://search.google.com/search-console |
| Google Analytics | https://analytics.google.com |
| Rich Results Test | https://search.google.com/test/rich-results |
| Schema Validator | https://validator.schema.org |
| PageSpeed Insights | https://pagespeed.web.dev |
| Google Business Profile | https://business.google.com |
| Bing Webmasters | https://www.bing.com/webmasters |
| Sitemap Ping | https://www.google.com/ping?sitemap=https://teanbrisstudio.in/sitemap.xml |

---

*Last Updated: February 22, 2026*
*Domain: teanbrisstudio.in*
