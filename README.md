# rps-portfolio

Interactive developer portfolio built with React 19, Vite, Three.js, GSAP ScrollTrigger, Motion, and Supabase, featuring a scroll-driven WebGL cosmic intro, responsive showcase sections, a Netlify-integrated contact form, and a database-backed single-admin CMS.

[![React](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6-646cff?logo=vite&logoColor=white)](https://vite.dev/)
[![Three.js](https://img.shields.io/badge/Three.js-0.187-000000?logo=threedotjs&logoColor=white)](https://threejs.org/)
[![GSAP](https://img.shields.io/badge/GSAP-ScrollTrigger-88ce02)](https://gsap.com/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%26%20Auth-3ecf8e?logo=supabase&logoColor=white)](https://supabase.com/)
[![Netlify](https://img.shields.io/badge/Hosting-Netlify-00c7b7?logo=netlify&logoColor=white)](https://www.netlify.com/)

**Repository:** [github.com/Rudra-pratap-shrivastava/rps-portfolio](https://github.com/Rudra-pratap-shrivastava/rps-portfolio)

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Installation & Local Development](#installation--local-development)
- [Environment Variables](#environment-variables)
- [Database & Supabase](#database--supabase)
- [Featured Projects](#featured-projects)
- [Production Quality & Verification](#production-quality--verification)
- [Deployment](#deployment)
- [Security](#security)
- [Future Improvements](#future-improvements)
- [Author](#author)

---

## Overview

`rps-portfolio` is the personal developer portfolio for **Rudra Pratap Shrivastava**. The application pairs a WebGL and scroll-choreographed storytelling intro with structured academic, skills, project, and contact sections.

Core engineering characteristics verified in the codebase:

- **Progressive WebGL & Motion Architecture:** Uses vanilla Three.js renderers wrapped inside `WebGLErrorBoundary` and respects `prefers-reduced-motion` via `useReducedMotion` and `MotionConfig`.
- **Supabase Content Hydration with Static Resilience:** Fetches public portfolio content (projects, skill categories, technologies, learning goals, and active resume metadata) from Supabase with automatic fallback to baseline data in `src/data/portfolioData.js` if environment credentials are absent or offline.
- **Protected Single-Admin Workspace:** Provides an authenticated admin modal workflow (`AdminAuthModal`, `AdminDashboardModal`) for managing resume PDFs, projects, skills/categories, and learning goals without bundling administrative secrets into the browser.

---

## Key Features

- **Six-Scene Cinematic Scroll Journey (`CinematicJourney`):** Scroll-pinned WebGL sequence built with `CinematicWorldCanvas` and `worldBuilders.js`, featuring a Skip Intro control, rocky landscape opening, ringed planet transition, single black-hole approach (`SCENE_03`), portal light-refraction burst, asteroid cosmic passage, underwater transition, and ocean dusk finale with clickable email/GitHub/LinkedIn channels.
- **Interactive 3D Hero (`Hero` & `HeroScene3D`):** Custom GLSL shader sculpture with pointer reactivity, GSAP text choreography, social links, and a Download Resume action paired with a quick menu for protected resume actions.
- **Narrative About & Learning Goals (`About` & `AboutWorldScene`):** Four-beat profile narrative backed by a Three.js cosmic environment, technical interests, timeline cards, and Supabase-managed learning goals.
- **Education Section (`Education`):** Structured academic profile for JUET Guna coursework and specialization details.
- **Skills & Technologies Showcase (`Skills`):** Category cards and staggered pill reveals organized across five baseline categories (`Programming`, `Web Development`, `AI & Machine Learning`, `Database`, `Tools`) managed via Supabase.
- **Featured Projects & EV3 Robotics Exhibit (`Projects`, `ProjectExhibit`, `Ev3VideoPlayer`):** Pinned/interactive exhibit presentation with project switcher, source links, and an integrated demonstration player for `./videos/lego-ev3-robot.mp4` alongside hardware and software specifications.
- **Contact Form & Direct Channels (`Contact`):** Client-validated form (`name`, `email`, `subject`, `message`, plus `bot-field` honeypot) configured for Netlify Forms submission in production while detecting `localhost`/`127.0.0.1` previews cleanly without dispatching dummy submissions.
- **Protected Admin CMS (`src/components/admin/`):** Reauthentication-gated dashboard supporting CRUD operations for projects, technology categories/skills, learning goals, and validated PDF uploads/activation/deletion.
- **SEO & Responsive Metadata (`index.html`, `public/robots.txt`):** Includes semantic landmarks (`header`, `nav`, `main`, `footer`), Open Graph tags, Twitter Card metadata, JSON-LD `Person` structured data, and crawler configuration.

---

## Technology Stack

| Category | Verified Technologies |
|---|---|
| **Frontend** | React 19 (`react`, `react-dom`), JavaScript (ES Modules), HTML5, CSS3 |
| **Animation & Graphics** | Three.js (`^0.187.0`), GSAP (`^3.12.7` + `ScrollTrigger`), Motion (`motion` `^12.4.7`), Lucide Icons (`lucide-react`) |
| **Backend & Database** | Supabase (`@supabase/supabase-js` `^2.120.0`), PostgreSQL, Row Level Security (RLS), Supabase Auth, Supabase Storage |
| **Build & Deployment** | Vite 6 (`^6.1.0`, `@vitejs/plugin-react`), Netlify (Static hosting + Netlify Forms), Git, GitHub |

---

## Architecture

```text
  Public Visitor / Admin User
               │
               ▼
     React 19 + Vite SPA (src/App.jsx)
       ├── Presentation & Motion Layer (Hero, About, Education, Skills, Projects, Contact, CinematicJourney)
       ├── Context & Data Hydration (src/context/PortfolioContext.jsx)
       │      └── Fetches via src/services/portfolioService.js ──► Falls back to src/data/portfolioData.js
       ├── Admin UI Modals (src/components/admin/*)
       │      └── Supabase Auth Sign-In + Fresh Password Reverification (10-minute window, 5-attempt cooldown)
       └── Contact Form Submission
              └── POST "/" (application/x-www-form-urlencoded) ──► Netlify Forms + Honeypot Detection
               │
               ▼
     Supabase Backend (PostgreSQL + RLS + Storage)
       ├── Public Read Tables: projects, technology_categories, technologies, learning_goals, resume_metadata
       ├── Admin Identity Table: portfolio_admins
       └── Storage Buckets: portfolio-resume (PDFs <= 10 MB), portfolio-media (images <= 5 MB)
```

### Architectural Details

- **Bundle Splitting (`vite.config.js`):** Configured with `base: './'` for portable static hosting and `manualChunks` separating `vendor-react`, `vendor-supabase`, `vendor-three`, `vendor-gsap`, `vendor-motion`, and `vendor-icons`.
- **Data-Fetching Strategy (`PortfolioContext` & `portfolioService`):** Initializes synchronously from `getBaselinePortfolioState()` to avoid blank renders, then hydrates from Supabase (`fetchPublicPortfolioData`) and refreshes `ScrollTrigger` once dynamic content mounts.
- **Admin Authorization (`AdminAuthModal` & `PortfolioContext`):** Distinguishes general authenticated users from the singleton admin record in `portfolio_admins`. Sensitive dashboard entry requires active admin status plus fresh password verification (`REVERIFY_WINDOW_MS = 10 minutes`) with client-side brute-force throttling (`5` failed attempts → `30s` cooldown) backed by server-side RLS enforcement.
- **Resume Storage & Metadata Safety:** `ResumeManagerTab` and `uploadAndActivateResume` validate PDF MIME/extension and file size (`<= 10 MB`) before uploading to the `portfolio-resume` Storage bucket and updating `resume_metadata`, leaving the existing active resume intact if an upload or metadata save fails.
- **Deployment Architecture (`netlify.toml`):** Builds via `npm run build` (`NODE_VERSION = "20"`) serving `dist/`, applies immutable cache headers to `/assets/*` and 7-day caching to `/videos/*`, and rewrites routes (`/* -> /index.html`, status `200`).

---

## Project Structure

```text
rps-portfolio/
├── index.html                          # Entry HTML, SEO/OG/JSON-LD metadata & Netlify hidden form
├── netlify.toml                        # Build settings, asset cache headers, and SPA rewrite rules
├── package.json                        # Scripts (dev, build, preview) and dependencies
├── vite.config.js                      # Vite React config and vendor manualChunks
├── .env.example                        # Template for public Supabase frontend variables
├── public/
│   ├── robots.txt                      # Search crawler rules
│   ├── images/                         # Portrait photo and project SVGs (incl. project-ev3-robot.svg)
│   ├── resume/                         # Local fallback resume PDF
│   └── videos/                         # Local demonstration video (lego-ev3-robot.mp4)
├── supabase/
│   ├── schema.sql                      # PostgreSQL tables, RLS policies, grants, and Storage setup
│   ├── seed.sql                        # Baseline portfolio records
│   └── fix_grants.sql                  # Schema/table privilege repair helper
└── src/
    ├── App.jsx / .css                  # Root layout, preloader, skip-intro orchestration, toast notifications
    ├── main.jsx                        # React DOM entry point
    ├── index.css                       # Global design tokens and base styling
    ├── context/
    │   └── PortfolioContext.jsx        # Global portfolio state, admin session checks, modal orchestration
    ├── data/
    │   └── portfolioData.js            # Static baseline fallback content & structure
    ├── hooks/
    │   ├── useMediaQuery.js            # Viewport breakpoint hook
    │   └── useReducedMotion.js         # Accessibility reduced-motion detection hook
    ├── lib/
    │   └── supabaseClient.js           # Safe Supabase client initialization with format validation
    ├── services/
    │   └── portfolioService.js         # Supabase queries, admin CRUD helpers, PDF/image validation
    └── components/
        ├── About.jsx / .css            # Four-stage narrative profile & learning goals
        ├── Contact.jsx / .css          # Netlify contact form + direct channel links
        ├── CustomCursor.jsx / .css     # Desktop pointer-tracking magnetic cursor
        ├── Education.jsx / .css        # University & degree timeline card
        ├── Ev3VideoPlayer.jsx / .css   # Interactive video player & hardware/runtime overlay for EV3
        ├── Footer.jsx / .css           # Footer nav, social icons, admin trigger, scroll-to-top
        ├── Hero.jsx / .css             # Hero header, portrait card, resume download/actions
        ├── Navbar.jsx / .css           # Sticky navigation bar and mobile menu
        ├── Preloader.jsx / .css        # Initial loading sequence
        ├── Projects.jsx / .css         # Project showcase orchestrator
        ├── ScrollProgress.jsx / .css   # Top viewport scroll progress bar
        ├── Skills.jsx / .css           # Staggered technology category cards & skill pills
        ├── WebGLErrorBoundary.jsx      # React error boundary for 3D canvases
        ├── admin/                      # Auth modal, Dashboard modal, and Resume/Projects/Skills/Goals tabs
        ├── cinematic/                  # 6-scene Three.js intro, scroll config, overlays & builders
        ├── projects/                   # Reusable ProjectExhibit, ProjectMedia, ProjectActions
        └── webgl/                      # HeroScene3D and AboutWorldScene WebGL canvases
```

---

## Installation & Local Development

### Prerequisites

- **Node.js** (v20 recommended to match `netlify.toml`, or newer LTS)
- **npm**
- **Git**

### 1. Clone the repository

```bash
git clone https://github.com/Rudra-pratap-shrivastava/rps-portfolio.git
cd rps-portfolio
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables (optional for fallback preview)

```bash
cp .env.example .env
```

Fill `.env` with your Supabase project credentials if connecting a live database. If omitted, the app runs using the static fallback dataset in `src/data/portfolioData.js` with Admin CMS writes disabled.

### 4. Start the development server

```bash
npm run dev
```

### 5. Build for production

```bash
npm run build
```

### 6. Preview the production build locally

```bash
npm run preview
```

---

## Environment Variables

Declared in `.env.example` and read via `import.meta.env` in `src/lib/supabaseClient.js`:

| Variable | Required | Purpose |
|---|---|---|
| `VITE_SUPABASE_URL` | Required for live CMS/data (optional for static fallback) | Public Supabase project URL (`https://<project-ref>.supabase.co`). Obtain from **Supabase Dashboard → Project Settings → API**. |
| `VITE_SUPABASE_ANON_KEY` | Required for live CMS/data (optional for static fallback) | Public publishable (`anon`) client key for browser reads and Supabase Auth sessions. |

> **Security Note:** Never place a Supabase `service_role` key, database password, or third-party email API secret inside `.env` variables prefixed with `VITE_`, as Vite embeds all `VITE_*` variables into public client bundles. `.env` is excluded from version control via `.gitignore`.

---

## Database & Supabase

The schema in `supabase/schema.sql` and seed records in `supabase/seed.sql` target a dedicated Supabase PostgreSQL database with Row Level Security (RLS) enabled across all tables.

### Tables

| Table | Purpose | Access Model |
|---|---|---|
| `projects` | Stores portfolio exhibits, technologies, highlights, optional hardware/software specs, links, media paths, and display order | Public read (`SELECT`); admin-only writes (`INSERT`, `UPDATE`, `DELETE`) |
| `technology_categories` | Groups skills into titled categories with icon identifiers and accent tokens | Public read (`SELECT`); admin-only writes |
| `technologies` | Stores individual skills linked to `technology_categories` | Public read (`SELECT`); admin-only writes |
| `learning_goals` | Tracks current learning focus areas rendered in the About section | Public read (`SELECT`); admin-only writes |
| `resume_metadata` | Stores uploaded resume file metadata, active flag, storage path, and public download URL | Public read (`SELECT`); admin-only writes |
| `portfolio_admins` | Singleton authorization table linking at most one `auth.users` UUID to administrator privileges | Self-read only for authenticated user matching `user_id` |

### Storage Integration

- **`portfolio-resume` bucket:** Stores uploaded resume PDFs (validated client-side up to `10 MB`) referenced by `resume_metadata`.
- **`portfolio-media` bucket:** Stores uploaded project thumbnails (`PNG`, `JPEG`, `WebP`, `SVG`, validated client-side up to `5 MB`) and media assets resolved through `resolveStoragePublicUrl`.

---

## Featured Projects

Two active public projects and one editable upcoming template slot are defined in the portfolio baseline/database:

1. **LEGO Mindstorms EV3 Racing Robot** (`Robotics & Embedded Programming` — ongoing/featured build)
   - **Objective:** Collaborative 4-member robotics build created for the **Techyon** college event.
   - **Functionality & Hardware:** Differential drive movement via Drive Motors **B** and **C** (`56 mm` wheel diameter, `114 mm` axle track), **Port S2** Colour Sensor detection, and mobile operation via the **Commander App**.
   - **Technologies:** Python, Pybricks, LEGO Mindstorms EV3, Commander App.
   - **Verified Repository:** [github.com/Rudra-pratap-shrivastava/-LEGO-EV3-Robotics](https://github.com/Rudra-pratap-shrivastava/-LEGO-EV3-Robotics).
   - **Contributions:** Team collaboration spanning mechanical robot assembly, Python Pybricks programming, movement control implementation, and iterative track debugging.

2. **AI-Based Code Review & Debugging Platform** (`AI & Software Engineering Concept` — planned/upcoming)
   - **Objective:** Platform concept focused on analyzing source code, explaining errors clearly, and suggesting optimization improvements.
   - **Planned Stack:** Python, AI/ML concepts, JavaScript, React.js.

3. **Upcoming Project Slot (`future-project-slot`)**
   - Marked as `isPlaceholderEntry: true` (`is_placeholder_entry` in Supabase) and hidden from public visitor counts so only real projects (`02 EXHIBITS`) appear publicly while preserving the schema template.

---

## Production Quality & Verification

The following results come from the recorded verification pass on the production build (`npm run build` and `npm run preview` in headless Brave on Windows) prior to releasing documentation updates:

- **Production Build (`npm run build`):** Passed (`7.42s`, `2093` modules transformed, zero esbuild warnings).
- **Dependency Audit (`npm audit --json`):** `0` reported vulnerabilities (`25` production, `112` dev, `53` optional packages).
- **Supabase Advisors:** Security advisor reported only the optional Dashboard auth setting (`auth_leaked_password_protection`); zero SQL or RLS policy warnings.
- **Responsive Viewport Verification (Headless Brave CDP):** Zero horizontal overflow (`scrollWidth <= innerWidth`) across all 7 tested viewports: `1920×1080`, `1440×900`, `1366×768`, `1024×768`, `768×1024`, `390×844`, and `360×800`.
- **Runtime & Asset Integrity (`1440×900`):** `0` console/page errors; `0` broken images (`2/2` loaded); `lego-ev3-robot.mp4` ready (`readyState: 4`); live Supabase REST queries and active resume PDF returned `HTTP 200`; Scene 06 and `#contact` pill links verified clickable via hit-testing; contact form validation blocked empty submission cleanly.

**Pending Independent Verification (Not Yet Completed in This Environment):**

- Formal Lighthouse score benchmarking (`lighthouse` CLI was not installed locally).
- Retesting in Safari (macOS unavailable) and Mozilla Firefox.
- Live Netlify Forms production submission and Gmail notification delivery verification after live deployment.

---

## Deployment

Deployment is configured via `netlify.toml`:

1. Connect the GitHub repository (`Rudra-pratap-shrivastava/rps-portfolio`) to Netlify (or deploy the `main` branch).
2. Configure Netlify build settings (auto-detected from `netlify.toml`):
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
   - **Node version:** `20`
3. Add environment variables in **Netlify Dashboard → Site configuration → Environment variables**:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Verify Netlify Form detection on the `contact` form baked into `index.html` and configure email notifications inside **Netlify Dashboard → Forms → Form notifications**.
5. Confirm production asset loading, WebGL fallback/rendering, Supabase hydration, and a live test submission on the deployed Netlify site URL.

---

## Security

- **Zero Secrets in Source or Client Bundles:** Only public Supabase URL and publishable/anon credentials belong in frontend `.env`; `.env` is gitignored cleanly and scanned out of staged diffs.
- **Database Row Level Security:** Public visitors are restricted to read-only `SELECT` access on public portfolio tables; write queries and Storage uploads/deletions require an authenticated session matching the singleton record in `portfolio_admins`.
- **Fresh Reauthentication & Rate Limiting:** Admin dashboard access enforces periodic password re-verification (`10 min` window) plus client-side attempt throttling (`5` attempts / `30s` cooldown) in `AdminAuthModal`.
- **Input & Link Validation:** URL fields validate safe `http:`/`https:`/relative paths (`isValidSafeUrl`), PDF uploads enforce MIME/extension and `10 MB` caps, image uploads enforce `5 MB` caps and allowed formats, and external `target="_blank"` links apply `rel="noopener noreferrer"`.

---

## Future Improvements

- Run and record a full Lighthouse audit across Performance, Accessibility, Best Practices, and SEO on a live Netlify deployment.
- Add automated unit/integration test coverage (e.g., Vitest + React Testing Library + Playwright cross-browser checks across Firefox/WebKit).
- Complete post-deploy end-to-end verification of live Netlify Forms submissions and Gmail delivery notifications.
- Enable HaveIBeenPwned leaked-password protection (`auth_leaked_password_protection`) in the Supabase Auth dashboard.

---

## Author

**Rudra Pratap Shrivastava**  
B.Tech in Computer Science and Engineering (Artificial Intelligence & Machine Learning)  
Jaypee University of Engineering and Technology (JUET), Guna

- **GitHub:** [github.com/Rudra-pratap-shrivastava](https://github.com/Rudra-pratap-shrivastava)
- **LinkedIn:** [linkedin.com/in/rudra-pratap-shrivastava-9402a5375](https://www.linkedin.com/in/rudra-pratap-shrivastava-9402a5375/)
