/**
 * CENTRALIZED PORTFOLIO DATA
 * --------------------------
 * Edit this single file to update your profile image, resume path,
 * social links, education details, skills, and projects.
 */

export const PERSONAL_INFO = {
  initials: 'RPS',
  name: 'Rudra Pratap Shrivastava',
  heroHeading: "Hi, I'm Rudra Pratap Shrivastava",
  subtitle: 'Computer Science Student | AI & ML Enthusiast | Aspiring Software Developer',
  description:
    "I'm a second-year Computer Science student passionate about technology, programming, and building meaningful digital solutions. I enjoy exploring AI, software development, and solving real-world problems through code.",
  statusText: 'Open to Learning & Collaboration • 2nd Year CSE (AI & ML)',
  academicYear: '2ND YEAR',
  tagline: 'Aspiring AI/ML & Software Developer crafting thoughtful digital systems.',

  // Profile portrait photo
  profileImage: './images/profile.jpg',
  profileImageAlt: 'Portrait of Rudra Pratap Shrivastava',
  isProfilePlaceholder: false,

  // Replace public/resume/Rudra_Pratap_Shrivastava_Resume.pdf with your actual resume PDF
  resumePath: './resume/Rudra_Pratap_Shrivastava_Resume.pdf',
  resumeFileName: 'Rudra_Pratap_Shrivastava_Resume.pdf',
  isResumePlaceholder: true,

  // Replace '#' or placeholder strings with your real links when ready
  socials: {
    email: 'shrivastavarudrapratap804@gmail.com',
    isEmailPlaceholder: false,
    github: 'https://github.com/Rudra-pratap-shrivastava',
    githubLabel: 'GITHUB',
    linkedin: 'https://www.linkedin.com/in/rudra-pratap-shrivastava-9402a5375/',
    linkedinLabel: 'Linked-IN',
  },
};

export const NAV_LINKS = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'education', label: 'Education' },
  { id: 'skills', label: 'Skills' },
  { id: 'projects', label: 'Projects' },
  { id: 'contact', label: 'Contact' },
];

export const ABOUT_CONTENT = {
  paragraphs: [
    "I am currently pursuing my B.Tech in Computer Science and Engineering with a specialization in Artificial Intelligence & Machine Learning at Jaypee University of Engineering and Technology (JUET), Guna. Ever since I started writing my first programs, I've been fascinated by how logical thinking and clean code can turn ideas into real-world tools.",
    'My programming journey began with core languages like C, C++, and Python, which helped me build a strong foundation in problem-solving and algorithmic thinking. Alongside my academics, I actively explore Artificial Intelligence, Machine Learning, Cybersecurity, and modern Web Development.',
    'Right now, I am focused on deepening my understanding of React.js, Backend Development, Database Management Systems, and Data Structures & Algorithms. My goal is to keep building practical projects, learn from real engineering challenges, and grow into a skilled, well-rounded software engineer.',
  ],
  learningJourney: [
    {
      phase: 'Foundation',
      title: 'Core Programming & Logic',
      detail: 'Built fundamentals in C, C++, and Python while strengthening problem-solving habits.',
    },
    {
      phase: 'Exploration',
      title: 'AI, ML & Robotics Systems',
      detail: 'Started exploring Machine Learning concepts, NumPy, Pandas, and Python-driven robotics.',
    },
    {
      phase: 'Current Focus',
      title: 'Full-Stack & Core CS Depth',
      detail: 'Learning React.js, Backend Development, DBMS, and Data Structures & Algorithms.',
    },
  ],
  currentGoals: [
    'React.js',
    'Backend Development',
    'Database Management Systems',
    'Data Structures & Algorithms',
  ],
  interests: [
    'Artificial Intelligence',
    'Machine Learning',
    'Cybersecurity',
    'Web Development',
    'Software Development',
    'DSA',
  ],
};

export const EDUCATION_DATA = [
  {
    id: 'juet-btech',
    degree: 'B.Tech in Computer Science and Engineering (AI & ML)',
    institution: 'Jaypee University of Engineering and Technology, Guna',
    period: '2025 – Present',
    year: '2nd Year Undergraduate',
    // Replace with your actual CGPA whenever you wish to display it
    cgpa: 'CGPA: [8.99]',
    highlights: [
      'Specializing in Artificial Intelligence & Machine Learning foundations',
      'Core coursework & self-study across Programming (C, C++, Python), DBMS, and DSA',
      'Exploring software engineering workflows, web technologies, and applied AI concepts',
    ],
  },
];

/**
 * SKILL_CATEGORIES
 * ----------------
 * Easy to edit: add or remove items inside any category's `skills` array.
 * Displayed honestly without fake percentages or proficiency claims.
 */
export const SKILL_CATEGORIES = [
  {
    id: 'programming',
    title: 'Programming',
    iconName: 'Terminal',
    accent: 'purple',
    description: 'Core languages for algorithmic problem solving and software foundations.',
    skills: ['C', 'C++', 'Python'],
  },
  {
    id: 'web-development',
    title: 'Web Development',
    iconName: 'Globe',
    accent: 'blue',
    description: 'Building responsive, accessible interfaces and interactive client-side apps.',
    skills: ['HTML', 'CSS', 'JavaScript', 'React.js'],
  },
  {
    id: 'ai-ml',
    title: 'AI & Machine Learning',
    iconName: 'BrainCircuit',
    accent: 'cyan',
    description: 'Foundational data processing and machine learning exploration.',
    skills: ['Machine Learning Fundamentals', 'NumPy', 'Pandas'],
  },
  {
    id: 'database',
    title: 'Database',
    iconName: 'Database',
    accent: 'purple',
    description: 'Structured data modeling, relational querying, and core database concepts.',
    skills: ['MySQL', 'DBMS Fundamentals'],
  },
  {
    id: 'tools',
    title: 'Tools',
    iconName: 'Wrench',
    accent: 'blue',
    description: 'Daily developer environment for version control and clean workflows.',
    skills: ['Git', 'GitHub', 'VS Code'],
  },
];

/**
 * PROJECTS_DATA
 * -------------
 * Easy to edit: add new objects to this array to showcase future projects.
 * Keep githubUrl / liveUrl empty ('') if not yet published; the UI clearly
 * marks them as placeholders instead of fabricating links.
 */
export const PROJECTS_DATA = [
  {
    id: 'ai-code-review',
    indexLabel: '01',
    category: 'AI & Software Engineering Concept',
    title: 'AI-Based Code Review & Debugging Platform',
    description:
      'An AI-powered platform concept designed to analyze code, identify errors, explain problems, and suggest optimizations.',
    image: './images/project-ai-code-review.svg',
    imageAlt: 'Illustration of AI-Based Code Review and Debugging Platform',
    technologies: ['Python', 'AI / ML Concepts', 'JavaScript', 'React.js'],
    highlights: [
      'Designed around clear error explanation and actionable code optimization feedback',
      'Focused on helping developers spot bugs faster and learn cleaner patterns',
    ],
    githubUrl: '',
    liveUrl: '',
    isPlaceholderEntry: false,
  },
  {
    id: 'lego-ev3-robot',
    indexLabel: '02',
    category: 'Robotics & Embedded Programming',
    title: 'LEGO Mindstorms EV3 Racing Robot',
    role: 'Techyon College Event • 4-Member Team Build',
    description:
      'A collaborative four-member robotics project built for the Techyon college event, programming a LEGO Mindstorms EV3 racing robot in Python with Pybricks for differential drive motor control, Port S2 colour detection, and mobile operation via the Commander App.',
    image: './images/project-ev3-robot.svg',
    imageAlt: 'Illustration of LEGO Mindstorms EV3 Racing Robot with sensors',
    video: './videos/lego-ev3-robot.mp4',
    videoPoster: './images/project-ev3-robot.svg',
    hudTelemetry: {
      unitId: 'EV3-UNIT-02',
      system: 'MOTORS B/C + COLOR S2',
      runtime: 'PYTHON / PYBRICKS',
    },
    technologies: [
      'Python',
      'Pybricks',
      'LEGO Mindstorms EV3',
      'Commander App',
    ],
    hardwareSpecs: [
      'LEGO Mindstorms EV3 Intelligent Brick',
      'Two drive motors (Ports B and C)',
      'Colour Sensor connected to Port S2',
      'Wheel Diameter: 56 mm',
      'Axle Track: 114 mm',
    ],
    softwareSpecs: [
      'Python',
      'Pybricks',
      'Commander App (Mobile Control)',
    ],
    highlights: [
      'Robot racing with differential drive control through Motors B and C',
      'Colour detection using the Port S2 Colour Sensor for track response',
      'Mobile-based movement control integrated via the Commander App',
      'Four-member team contributions across assembly, Python Pybricks programming, testing, and debugging',
    ],
    challenges: [
      'Tuning drive speed and turn rates around the 56 mm wheel diameter and 114 mm axle track geometry',
      'Calibrating Port S2 Colour Sensor readings across real floor and track lighting during Techyon testing',
      'Coordinating iterative mechanical assembly checks with Python debugging across a four-member team',
    ],
    githubUrl: 'https://github.com/Rudra-pratap-shrivastava/-LEGO-EV3-Robotics',
    sourceCodeUrl: 'https://github.com/Rudra-pratap-shrivastava/-LEGO-EV3-Robotics/tree/main/programs',
    documentationUrl: 'https://github.com/Rudra-pratap-shrivastava/-LEGO-EV3-Robotics/blob/main/documentation/hardware.md',
    liveUrl: '',
    externalReferences: [
      {
        label: 'Pybricks BLE',
        url: 'https://github.com/czuryk/Lego/tree/main/PyBricks/BLE',
      },
      {
        label: 'Pybricks Technical Information',
        url: 'https://github.com/pybricks/technical-info',
      },
      {
        label: 'Awesome LEGO Mindstorms',
        url: 'https://github.com/Naramsim/awesome-lego-mindstorms',
      },
    ],
    isPlaceholderEntry: false,
  },
  {
    id: 'future-project-slot',
    indexLabel: '03',
    category: 'Editable Project Template',
    title: 'Upcoming Project Slot (Easy to Add)',
    description:
      'This structured placeholder is ready for my upcoming full-stack web, DBMS, or AI/ML projects as I continue building and shipping new work.',
    image: './images/project-placeholder.svg',
    imageAlt: 'Template illustration for upcoming portfolio project',
    technologies: ['React.js', 'Backend Development', 'MySQL / DBMS', 'Python'],
    highlights: [
      'Add a new entry in src/data/portfolioData.js with title, image, stack, and links',
      'Automatically integrates into both desktop pinned showcase and mobile view',
    ],
    githubUrl: '',
    liveUrl: '',
    isPlaceholderEntry: true,
  },
];
