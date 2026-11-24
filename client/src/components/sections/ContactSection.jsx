import {
  Box,
  Container,
  Typography,
  Link,
} from '@mui/material';
import { Email, Phone, LocationOn, AccessTime, ArrowOutward } from '@mui/icons-material';
import PropTypes from 'prop-types';
import { useCompany } from '../../contexts/CompanyProvider';
import { useLandingTheme } from '../../hooks/useLandingTheme';
import { displayFont } from '../../theme/landing';
import {
  sectionTitle,
  sectionSubtitle,
} from '../../theme/responsive';

function ContactRow({ icon: Icon, label, value, href, elegant, colors }) {
  const content = (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: 'auto 1fr auto',
        gap: 2,
        alignItems: 'center',
        py: elegant ? 2.25 : 1.5,
        borderBottom: elegant ? `1px solid ${colors.divider}` : 'none',
        transition: 'padding-left 0.25s ease, color 0.25s ease',
        ...(elegant && {
          '&:hover': {
            pl: 1,
          },
        }),
      }}
    >
      <Box
        sx={{
          width: 42,
          height: 42,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: elegant ? '50%' : 2,
          border: elegant ? `1px solid ${colors.divider}` : 'none',
          bgcolor: elegant ? 'transparent' : 'primary.light',
          color: elegant ? colors.roseGold : 'primary.dark',
        }}
      >
        <Icon sx={{ fontSize: 20 }} />
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography
          sx={{
            fontSize: '0.68rem',
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
            fontWeight: 600,
            color: elegant ? colors.muted : 'text.secondary',
            mb: 0.35,
          }}
        >
          {label}
        </Typography>
        <Typography
          sx={{
            fontSize: { xs: '0.95rem', sm: '1.02rem' },
            lineHeight: 1.5,
            color: elegant ? colors.charcoal : 'text.primary',
            wordBreak: 'break-word',
          }}
        >
          {value}
        </Typography>
      </Box>
      {href ? (
        <ArrowOutward
          sx={{
            fontSize: 18,
            color: elegant ? colors.roseGold : 'primary.main',
            opacity: 0.85,
          }}
        />
      ) : (
        <Box sx={{ width: 18 }} />
      )}
    </Box>
  );

  if (href) {
    return (
      <Link
        href={href}
        target={href.startsWith('http') ? '_blank' : undefined}
        rel={href.startsWith('http') ? 'noopener noreferrer' : undefined}
        underline="none"
        color="inherit"
      >
        {content}
      </Link>
    );
  }

  return content;
}

ContactRow.propTypes = {
  icon: PropTypes.elementType.isRequired,
  label: PropTypes.string.isRequired,
  value: PropTypes.string.isRequired,
  href: PropTypes.string,
  elegant: PropTypes.bool,
  colors: PropTypes.object,
};

function ContactSection({ sectionSx, elegant = false }) {
  const { company } = useCompany();
  const landingTheme = useLandingTheme();
  const { colors } = landingTheme;

  const contactItems = [
    {
      icon: Email,
      label: 'Email',
      value: company.email,
      href: `mailto:${company.email}`,
    },
    {
      icon: Phone,
      label: 'Phone',
      value: company.phone,
      href: company.phone ? `tel:${company.phone.replace(/\D/g, '')}` : undefined,
    },
    {
      icon: LocationOn,
      label: 'Clinic',
      value: `${company.address}, ${company.city}`,
      href: company.directionsUrl || undefined,
    },
    {
      icon: AccessTime,
      label: 'Hours',
      value: company.hours,
    },
  ];

  const subtitleCopy = elegant
    ? (company.landing?.contactSection?.subtitle
      || 'We would be delighted to welcome you. Reach out to schedule a consultation or learn more about our treatments.')
    : 'Questions about our services? Visit us, call, or send a message — we\'re here to help.';

  if (!elegant) {
    return (
      <Box
        id="contact"
        component="section"
        sx={{
          ...sectionSx,
          bgcolor: 'background.paper',
          scrollMarginTop: sectionSx?.scrollMarginTop,
        }}
      >
        <Container maxWidth="lg">
          <Typography variant="h4" component="h2" data-aos="fade-up" sx={sectionTitle} gutterBottom>
            Contact Us
          </Typography>
          <Typography variant="body1" data-aos="fade-up" data-aos-delay="100" sx={sectionSubtitle}>
            {subtitleCopy}
          </Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, maxWidth: 560 }}>
            {contactItems.map((item) => (
              <ContactRow key={item.label} {...item} elegant={false} colors={colors} />
            ))}
          </Box>
        </Container>
      </Box>
    );
  }

  return (
    <Box
      id="contact"
      component="section"
      sx={{
        ...sectionSx,
        bgcolor: colors.warmWhite,
        scrollMarginTop: sectionSx?.scrollMarginTop,
      }}
    >
      <Container maxWidth="lg">
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', lg: '0.9fr 1.1fr' },
            gap: { xs: 4, lg: 6 },
            alignItems: 'stretch',
          }}
        >
          <Box>
            <Typography
              component="span"
              data-aos="fade-up"
              sx={{
                display: 'block',
                fontFamily: displayFont,
                fontSize: { xs: '2.75rem', md: '3.5rem' },
                lineHeight: 0.9,
                color: colors.roseGold,
                letterSpacing: '-0.04em',
                mb: 1.5,
              }}
            >
              04
            </Typography>
            <Typography
              component="span"
              data-aos="fade-up"
              data-aos-delay="40"
              sx={{
                display: 'block',
                letterSpacing: '0.28em',
                textTransform: 'uppercase',
                fontSize: '0.68rem',
                fontWeight: 600,
                color: colors.roseGold,
                mb: 1.25,
              }}
            >
              {company.landing?.contactSection?.eyebrow || 'Visit Us'}
            </Typography>
            <Typography
              component="h2"
              data-aos="fade-up"
              data-aos-delay="80"
              sx={{
                fontFamily: displayFont,
                fontWeight: 400,
                fontSize: { xs: '2.15rem', sm: '2.6rem', md: '3rem' },
                lineHeight: 1.05,
                color: colors.charcoal,
                letterSpacing: '-0.02em',
                mb: 2,
              }}
            >
              Contact Us
            </Typography>
            <Typography
              data-aos="fade-up"
              data-aos-delay="120"
              sx={{
                color: colors.muted,
                fontSize: { xs: '0.95rem', sm: '1.05rem' },
                lineHeight: 1.75,
                mb: { xs: 3, md: 4 },
                maxWidth: 420,
              }}
            >
              {subtitleCopy}
            </Typography>

            <Box data-aos="fade-up" data-aos-delay="160">
              {contactItems.map((item) => (
                <ContactRow key={item.label} {...item} elegant colors={colors} />
              ))}
            </Box>
          </Box>

          <Box
            data-aos="fade-left"
            data-aos-delay="100"
            sx={{
              position: 'relative',
              minHeight: { xs: 300, md: 480 },
              bgcolor: colors.blush,
              overflow: 'hidden',
            }}
          >
            <Box
              sx={{
                position: 'absolute',
                top: 20,
                left: 20,
                zIndex: 1,
                px: 1.75,
                py: 1,
                bgcolor: `${colors.warmWhite}ee`,
                backdropFilter: 'blur(8px)',
                maxWidth: '70%',
              }}
            >
              <Typography
                sx={{
                  fontFamily: displayFont,
                  fontSize: '1.05rem',
                  color: colors.charcoal,
                  lineHeight: 1.2,
                }}
              >
                Find our clinic
              </Typography>
              <Typography sx={{ mt: 0.5, color: colors.muted, fontSize: '0.8rem', lineHeight: 1.5 }}>
                {company.address}, {company.city}
              </Typography>
            </Box>
            {company.mapEmbedUrl ? (
              <Box
                component="iframe"
                title={`${company.companyName} clinic location`}
                src={company.mapEmbedUrl}
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
                sx={{
                  width: '100%',
                  height: '100%',
                  minHeight: { xs: 300, md: 480 },
                  border: 0,
                  display: 'block',
                  filter: 'grayscale(0.2) contrast(1.05)',
                }}
              />
            ) : (
              <Box
                sx={{
                  height: '100%',
                  minHeight: { xs: 300, md: 480 },
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  px: 3,
                  textAlign: 'center',
                }}
              >
                <Typography sx={{ color: colors.muted, maxWidth: 280 }}>
                  Add a map embed URL in Theme settings to show your clinic location here.
                </Typography>
              </Box>
            )}
          </Box>
        </Box>
      </Container>
    </Box>
  );
}

ContactSection.propTypes = {
  sectionSx: PropTypes.object,
  elegant: PropTypes.bool,
};

ContactSection.defaultProps = {
  sectionSx: {},
  elegant: false,
};

export default ContactSection;
