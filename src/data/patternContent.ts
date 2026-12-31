/**
 * Pattern Labs homepage content.
 *
 * Every marketing string below is verbatim from patternlabs.ai (see the verified brief).
 * Only structural/hygiene changes are allowed: consistent "Connect" naming, 2026 copyright,
 * complete navigation, and descriptive alt text in place of raw filenames.
 */

/** Resolve a file in /public/media against the deploy base (e.g. /pattern-website/). */
export const media = (file: string): string => `${import.meta.env.BASE_URL}media/${file}`;

export const externalLinks = {
  about: 'https://www.patternlabs.ai/about',
  blog: 'https://www.patternlabs.ai/blog',
  careers: 'https://wellfound.com/company/pattern-labs-2',
  privacyPolicy: 'https://www.patternlabs.ai/privacypolicy',
  lgwPrivacyNotice: 'https://www.patternlabs.ai/dataprivacy-lgw',
  linkedIn: 'https://www.linkedin.com/company/pattern-labs',
  twitter: 'https://twitter.com/pattern_labs',
} as const;

export const company = {
  legalName: 'Pattern Labs, Inc.',
  addressLine1: '3000 Airport Drive',
  addressLine2: 'Erie, CO 80516',
  email: 'adventure@patternlabs.ai',
  emailHref: 'mailto:adventure@patternlabs.ai',
  copyright: '© 2026 Pattern Labs, Inc.',
} as const;

export const brandAssets = {
  logo: { src: media('logo_header.png'), width: 1189, height: 282, alt: 'Pattern' },
} as const;

/* ------------------------------------------------------------------ */
/* Navigation                                                          */
/* ------------------------------------------------------------------ */

export interface NavItem {
  label: string;
  href: string;
  /** Product links sit in full ink; company links sit one step quieter. */
  emphasis: 'product' | 'company';
}

export const primaryNav: readonly NavItem[] = [
  { label: 'Pulse OS', href: '#pulse-os', emphasis: 'product' },
  { label: 'Connect', href: '#connect', emphasis: 'product' },
  { label: 'Pathfinder', href: '#pathfinder', emphasis: 'product' },
  { label: 'About', href: externalLinks.about, emphasis: 'company' },
  { label: 'Careers', href: externalLinks.careers, emphasis: 'company' },
  { label: 'Contact', href: '#contact', emphasis: 'company' },
];

export const primaryCta = { label: 'Upgrade Your Ops', href: '#upgrade' } as const;

/* ------------------------------------------------------------------ */
/* Media                                                               */
/* ------------------------------------------------------------------ */

export interface MediaAsset {
  src: string;
  alt: string;
  width: number;
  height: number;
  /** "contain" assets are product UI shown on a surface; "cover" assets are photography. */
  fit: 'contain' | 'cover';
}

export interface LoopingVideoAsset {
  src: string;
  poster: string;
  label: string;
  /** Used in the play/pause control label, e.g. "Pause ramp video". */
  controlNoun: string;
}

/* ------------------------------------------------------------------ */
/* Hero                                                                */
/* ------------------------------------------------------------------ */

export const hero = {
  title: 'Your runway to autonomous ramp operations',
  description:
    'Pattern enables airline operations to run faster, safer, cleaner and more efficiently by deploying process automation & robotics.',
  secondaryCta: { label: 'About Pattern', href: '#contact' },
  video: {
    src: media('hero_ramp.mp4'),
    poster: media('hero_frame.jpg'),
    label: 'Pattern robots and ground support vehicles moving across an airport ramp',
    controlNoun: 'ramp video',
  } satisfies LoopingVideoAsset,
} as const;

/* ------------------------------------------------------------------ */
/* Products                                                            */
/* ------------------------------------------------------------------ */

export type ProductId = 'pulse-os' | 'connect' | 'pathfinder';

export interface Product {
  id: ProductId;
  name: string;
  headline: string;
  description: string;
  capabilities: readonly string[];
  /** Shown in the hero stage when the product is selected in the dock. */
  dockMedia: MediaAsset;
  /** Shown beside the capability list in the product's own section. */
  sectionMedia: MediaAsset;
}

const pulseOsScreen: MediaAsset = {
  src: media('pulse_os.png'),
  alt: 'Pulse OS fleet view showing robot positions across an airport map, a live flights table and a fleet load chart',
  width: 855,
  height: 453,
  fit: 'contain',
};

const connectDashboard: MediaAsset = {
  src: media('connect_gse.png'),
  alt: 'Connect driver dashboard on a tablet showing the next mission, a turn-by-turn route between gates and the task list',
  width: 1116,
  height: 1764,
  fit: 'contain',
};

export const products: readonly Product[] = [
  {
    id: 'pulse-os',
    name: 'Pulse OS',
    headline: 'Turning Airport Information into Action',
    description:
      'Pulse is a fleet manager for everything that moves on the tarmac. The tool integrates with all of your airport data sources and uses advanced simulation & ML to optimize your processes.',
    capabilities: [
      'Assign efficient pooled missions',
      'Manage gate change on-the-fly',
      'Reduce turn time',
      'Search your tarmac',
      'Train teams against simulated ‘best’',
    ],
    dockMedia: pulseOsScreen,
    sectionMedia: pulseOsScreen,
  },
  {
    id: 'connect',
    name: 'Connect',
    headline: 'The Driver Dashboard for your GSE',
    description:
      'Clear mission directions and turn-by-turn navigation in an aftermarket automotive dashboard',
    capabilities: [
      'Driver Performance & Safety Stats',
      'Equipment Mileage and Maintenance Schedules',
      'Reduce training time with task clarity',
      'Dynamically reroutes with gate changes, hot bags, and more',
      'Eliminate missed bags and meet SLAs',
    ],
    dockMedia: connectDashboard,
    sectionMedia: connectDashboard,
  },
  {
    id: 'pathfinder',
    name: 'Pathfinder',
    headline: 'Robotic Automation for Baggage and Cargo Movement',
    description:
      'Pathfinder improves your ground operations efficiency, quality, and safety with a step function leap',
    capabilities: [
      'Scales rapidly with teleoperation edge-case support',
      'Always-on ISO compliant Safety System',
      'Install in place of expensive, inflexible conveyance infrastructure',
      'Centralize operations teams, improve retention, and expand your hiring pool',
    ],
    dockMedia: {
      src: media('pathfinder_ramp.jpg'),
      alt: 'Three Pathfinder baggage shuttles on an airport ramp, the nearest one open and loaded with suitcases',
      width: 3000,
      height: 1688,
      fit: 'cover',
    },
    sectionMedia: {
      src: media('three_robots.jpg'),
      alt: 'Three Pathfinder robots parked on a tarmac beneath a cloudy sky, with mountains on the horizon',
      width: 3000,
      height: 2250,
      fit: 'cover',
    },
  },
];

/* ------------------------------------------------------------------ */
/* Ecosystem                                                           */
/* ------------------------------------------------------------------ */

export const ecosystem = {
  title: 'An Ecosystem of Airport Ground Ops Tools',
  statement:
    'Your team gets more done, with more data, fewer missed bags, and none of the flight change drama.',
  pillars: ['Searchable Tarmac', 'Streamlined Efficiency', 'Predictable Metrics'],
} as const;

/* ------------------------------------------------------------------ */
/* Field proven                                                        */
/* ------------------------------------------------------------------ */

export interface Metric {
  value: string;
  label: string;
}

export const fieldProven = {
  titleLead: 'Field Proven:',
  titleRest: 'Airworthy Ground Support Products',
  metrics: [
    { value: '180k', label: 'Robotic Ramp Miles' },
    { value: '5.4M', label: 'Bags Moved' },
    { value: '145k', label: 'Flights Processed' },
  ] satisfies readonly Metric[],
  video: {
    src: media('ops_ramp.mp4'),
    poster: media('ramp_field.jpg'),
    label: 'Pattern robots working alongside ground crew loading bags on an airport ramp',
    controlNoun: 'ramp operations video',
  } satisfies LoopingVideoAsset,
} as const;

/* ------------------------------------------------------------------ */
/* About & Upgrade                                                     */
/* ------------------------------------------------------------------ */

export const about = {
  title: 'About Pattern',
  headline: 'We’re looking for talented, passionate folks to join our team.',
  actions: [
    { label: 'Careers', href: externalLinks.careers },
    { label: 'About', href: externalLinks.about },
  ],
} as const;

export const upgrade = {
  title: 'Upgrade Your Ops',
  description: 'Subscribe to our newsletter to get all the updates and news about Pattern.',
  submitLabel: 'Subscribe',
} as const;

/* ------------------------------------------------------------------ */
/* Footer                                                              */
/* ------------------------------------------------------------------ */

export interface FooterLink {
  label: string;
  href: string;
}

export interface FooterGroup {
  id: string;
  title: string;
  links: readonly FooterLink[];
}

export const footerGroups: readonly FooterGroup[] = [
  {
    id: 'footer-products',
    title: 'Products',
    links: [
      { label: 'Pulse OS', href: '#pulse-os' },
      { label: 'Connect', href: '#connect' },
      { label: 'Pathfinder', href: '#pathfinder' },
    ],
  },
  {
    id: 'footer-company',
    title: 'Company',
    links: [
      { label: 'About', href: externalLinks.about },
      { label: 'Careers', href: externalLinks.careers },
      { label: 'Blog', href: externalLinks.blog },
      { label: 'Contact', href: '#contact' },
    ],
  },
  {
    id: 'footer-legal',
    title: 'Legal',
    links: [
      { label: 'Privacy Policy', href: externalLinks.privacyPolicy },
      { label: 'Robot Camera Privacy Notice — London Gatwick', href: externalLinks.lgwPrivacyNotice },
    ],
  },
];

export const socialLinks: readonly FooterLink[] = [
  { label: 'LinkedIn', href: externalLinks.linkedIn },
  { label: 'X (Twitter)', href: externalLinks.twitter },
];
