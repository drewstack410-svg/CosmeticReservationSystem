import { useMemo } from 'react';
import {
  Box,
  Container,
  Typography,
  Link,
  IconButton,
  Divider,
} from '@mui/material';
import {
  Email,
  Phone,
  LocationOn,
  AccessTime,
} from '@mui/icons-material';
import { useNavigate, useLocation } from 'react-router-dom';
import Logo from '../Logo';
import { useCompany } from '../../contexts/CompanyProvider';
import { useLicense } from '../../contexts/LicenseContext';
import { useCapstone } from '../../config/capstone';
import { getPublicNavLinks } from '../../config/publicNavLinks';
import { navigateToPublicLink } from '../../utils/publicNavigation';
import { getCompanySocialLinks } from '../../utils/socialLinks';
import { palette } from '../../theme/colors';
import { useThemePaletteVersion } from '../../contexts/ThemePaletteProvider';
import { displayFont } from '../../theme/landing';

function FooterLink({ label, onClick, linkSx }) {
  return (
    <Link component="button" variant="body2" onClick={onClick} sx={linkSx}>
      {label}
    </Link>
  );
}

function ContactRow({ icon, text, accentColor, textColor }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.25 }}>
      <Box
        sx={{
          color: accentColor,
          display: 'flex',
          mt: 0.15,
          '& svg': { fontSize: 18 },
        }}
      >
        {icon}
      </Box>
      <Typography
        variant="body2"
        sx={{
          color: textColor,
          fontSize: { xs: '0.8125rem', sm: '0.875rem' },
          lineHeight: 1.65,
          wordBreak: 'break-word',
        }}
      >
        {text}
      </Typography>
    </Box>
  );
}

function Footer() {
  const navigate = useNavigate();
  const location = useLocation();
  const { company } = useCompany();
  const { licenseProfile, loading: licenseLoading } = useLicense();
  const { isCapstone, licensingEnabled } = useCapstone();
  const themePaletteVersion = useThemePaletteVersion();

  const linkSx = useMemo(
    () => ({
      color: palette.footerTextMuted,
      textDecoration: 'none',
      textAlign: 'left',
      cursor: 'pointer',
      fontSize: { xs: '0.8125rem', sm: '0.875rem' },
      letterSpacing: '0.03em',
      transition: 'color 0.25s ease',
      '&:hover': {
        color: palette.footerLinkHover,
      },
    }),
    [themePaletteVersion],
  );

  const sectionTitleSx = useMemo(
    () => ({
      fontFamily: displayFont,
      fontWeight: 400,
      fontSize: { xs: '1.15rem', sm: '1.25rem' },
      color: palette.footerHeading,
      mb: 2,
      letterSpacing: '0.04em',
    }),
    [themePaletteVersion],
  );

  const footerSx = useMemo(
    () => ({
      background: palette.footerBackground,
      color: palette.footerText,
      mt: 'auto',
      borderTop: '1px solid',
      borderColor: palette.footerBorder,
    }),
    [themePaletteVersion],
  );

  const companyLinks = getPublicNavLinks(licenseProfile, { licenseLoading, isCapstone, licensingEnabled });

  const legalLinks = [
    { label: 'Privacy Policy', path: '/privacy-policy' },
    { label: 'Terms of Service', path: '/terms-of-service' },
    { label: 'Cookie Policy', path: '/cookie-policy' },
  ];

  const bottomLinks = [
    { label: 'Privacy', path: '/privacy-policy' },
    { label: 'Terms', path: '/terms-of-service' },
    { label: 'Cookies', path: '/cookie-policy' },
  ];

  const handleLinkClick = (path) => {
    navigateToPublicLink(navigate, location, path);
  };

  const socialLinks = getCompanySocialLinks(company);

  const contactInfo = [
    { icon: <Email />, text: company.email },
    { icon: <Phone />, text: company.phone },
    { icon: <LocationOn />, text: `${company.address}, ${company.city}` },
    { icon: <AccessTime />, text: company.hours },
  ];

  return (
    <Box component="footer" sx={footerSx}>
      <Box
        sx={{
          height: 3,
          bgcolor: palette.footerIcon,
          opacity: 0.55,
        }}
      />

      <Container maxWidth="lg">
        <Box
          sx={{
            py: { xs: 5, sm: 6, md: 7 },
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr',
              md: '1.1fr 1fr 1fr',
            },
            gap: { xs: 4, md: 5 },
          }}
        >
          <Box>
            <Box sx={{ mb: 2.5, color: palette.footerText }}>
              <Logo variant="footer" sx={{ color: palette.footerText }} />
            </Box>
            <Typography
              variant="body2"
              sx={{
                color: palette.footerTextMuted,
                fontSize: { xs: '0.875rem', sm: '0.9375rem' },
                lineHeight: 1.8,
                maxWidth: 320,
                mb: 2.5,
              }}
            >
              {company.tagline}
            </Typography>

            {socialLinks.length > 0 && (
              <Box sx={{ display: 'flex', gap: 1 }}>
                {socialLinks.map((social) => {
                  const SocialIcon = social.Icon;
                  return (
                    <IconButton
                      key={social.key}
                      component="a"
                      href={social.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={social.label}
                      size="small"
                      sx={{
                        color: palette.footerTextMuted,
                        border: '1px solid',
                        borderColor: palette.footerBorder,
                        borderRadius: '50%',
                        width: 36,
                        height: 36,
                        transition: 'all 0.25s ease',
                        '&:hover': {
                          color: palette.footerLinkHover,
                          borderColor: palette.footerIcon,
                          bgcolor: `${palette.footerIcon}14`,
                        },
                      }}
                    >
                      <SocialIcon sx={{ fontSize: 17 }} />
                    </IconButton>
                  );
                })}
              </Box>
            )}
          </Box>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr 1fr', sm: '1fr 1fr' },
              gap: 3,
            }}
          >
            <Box>
              <Typography component="h3" sx={sectionTitleSx}>
                Explore
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
                {companyLinks.map((link) => (
                  <FooterLink
                    key={link.label}
                    label={link.label}
                    onClick={() => handleLinkClick(link.path)}
                    linkSx={linkSx}
                  />
                ))}
              </Box>
            </Box>

            <Box>
              <Typography component="h3" sx={sectionTitleSx}>
                Legal
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
                {legalLinks.map((link) => (
                  <FooterLink
                    key={link.label}
                    label={link.label}
                    onClick={() => handleLinkClick(link.path)}
                    linkSx={linkSx}
                  />
                ))}
              </Box>
            </Box>
          </Box>

          <Box>
            <Typography component="h3" sx={sectionTitleSx}>
              Visit Us
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.75 }}>
              {contactInfo.map((info) => (
                <ContactRow
                  key={info.text}
                  icon={info.icon}
                  text={info.text}
                  accentColor={palette.footerIcon}
                  textColor={palette.footerTextMuted}
                />
              ))}
            </Box>
          </Box>
        </Box>

        <Divider sx={{ borderColor: palette.footerBorder }} />

        <Box
          sx={{
            py: { xs: 2.5, sm: 3 },
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 2,
          }}
        >
          <Typography
            variant="body2"
            sx={{
              color: palette.footerTextMuted,
              fontSize: '0.8125rem',
              letterSpacing: '0.02em',
            }}
          >
            © {new Date().getFullYear()} {company.companyName}. All rights reserved.
          </Typography>
          <Box sx={{ display: 'flex', gap: 2.5, flexWrap: 'wrap', justifyContent: 'center' }}>
            {bottomLinks.map((link) => (
              <FooterLink
                key={link.label}
                label={link.label}
                onClick={() => handleLinkClick(link.path)}
                linkSx={linkSx}
              />
            ))}
          </Box>
        </Box>
      </Container>
    </Box>
  );
}

export default Footer;
