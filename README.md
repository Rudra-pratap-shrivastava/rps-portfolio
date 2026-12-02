# Rudra Pratap Shrivastava — Developer Portfolio

A modern, responsive personal developer portfolio built with **React.js, JavaScript, HTML5, CSS3, GSAP (ScrollTrigger), Motion for React, and Lucide Icons**.

## Tech Stack
- **Framework:** React 19 + Vite (JavaScript)
- **Scroll Animations:** GSAP + ScrollTrigger (pinned project showcase, parallax, scroll-triggered reveals)
- **Component Motion:** Motion (`motion/react`) for hero entrance, preloader, mobile drawer, and micro-interactions
- **Icons:** `lucide-react`

---

## Running Locally

1. **Install dependencies** (if not already installed):
   ```bash
   npm install
   ```
2. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open the local URL printed in the terminal (typically `http://localhost:5173`).
3. **Create a production build:**
   ```bash
   npm run build
   ```
4. **Preview the production build locally:**
   ```bash
   npm run preview
   ```

---

## Customization Guide

All personal details, skills, education, social links, and project entries live in **`src/data/portfolioData.js`**.

### 1. Replace Your Profile Picture
1. Place your photo (e.g., `profile.jpg` or `profile.webp`) inside `public/images/`.
2. Open `src/data/portfolioData.js` and update `PERSONAL_INFO`:
   ```js
   profileImage: './images/profile.jpg',
   profileImageAlt: 'Portrait of Rudra Pratap Shrivastava',
   isProfilePlaceholder: false,
   ```

### 2. Add Your Actual Resume PDF
1. Replace `public/resume/Rudra_Pratap_Shrivastava_Resume.pdf` with your actual resume PDF file (or use your preferred filename and update `resumePath` & `resumeFileName` in `PERSONAL_INFO`).
2. Set `isResumePlaceholder: false` in `src/data/portfolioData.js`.

### 3. Update Social Links & Email
In `src/data/portfolioData.js`, update `PERSONAL_INFO.socials`:
```js
socials: {
  email: 'your.real.email@example.com',
  isEmailPlaceholder: false,
  github: 'https://github.com/your-actual-username',
  githubLabel: 'github.com/your-actual-username',
  linkedin: 'https://linkedin.com/in/your-actual-profile',
  linkedinLabel: 'linkedin.com/in/your-actual-profile',
}
```

### 4. Update CGPA
In `src/data/portfolioData.js`, edit `EDUCATION_DATA[0].cgpa`:
```js
cgpa: 'CGPA: 8.8 / 10.0',
```

### 5. Add or Remove Skills
In `src/data/portfolioData.js`, add or remove strings inside any `skills` array in `SKILL_CATEGORIES`.

### 6. Add New Projects
In `src/data/portfolioData.js`, add or update entries in `PROJECTS_DATA`:
```js
{
  id: 'my-new-project',
  indexLabel: '03',
  category: 'Full-Stack Web App',
  title: 'Your Project Title',
  description: 'Short description of what it does and the problem it solves.',
  image: './images/your-project-preview.png',
  imageAlt: 'Preview screenshot of Your Project Title',
  technologies: ['React.js', 'Node.js', 'MySQL'],
  highlights: [
    'Key feature or architectural takeaway 1',
    'Key feature or architectural takeaway 2',
  ],
  githubUrl: 'https://github.com/your-username/your-repo',
  liveUrl: 'https://your-demo-url.vercel.app',
  isPlaceholderEntry: false,
}
```

### 7. Connect the Contact Form Backend
The contact form validates all required inputs and email format on the client. To enable live email delivery, connect `handleSubmit` in `src/components/Contact.jsx` to a form backend such as **Formspree**, **EmailJS**, **Web3Forms**, or your own Node/Express endpoint.

---

## Deployment

`vite.config.js` is configured with `base: './'` so static builds work out of the box on subpath hosts and root domains alike.

### Vercel (Recommended)
1. Push your project to GitHub.
2. Import the repository at [vercel.com](https://vercel.com).
3. Framework preset: **Vite**, Build Command: `npm run build`, Output Directory: `dist`.

### Netlify
1. Push your project to GitHub (or drag-and-drop the `dist/` folder after `npm run build`).
2. Build Command: `npm run build`
3. Publish Directory: `dist`

### GitHub Pages
1. Run `npm run build`.
2. Deploy the `dist/` folder using `gh-pages` (`npx gh-pages -d dist`) or a GitHub Actions workflow targeting `dist/`.
