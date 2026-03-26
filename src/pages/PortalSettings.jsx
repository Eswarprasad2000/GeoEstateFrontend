import { useState, useEffect, useMemo } from 'react';
import {
  FiGlobe, FiMonitor, FiTablet, FiSmartphone, FiChevronDown,
} from 'react-icons/fi';
import { useGetCompaniesQuery } from '../store/companyApiSlice';
import { useGetPortalConfigQuery } from '../store/portalConfigApiSlice';
import { useGetLayoutsQuery } from '../store/layoutApiSlice';
import { DEFAULT_CONFIG, SHADOW_PRESETS, PORTAL_PAGES } from '../utils/portalStyles';
import './PortalSettings.css';

// ─── Helpers ───
function deepMerge(target, source) {
  const out = { ...target };
  for (const key of Object.keys(source)) {
    if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key]) && typeof target[key] === 'object') {
      out[key] = deepMerge(target[key], source[key]);
    } else {
      out[key] = source[key];
    }
  }
  return out;
}

// ─── Section Icons ───
const SECTION_ICONS = {
  hero: '🏠', services: '⚙️', interiorDesign: '🎨', aboutUs: 'ℹ️', whyChooseUs: '✅',
  howItWorks: '📋', ourProjects: '🏗️', reviews: '⭐', faq: '❓', mission: '🎯',
  team: '👥', mainServices: '🔧', specializations: '📐', process: '📊', cta: '📢',
  contactInfo: '📞',
};

// ─── Section Preview Renderer ───
function PreviewSection({ sectionDef, sectionData, config, isHero, layouts }) {
  const c = config.colors;
  const t = config.typography;
  const b = config.buttons;
  const headingFont = t.headingFontFamily || t.fontFamily;
  const btnPad = b.padding === 'small' ? '8px 16px' : b.padding === 'large' ? '14px 28px' : '10px 22px';

  const isEnabled = sectionData?.enabled !== false;
  if (!isEnabled) return null;

  const title = sectionData?.title || sectionDef.label;
  const subtitle = sectionData?.subtitle || '';
  const bgImage = sectionData?.backgroundImage || '';
  const ctaText = sectionData?.ctaText || '';
  const description = sectionData?.description || '';

  // Hero section
  if (isHero) {
    return (
      <div className="portal-hero" style={{
        minHeight: config.hero.minHeight,
        backgroundImage: bgImage ? `url(${bgImage})` : (config.hero.backgroundImage ? `url(${config.hero.backgroundImage})` : undefined),
        textAlign: config.hero.textAlign,
      }}>
        <div className="portal-hero-overlay" style={{ background: config.hero.overlayColor, opacity: config.hero.overlayOpacity }} />
        <div className="portal-hero-content">
          <h1 style={{ fontFamily: `'${headingFont}', sans-serif`, fontWeight: t.headingWeight }}>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
          {(ctaText || config.hero.ctaText) && (
            <button style={{ background: b.primaryBg, color: b.primaryText, borderRadius: b.borderRadius, padding: btnPad, textTransform: b.textTransform, fontSize: b.fontSize, border: 'none', cursor: 'pointer', fontWeight: 600 }}>
              {ctaText || config.hero.ctaText}
            </button>
          )}
        </div>
      </div>
    );
  }

  // Projects section — layout cards
  if (sectionDef.key === 'ourProjects') {
    const lc = config.layoutCards;
    return (
      <div className="portal-section" style={{ background: c.background }}>
        <h2 style={{ fontFamily: `'${headingFont}', sans-serif`, fontWeight: t.headingWeight, color: c.textPrimary, textAlign: 'center' }}>{title}</h2>
        {subtitle && <p style={{ color: c.textSecondary, textAlign: 'center', marginBottom: 16 }}>{subtitle}</p>}
        <div className="portal-cards-grid">
          {(layouts || []).slice(0, 3).map((layout, i) => {
            const ps = { available: layout.plots?.filter((p) => p.status === 'available').length || 0, reserved: layout.plots?.filter((p) => p.status === 'reserved').length || 0, sold: layout.plots?.filter((p) => p.status === 'sold').length || 0, total: layout.plots?.length || 0 };
            return (
              <div key={i} className="portal-card" style={{ borderRadius: lc.borderRadius, boxShadow: SHADOW_PRESETS[lc.boxShadow], background: c.surface, border: `1px solid ${c.border}` }}>
                {lc.showImage && <div className="portal-card-img" style={{ borderRadius: `${lc.borderRadius}px ${lc.borderRadius}px 0 0` }}><span>{layout.name?.[0] || 'L'}</span></div>}
                <div className="portal-card-body">
                  <h3 style={{ color: c.textPrimary, fontFamily: `'${headingFont}', sans-serif` }}>{layout.name || 'Layout'}</h3>
                  {layout.city && <p style={{ color: c.textSecondary }}>{layout.city}</p>}
                  {lc.showAvailabilityBar && ps.total > 0 && (
                    <div className="portal-avail-bar">
                      <div style={{ flex: ps.available, background: config.plots.availableColor }} />
                      <div style={{ flex: ps.reserved, background: config.plots.reservedColor }} />
                      <div style={{ flex: ps.sold, background: config.plots.soldColor }} />
                    </div>
                  )}
                  <button style={{ background: b.primaryBg, color: b.primaryText, borderRadius: b.borderRadius, padding: btnPad, fontSize: b.fontSize, border: 'none', width: '100%', marginTop: 8, fontWeight: 500, cursor: 'pointer' }}>View Details</button>
                </div>
              </div>
            );
          })}
          {(!layouts || layouts.length === 0) && [1, 2, 3].map((i) => (
            <div key={i} className="portal-card" style={{ borderRadius: lc.borderRadius, boxShadow: SHADOW_PRESETS[lc.boxShadow], background: c.surface, border: `1px solid ${c.border}` }}>
              <div className="portal-card-img placeholder"><span>L</span></div>
              <div className="portal-card-body">
                <h3 style={{ color: c.textPrimary }}>Sample Layout {i}</h3>
                <p style={{ color: c.textSecondary }}>Sample location</p>
                <button style={{ background: b.primaryBg, color: b.primaryText, borderRadius: b.borderRadius, padding: btnPad, border: 'none', width: '100%', marginTop: 8, fontSize: b.fontSize, cursor: 'pointer' }}>View Details</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Contact info
  if (sectionDef.key === 'contactInfo') {
    return (
      <div className="portal-section" style={{ background: c.surface }}>
        <h2 style={{ fontFamily: `'${headingFont}', sans-serif`, fontWeight: t.headingWeight, color: c.textPrimary }}>{title || 'Contact Us'}</h2>
        <div className="portal-contact-grid">
          {sectionData?.address && <div className="portal-contact-item"><span style={{ fontWeight: 600, color: c.textPrimary }}>Address</span><span style={{ color: c.textSecondary }}>{sectionData.address}</span></div>}
          {sectionData?.phone && <div className="portal-contact-item"><span style={{ fontWeight: 600, color: c.textPrimary }}>Phone</span><span style={{ color: c.textSecondary }}>{sectionData.phone}</span></div>}
          {sectionData?.email && <div className="portal-contact-item"><span style={{ fontWeight: 600, color: c.textPrimary }}>Email</span><span style={{ color: c.textSecondary }}>{sectionData.email}</span></div>}
          {sectionData?.mapEmbedUrl && <div style={{ background: '#e2e8f0', height: 180, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', fontSize: '0.85em', marginTop: 12 }}>Map preview</div>}
        </div>
        {config.enquiryForm.enabled && (
          <div style={{ marginTop: 24 }}>
            <h3 style={{ fontFamily: `'${headingFont}', sans-serif`, fontWeight: t.headingWeight, color: c.textPrimary }}>{config.enquiryForm.title}</h3>
            <div className="portal-enquiry-preview">
              {(config.enquiryForm.fields || []).map((f, i) => (
                <div key={i} className="portal-form-field">
                  <label style={{ color: c.textSecondary }}>{f.label}{f.required && ' *'}</label>
                  {f.type === 'textarea' ? <textarea style={{ border: `1px solid ${c.border}`, borderRadius: 6, background: c.background }} readOnly /> : <input type="text" style={{ border: `1px solid ${c.border}`, borderRadius: 6, background: c.background }} readOnly />}
                </div>
              ))}
              <button style={{ background: b.primaryBg, color: b.primaryText, borderRadius: b.borderRadius, padding: btnPad, fontSize: b.fontSize, border: 'none', cursor: 'pointer', fontWeight: 600 }}>{config.enquiryForm.submitText || 'Submit'}</button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // CTA
  if (sectionDef.key === 'cta') {
    return (
      <div className="portal-section" style={{ background: c.primary, textAlign: 'center', padding: '48px 20px' }}>
        <h2 style={{ fontFamily: `'${headingFont}', sans-serif`, fontWeight: t.headingWeight, color: '#fff' }}>{title}</h2>
        {subtitle && <p style={{ color: 'rgba(255,255,255,0.85)', maxWidth: 500, margin: '0 auto 16px' }}>{subtitle}</p>}
        {ctaText && <button style={{ background: '#fff', color: c.primary, borderRadius: b.borderRadius, padding: btnPad, fontSize: b.fontSize, border: 'none', cursor: 'pointer', fontWeight: 700 }}>{ctaText}</button>}
      </div>
    );
  }

  // Reviews
  if (sectionDef.key === 'reviews') {
    return (
      <div className="portal-section" style={{ background: c.surface }}>
        <h2 style={{ fontFamily: `'${headingFont}', sans-serif`, fontWeight: t.headingWeight, color: c.textPrimary, textAlign: 'center' }}>{title}</h2>
        {subtitle && <p style={{ color: c.textSecondary, textAlign: 'center', marginBottom: 16 }}>{subtitle}</p>}
        <div className="portal-reviews-grid">
          {[1, 2, 3].map((i) => (
            <div key={i} className="portal-review-card" style={{ background: c.background, border: `1px solid ${c.border}`, borderRadius: config.layoutCards.borderRadius, padding: 16 }}>
              <div style={{ display: 'flex', gap: 4, marginBottom: 8 }}>{'★★★★★'.split('').map((_, j) => <span key={j} style={{ color: config.colors.accent }}>★</span>)}</div>
              <p style={{ color: c.textSecondary, fontSize: '0.85em', fontStyle: 'italic' }}>"Great experience with this property company. Highly recommended!"</p>
              <span style={{ color: c.textPrimary, fontWeight: 600, fontSize: '0.82em', marginTop: 8, display: 'block' }}>Customer {i}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // FAQ
  if (sectionDef.key === 'faq') {
    return (
      <div className="portal-section" style={{ background: c.background }}>
        <h2 style={{ fontFamily: `'${headingFont}', sans-serif`, fontWeight: t.headingWeight, color: c.textPrimary, textAlign: 'center' }}>{title}</h2>
        {subtitle && <p style={{ color: c.textSecondary, textAlign: 'center', marginBottom: 16 }}>{subtitle}</p>}
        <div style={{ maxWidth: 600, margin: '0 auto' }}>
          {['How do I book a plot?', 'Are plots verified?', 'What payment methods are accepted?'].map((q, i) => (
            <div key={i} style={{ border: `1px solid ${c.border}`, borderRadius: 8, padding: '12px 16px', marginBottom: 8, background: c.surface }}>
              <div style={{ fontWeight: 600, color: c.textPrimary, fontSize: '0.9em' }}>{q}</div>
              <p style={{ color: c.textSecondary, fontSize: '0.82em', marginTop: 6 }}>Lorem ipsum dolor sit amet, consectetur adipiscing elit.</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Generic section
  const icon = SECTION_ICONS[sectionDef.key] || '📄';
  const isAltBg = ['whyChooseUs', 'howItWorks', 'services', 'specializations', 'process'].includes(sectionDef.key);

  return (
    <div className="portal-section" style={{ background: isAltBg ? c.surface : c.background }}>
      <h2 style={{ fontFamily: `'${headingFont}', sans-serif`, fontWeight: t.headingWeight, color: c.textPrimary, textAlign: 'center' }}>{title}</h2>
      {subtitle && <p style={{ color: c.textSecondary, textAlign: 'center', maxWidth: 600, margin: '0 auto 20px' }}>{subtitle}</p>}
      {description && <p style={{ color: c.textSecondary, textAlign: 'center', maxWidth: 650, margin: '0 auto 16px', fontSize: '0.9em' }}>{description}</p>}
      <div className="portal-generic-grid">
        {[1, 2, 3].map((i) => (
          <div key={i} className="portal-generic-card" style={{ background: isAltBg ? c.background : c.surface, border: `1px solid ${c.border}`, borderRadius: config.layoutCards.borderRadius }}>
            <div style={{ fontSize: 28, marginBottom: 8 }}>{icon}</div>
            <h4 style={{ color: c.textPrimary, fontWeight: 600, fontSize: '0.9em', margin: '0 0 4px' }}>{sectionDef.label.replace(' Section', '')} {i}</h4>
            <p style={{ color: c.textSecondary, fontSize: '0.78em', margin: 0 }}>Sample content for this section item.</p>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Live Preview ───
function PortalPreview({ config, layouts, previewPage }) {
  const c = config.colors;
  const t = config.typography;
  const hdr = config.header;
  const ftr = config.footer;
  const headingFont = t.headingFontFamily || t.fontFamily;

  const previewStyles = {
    fontFamily: `'${t.fontFamily}', sans-serif`,
    fontSize: t.baseFontSize,
    fontWeight: t.bodyWeight,
    lineHeight: t.lineHeight,
    color: c.textPrimary,
    background: c.background,
  };

  const pageDef = PORTAL_PAGES.find((p) => p.key === previewPage) || PORTAL_PAGES[0];
  const pageData = config.pages?.[previewPage] || {};
  const sectionsData = pageData.sections || {};

  return (
    <div className="portal-preview-frame" style={previewStyles}>
      {/* Header */}
      <div className="portal-header" style={{ background: hdr.backgroundColor, color: hdr.textColor, position: hdr.sticky ? 'sticky' : 'relative', top: 0, zIndex: 10 }}>
        <div className="portal-header-inner">
          <div className="portal-brand">
            {config.branding.logoUrl && <img src={config.branding.logoUrl} alt="logo" className="portal-logo-img" />}
            <span style={{ fontFamily: `'${headingFont}', sans-serif`, fontWeight: t.headingWeight }}>{config.branding.brandName || 'Brand Name'}</span>
          </div>
          <nav className="portal-nav">
            {PORTAL_PAGES.map((p) => (
              <span key={p.key} className="portal-nav-link" style={{ color: hdr.textColor, opacity: p.key === previewPage ? 1 : 0.7, fontWeight: p.key === previewPage ? 600 : 400 }}>
                {p.label.replace(' Page', '')}
              </span>
            ))}
          </nav>
          {hdr.showContactInfo && (
            <div className="portal-contact-info" style={{ color: hdr.textColor }}>
              {hdr.contactPhone && <span>{hdr.contactPhone}</span>}
              {hdr.contactEmail && <span>{hdr.contactEmail}</span>}
            </div>
          )}
        </div>
      </div>

      {/* Page Sections */}
      {pageDef.sections.map((sectionDef) => (
        <PreviewSection
          key={sectionDef.key}
          sectionDef={sectionDef}
          sectionData={sectionsData[sectionDef.key]}
          config={config}
          isHero={sectionDef.key === 'hero'}
          layouts={layouts}
        />
      ))}

      {/* Footer */}
      <div className="portal-footer" style={{ background: ftr.backgroundColor, color: ftr.textColor }}>
        <div className="portal-footer-inner">
          {(ftr.columns || []).length > 0 && (
            <div className="portal-footer-cols">
              {ftr.columns.map((col, i) => (
                <div key={i} className="portal-footer-col">
                  <h4>{col.title || 'Column'}</h4>
                  {(col.links || []).map((l, li) => (
                    <span key={li} className="portal-footer-link">{l.label || 'Link'}</span>
                  ))}
                </div>
              ))}
            </div>
          )}
          {ftr.showSocialLinks && (
            <div className="portal-social-row">
              {Object.entries(ftr.social || {}).filter(([, v]) => v).map(([k]) => (
                <span key={k} className="portal-social-icon">{k[0].toUpperCase()}</span>
              ))}
            </div>
          )}
          <p className="portal-copyright">{(ftr.copyrightText || '').replace('{year}', new Date().getFullYear())}</p>
        </div>
      </div>

      {config.customCss && <style>{config.customCss}</style>}
    </div>
  );
}

// ─── Main Page Component ───
const PortalSettings = () => {
  const { data: companies = [] } = useGetCompaniesQuery();
  const [selectedCompanyId, setSelectedCompanyId] = useState('');
  const [previewDevice, setPreviewDevice] = useState('desktop');
  const [previewPage, setPreviewPage] = useState('home');

  const { data: existingConfig, isFetching } = useGetPortalConfigQuery(selectedCompanyId, { skip: !selectedCompanyId });
  const { data: layouts = [] } = useGetLayoutsQuery(selectedCompanyId ? { company: selectedCompanyId } : undefined, { skip: !selectedCompanyId });

  // Auto-select first company
  useEffect(() => {
    if (companies.length > 0 && !selectedCompanyId) {
      setSelectedCompanyId(companies[0]._id);
    }
  }, [companies, selectedCompanyId]);

  const config = useMemo(() => {
    if (existingConfig) return deepMerge(DEFAULT_CONFIG, existingConfig);
    return { ...DEFAULT_CONFIG };
  }, [existingConfig]);

  const previewWidths = { desktop: '100%', tablet: 768, mobile: 375 };
  const selectedCompany = companies.find((c) => c._id === selectedCompanyId);

  return (
    <div className="portal-settings-page">
      {/* Top toolbar */}
      <div className="ps-toolbar">
        <div className="ps-toolbar-left">
          <FiGlobe size={20} className="ps-toolbar-icon" />
          <h1 className="ps-toolbar-title">Customer Portal</h1>
          <div className="ps-company-dropdown">
            <select value={selectedCompanyId} onChange={(e) => setSelectedCompanyId(e.target.value)}>
              <option value="">Select Company</option>
              {companies.map((c) => (
                <option key={c._id} value={c._id}>{c.name}</option>
              ))}
            </select>
            <FiChevronDown size={14} />
          </div>
        </div>
        <div className="ps-toolbar-right">
          <div className="ps-device-btns">
            {[{ key: 'desktop', icon: FiMonitor, label: 'Desktop' }, { key: 'tablet', icon: FiTablet, label: 'Tablet' }, { key: 'mobile', icon: FiSmartphone, label: 'Mobile' }].map((d) => (
              <button key={d.key} className={previewDevice === d.key ? 'active' : ''} onClick={() => setPreviewDevice(d.key)} type="button" title={d.label}>
                <d.icon size={16} />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Page navigation tabs */}
      {selectedCompanyId && (
        <div className="ps-page-nav">
          {PORTAL_PAGES.map((page) => (
            <button
              key={page.key}
              className={`ps-page-nav-btn ${previewPage === page.key ? 'active' : ''}`}
              onClick={() => setPreviewPage(page.key)}
              type="button"
            >
              {page.label.replace(' Page', '')}
            </button>
          ))}
        </div>
      )}

      {/* Preview area */}
      <div className="ps-preview-area">
        {!selectedCompanyId ? (
          <div className="ps-empty-state">
            <FiGlobe size={48} />
            <h3>Select a company</h3>
            <p>Choose a company from the dropdown above to preview its customer portal</p>
          </div>
        ) : isFetching ? (
          <div className="ps-empty-state">
            <div className="spinner" />
            <p>Loading portal...</p>
          </div>
        ) : (
          <div className="ps-preview-viewport" style={{ width: previewWidths[previewDevice], maxWidth: '100%' }}>
            <PortalPreview config={config} layouts={layouts} previewPage={previewPage} />
          </div>
        )}
      </div>
    </div>
  );
};

export default PortalSettings;
