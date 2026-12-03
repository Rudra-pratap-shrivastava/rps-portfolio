import { PERSONAL_INFO, PROJECTS_DATA } from '../../data/portfolioData';

/**
 * Normalized master timeline milestones (0.00 -> 1.00)
 * Derived strictly from the 6-scene reference progression.
 */
export const CINEMATIC_MILESTONES = {
  SCENE_01_END: 0.16,
  SCENE_02_START: 0.12,
  SCENE_02_END: 0.28,
  SCENE_03_START: 0.25,
  SCENE_03_WARP_START: 0.34,
  SCENE_03_END: 0.44,
  SCENE_04_START: 0.42,
  SCENE_04_END: 0.59,
  SCENE_05_START: 0.57,
  SCENE_05_PANELS_START: 0.62,
  SCENE_05_PANELS_END: 0.79,
  SCENE_05_END: 0.82,
  SCENE_06_START: 0.79,
  SCENE_06_END: 1.0,
};

/**
 * Read-only copy grounded strictly in Rudra Pratap Shrivastava's real profile
 * and learning journey (never copied from the reference site or fabricated).
 */
export const CINEMATIC_COPY = {
  openingName: PERSONAL_INFO.name,
  openingRole: 'COMPUTER SCIENCE STUDENT • AI & ML • SOFTWARE DEVELOPER',
  openingMotto: 'Building meaningful digital systems through code.',

  // Scene 01 -> 02 transition beat
  beatDream: {
    tag: '01 // ORIGIN',
    lines: [
      'It started with writing my first lines of logic',
      'in C, C++, and Python.',
    ],
  },

  // Scene 02 planet beat
  beatCuriosity: {
    tag: '02 // CURIOSITY',
    lines: [
      'Exploring Artificial Intelligence, Machine Learning,',
      'and Cybersecurity — one question at a time.',
    ],
  },

  // Scene 03 black-hole / energy ring beat
  beatConnections: {
    tag: '03 // CONNECTIONS',
    lines: [
      'The more I build and study, the clearer',
      'how every concept connects.',
    ],
  },

  // Scene 04 asteroid storytelling sequence (3 separate calm beats)
  beatAsteroids: [
    {
      id: 'mindset-1',
      tag: '04 // APPROACH',
      lines: [
        "I don't want to collect tools just to list them.",
        'I want to understand how systems actually work.',
      ],
      position: 'top-left',
      start: 0.435,
      end: 0.5,
    },
    {
      id: 'mindset-2',
      tag: '',
      lines: ["You don't need to know everything on day one."],
      position: 'bottom-center',
      start: 0.505,
      end: 0.548,
    },
    {
      id: 'mindset-3',
      tag: '',
      lines: ['You just keep learning, debugging, and shipping.'],
      position: 'bottom-center',
      start: 0.548,
      end: 0.588,
    },
  ],

  // Scene 05 underwater transition into Projects
  beatProjectsIntro: {
    tag: '05 // SELECTED WORK',
    lines: [
      'Ideas turn into craft through practical builds.',
      'Here are the systems and concepts I am working on.',
    ],
  },

  // Scene 06 dusk ocean horizon & contact finale
  finaleLead: {
    heading: PERSONAL_INFO.name,
    sub: 'B.Tech CSE (AI & ML) • Jaypee University of Engineering & Technology, Guna',
  },
  finaleBridge: 'Bridging AI/ML curiosity with software engineering.',
  finaleContact: {
    heading: "Let's Connect",
    description:
      "I'm always interested in connecting with people, learning new things, and exploring opportunities to collaborate.",
    email: PERSONAL_INFO.socials.email,
    isEmailPlaceholder: PERSONAL_INFO.socials.isEmailPlaceholder,
    github: PERSONAL_INFO.socials.github,
    githubLabel: PERSONAL_INFO.socials.githubLabel,
    linkedin: PERSONAL_INFO.socials.linkedin,
    linkedinLabel: PERSONAL_INFO.socials.linkedinLabel,
  },
};

export const CINEMATIC_PROJECTS = PROJECTS_DATA;

export function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

export function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / Math.max(edge1 - edge0, 1e-5));
  return t * t * (3 - 2 * t);
}

/**
 * Computes a clean bell envelope (0 -> 1 -> 0) over [inStart..inEnd] to [outStart..outEnd].
 */
export function bellEnvelope(p, inStart, inEnd, outStart, outEnd) {
  return smoothstep(inStart, inEnd, p) * (1 - smoothstep(outStart, outEnd, p));
}
