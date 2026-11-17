import { Box, Typography } from '@mui/material';
import PropTypes from 'prop-types';
import { useNavigate } from 'react-router-dom';
import { useCompany } from '../contexts/CompanyProvider';
import { brand } from '../theme/brand';
import { displayFont } from '../theme/landing';
import { logoSize, logoText } from '../theme/responsive';

const PLACEHOLDER_COMPANY_NAMES = new Set([
  'your app name',
  'app logo placeholder',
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
  return `${brand.name} logo`;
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

  const logoSrc = company.logoSrc || brand.logo.src;
  const logoAlt = resolveLogoAlt(company);
  const companyName = resolveCompanyName(company);
  const showWordmark = company.showWordmark ?? brand.showWordmark;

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
      <Box
        component="img"
        src={logoSrc}
        alt={logoAlt}
        sx={{
          ...size,
          display: 'block',
          flexShrink: 0,
        }}
      />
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
