export const GOOGLE_FONTS = [
  'Inter', 'Roboto', 'Open Sans', 'Lato', 'Poppins', 'Montserrat',
  'Raleway', 'Nunito', 'Playfair Display', 'Merriweather',
  'Source Sans Pro', 'DM Sans', 'Plus Jakarta Sans',
];

export const SHADOW_PRESETS = {
  none: 'none',
  subtle: '0 1px 3px rgba(0,0,0,0.08)',
  medium: '0 4px 12px rgba(0,0,0,0.12)',
  strong: '0 8px 24px rgba(0,0,0,0.18)',
};

export const DEFAULT_ENQUIRY_FIELDS = [
  { name: 'name', label: 'Full Name', type: 'text', required: true },
  { name: 'phone', label: 'Phone Number', type: 'phone', required: true },
  { name: 'email', label: 'Email Address', type: 'email', required: false },
  { name: 'message', label: 'Message', type: 'textarea', required: false },
];

// Customer Portal page definitions — used by the Pages tab in PortalSettings
export const PORTAL_PAGES = [
  {
    key: 'home',
    label: 'Home Page',
    sections: [
      { key: 'hero', label: 'Hero Section', fields: ['title', 'subtitle', 'backgroundImage', 'ctaText', 'ctaLink'] },
      { key: 'services', label: 'Our Services Section', fields: ['title', 'subtitle'] },
      { key: 'interiorDesign', label: 'Interior Design Section', fields: ['title', 'subtitle'] },
      { key: 'aboutUs', label: 'About Us Section', fields: ['title', 'subtitle'] },
      { key: 'whyChooseUs', label: 'Why Choose Us Section', fields: ['title', 'subtitle'] },
      { key: 'howItWorks', label: 'How It Works Section', fields: ['title', 'subtitle'] },
      { key: 'ourProjects', label: 'Our Projects Section', fields: ['title', 'subtitle'] },
      { key: 'reviews', label: 'Reviews Section', fields: ['title', 'subtitle'] },
      { key: 'faq', label: 'FAQ Section', fields: ['title', 'subtitle'] },
    ],
  },
  {
    key: 'aboutUs',
    label: 'About Us Page',
    sections: [
      { key: 'hero', label: 'Hero Section', fields: ['title', 'subtitle', 'backgroundImage'] },
      { key: 'mission', label: 'Mission Section', fields: ['title', 'subtitle', 'description'] },
      { key: 'team', label: 'Team Section', fields: ['title', 'subtitle'] },
    ],
  },
  {
    key: 'ongoingProjects',
    label: 'Ongoing Projects Page',
    sections: [
      { key: 'hero', label: 'Hero Section', fields: ['title', 'subtitle', 'backgroundImage'] },
      { key: 'mainServices', label: 'Main Services Section', fields: ['title', 'subtitle'] },
      { key: 'specializations', label: 'Specializations Section', fields: ['title', 'subtitle'] },
      { key: 'process', label: 'Process Section', fields: ['title', 'subtitle'] },
      { key: 'whyChooseUs', label: 'Why Choose Us Section', fields: ['title', 'subtitle'] },
      { key: 'cta', label: 'Call To Action Section', fields: ['title', 'subtitle', 'ctaText'] },
    ],
  },
  {
    key: 'completedProjects',
    label: 'Completed Projects Page',
    sections: [
      { key: 'hero', label: 'Hero Section', fields: ['title', 'subtitle', 'backgroundImage'] },
    ],
  },
  {
    key: 'upcomingProjects',
    label: 'Upcoming Projects Page',
    sections: [
      { key: 'hero', label: 'Hero Section', fields: ['title', 'subtitle', 'backgroundImage'] },
    ],
  },
  {
    key: 'contactUs',
    label: 'Contact Us Page',
    sections: [
      { key: 'hero', label: 'Hero Section', fields: ['title', 'subtitle', 'backgroundImage'] },
      { key: 'contactInfo', label: 'Contact Info Section', fields: ['address', 'phone', 'email', 'mapEmbedUrl'] },
    ],
  },
  {
    key: 'privacyPolicy',
    label: 'Privacy Policy Page',
    sections: [
      { key: 'hero', label: 'Hero Section', fields: ['title', 'subtitle'] },
    ],
  },
];

export const DEFAULT_CONFIG = {
  // Tab 1 — Branding
  branding: {
    logoUrl: '',
    faviconUrl: '',
    brandName: '',
    tagline: '',
  },

  // Tab 2 — Colors
  colors: {
    primary: '#2563eb',
    secondary: '#1e40af',
    accent: '#f59e0b',
    background: '#ffffff',
    surface: '#f8fafc',
    textPrimary: '#0f172a',
    textSecondary: '#475569',
    border: '#e2e8f0',
    success: '#10b981',
    warning: '#f59e0b',
    danger: '#ef4444',
  },

  // Tab 3 — Typography
  typography: {
    fontFamily: 'Inter',
    headingFontFamily: '',
    baseFontSize: 16,
    headingWeight: 700,
    bodyWeight: 400,
    lineHeight: 1.6,
  },

  // Tab 4 — Hero Section
  hero: {
    enabled: true,
    backgroundImage: '',
    overlayColor: '#000000',
    overlayOpacity: 0.5,
    title: 'Find Your Dream Property',
    subtitle: 'Explore premium plots and layouts in top locations.',
    ctaText: 'Browse Layouts',
    ctaLink: '#layouts',
    textAlign: 'center',
    minHeight: 500,
  },

  // Tab 5 — Header
  header: {
    backgroundColor: '#1D1E24',
    textColor: '#ffffff',
    sticky: true,
    showContactInfo: false,
    contactPhone: '',
    contactEmail: '',
    navLinks: [],
  },

  // Tab 6 — Footer
  footer: {
    backgroundColor: '#0f172a',
    textColor: '#e2e8f0',
    copyrightText: '© {year} All rights reserved.',
    showSocialLinks: false,
    social: { facebook: '', instagram: '', twitter: '', youtube: '', linkedin: '' },
    columns: [],
  },

  // Tab 7 — Layout Cards
  layoutCards: {
    borderRadius: 12,
    boxShadow: 'subtle',
    hoverShadow: 'medium',
    showImage: true,
    showPrice: true,
    showAmenities: true,
    showLandmarks: true,
    showAvailabilityBar: true,
  },

  // Tab 8 — Plots
  plots: {
    availableColor: '#10b981',
    reservedColor: '#f59e0b',
    soldColor: '#ef4444',
    showPricing: true,
    showDimensions: true,
    showFacing: true,
    showPlotType: true,
    enableEnquiry: true,
  },

  // Tab 9 — Enquiry Form
  enquiryForm: {
    enabled: true,
    title: 'Enquire About This Plot',
    submitText: 'Send Enquiry',
    successMessage: 'Thank you! We will contact you soon.',
    notificationEmail: '',
    fields: [...DEFAULT_ENQUIRY_FIELDS],
  },

  // Tab 10 — Buttons
  buttons: {
    borderRadius: 8,
    primaryBg: '#2563eb',
    primaryText: '#ffffff',
    secondaryBg: '#ffffff',
    secondaryText: '#2563eb',
    secondaryBorder: '#2563eb',
    fontSize: 14,
    padding: 'medium',
    textTransform: 'none',
  },

  // Tab 11 — SEO
  seo: {
    metaTitle: '',
    metaDescription: '',
    ogImage: '',
    keywords: '',
  },

  // Tab 12 — Custom CSS
  customCss: '',

  // Tab 13 — Pages (per-page, per-section config)
  pages: {},
};
