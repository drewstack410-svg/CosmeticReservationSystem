import { createContext, useContext, useCallback, useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { fetchCompany } from '../services/companyApi';
import { defaultCompany } from '../theme/company';
import { brand } from '../theme/brand';
import { normalizeHero, normalizeAuthAds } from '../theme/hero';
import { normalizeLandingContent } from '../theme/landing';

function mergeSlideFields(profile) {
  return {
    hero: normalizeHero(profile.hero, profile.heroSlides),
    authAds: normalizeAuthAds(profile.authAds, profile),
  };
}

function sanitizeCompanyProfile(profile) {
  const merged = {
    ...defaultCompany,
    ...profile,
    ...mergeSlideFields(profile),
  };

  const name = merged.companyName?.trim();
  if (
    !name
    || name.toLowerCase() === 'your app name'
    || name.toLowerCase() === 'pose aesthetic clinic'
  ) {
    merged.companyName = brand.name;
  }

  const tagline = merged.tagline?.trim();
  if (!tagline || tagline.toLowerCase() === 'your tagline goes here.') {
    merged.tagline = brand.tagline;
  }

  const logoAlt = merged.logoAlt?.trim();
  if (
    !logoAlt
    || logoAlt.toLowerCase() === 'app logo placeholder'
    || logoAlt.toLowerCase().includes('pose aesthetic clinic')
    || logoAlt.toLowerCase().endsWith(' avatar')
  ) {
    merged.logoAlt = brand.logo.alt;
  }

  const logoSrc = merged.logoSrc?.trim();
  if (!logoSrc || logoSrc === '/logo.svg') {
    merged.logoSrc = brand.logo.src;
  }

  merged.landing = normalizeLandingContent(merged.landing, merged.companyName);

  return merged;
}

const CompanyContext = createContext({
  company: defaultCompany,
  loading: true,
  refreshCompany: async () => defaultCompany,
});

export function useCompany() {
  return useContext(CompanyContext);
}

export function CompanyProvider({ children }) {
  const [company, setCompany] = useState(() => sanitizeCompanyProfile({}));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const data = await fetchCompany();
        if (!cancelled && data?.profile) {
          setCompany(sanitizeCompanyProfile(data.profile));
        }
      } catch (error) {
        console.warn('Using default company profile:', error.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!company.logoSrc) return;
    const link = document.querySelector("link[rel='icon']");
    if (link) {
      link.href = company.logoSrc;
    }
  }, [company.logoSrc]);

  useEffect(() => {
    const name = company.companyName?.trim() || brand.name;
    document.title = name;
  }, [company.companyName]);

  const refreshCompany = useCallback(async () => {
    const data = await fetchCompany();
    if (data?.profile) {
      const merged = sanitizeCompanyProfile(data.profile);
      setCompany(merged);
      return merged;
    }
    setCompany(defaultCompany);
    return defaultCompany;
  }, []);

  const value = useMemo(
    () => ({ company, loading, refreshCompany }),
    [company, loading, refreshCompany],
  );

  return <CompanyContext.Provider value={value}>{children}</CompanyContext.Provider>;
}

CompanyProvider.propTypes = {
  children: PropTypes.node.isRequired,
};
