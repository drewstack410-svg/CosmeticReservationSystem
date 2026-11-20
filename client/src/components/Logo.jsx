import { Avatar, Box, Typography } from '@mui/material';
import PropTypes from 'prop-types';
import { useNavigate } from 'react-router-dom';
import { useCompany } from '../contexts/CompanyProvider';
import { brand } from '../theme/brand';
import { displayFont } from '../theme/landing';
import { logoSize, logoText } from '../theme/responsive';

const PLACEHOLDER_COMPANY_NAMES = new Set([
  'your app name',
  'app logo placeholder',
  'pose aesthetic clinic',
]);

function resolveCompanyName(company) {
  const name = company.companyName?.trim();
  if (name && !PLACEHOLDER_COMPANY_NAMES.has(name.toLowerCase())) {
    return name;
  }
  return brand.name;
}

function resolveLogoAlt(company) {
  const alt = company.logoAlt?.trim();
  if (alt && !PLACEHOLDER_COMPANY_NAMES.has(alt.toLowerCase())) {
    return alt;
  }
  return brand.logo.alt;
}

function resolveInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return 'C';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
}

const variantStyles = {
  nav: {
    fontFamily: displayFont,
    fontWeight: 400,
    letterSpacing: '0.06em',
    gap: { xs: 0.75, sm: 1 },
  },
  footer: {
    fontFamily: displayFont,
    fontWeight: 400,
    letterSpacing: '0.06em',
    gap: { xs: 1, md: 1.25 },
  },
  drawer: {
    fontFamily: displayFont,
    fontWeight: 400,
    letterSpacing: '0.06em',
    gap: 0.75,
  },
};

function Logo({ variant = 'nav', onClick, to = '/', sx }) {
  const navigate = useNavigate();
  const { company } = useCompany();
  const styles = variantStyles[variant] || variantStyles.nav;
  const size = logoSize[variant] || logoSize.nav;
  const textSize = logoText[variant] || logoText.nav;

  const logoSrc = String(company.logoSrc || brand.logo.src || '').trim();
  const logoAlt = resolveLogoAlt(company);
  const companyName = resolveCompanyName(company);
  const showWordmark = company.showWordmark ?? brand.showWordmark;
  const initials = resolveInitials(companyName);

  const handleClick = () => {
    if (onClick) {
      onClick();
      return;
    }
    if (to) {
      navigate(to);
    }
  };

  return (
    <Box
      onClick={handleClick}
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: styles.gap,
        cursor: onClick || to ? 'pointer' : 'default',
        color: 'inherit',
        maxWidth: '100%',
        ...sx,
      }}
    >
      {logoSrc ? (
        <Box
          component="img"
          src={logoSrc}
          alt={logoAlt}
          sx={{
            ...size,
            display: 'block',
            flexShrink: 0,
            borderRadius: '22%',
            objectFit: 'contain',
            bgcolor: 'transparent',
          }}
        />
      ) : (
        <Avatar
          alt={logoAlt}
          sx={{
            ...size,
            flexShrink: 0,
            bgcolor: 'primary.main',
            color: 'primary.contrastText',
            fontSize: {
              xs: variant === 'drawer' ? '1.75rem' : '0.85rem',
              sm: variant === 'drawer' ? '2rem' : '0.95rem',
              md: variant === 'drawer' ? '2.15rem' : '1rem',
            },
            fontWeight: 600,
          }}
        >
          {initials}
        </Avatar>
      )}
      {showWordmark && (
        <Typography
          component="span"
          sx={{
            fontFamily: styles.fontFamily,
            fontWeight: styles.fontWeight,
            letterSpacing: styles.letterSpacing,
            lineHeight: 1.1,
            color: 'inherit',
            ...textSize,
          }}
        >
          {companyName}
        </Typography>
      )}
    </Box>
  );
}

Logo.propTypes = {
  variant: PropTypes.oneOf(['nav', 'footer', 'drawer']),
  onClick: PropTypes.func,
  to: PropTypes.string,
  sx: PropTypes.object,
};

export default Logo;
