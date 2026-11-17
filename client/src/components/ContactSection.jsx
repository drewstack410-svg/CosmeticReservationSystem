import {
  Box,
  Container,
  Typography,
  Grid,
  Paper,
  Card,
  CardContent,
  Link,
} from '@mui/material';
import { Email, Phone, LocationOn, AccessTime } from '@mui/icons-material';
import PropTypes from 'prop-types';
import { useCompany } from '../contexts/CompanyProvider';
import { useLandingTheme } from '../hooks/useLandingTheme';
import { displayFont } from '../theme/landing';
import {
  sectionTitle,
  sectionSubtitle,
  gridSpacing,
  cardPaddingLg,
  iconBox,
} from '../theme/responsive';

function ContactItem({ icon: Icon, label, value, href, elegant, colors }) {
  const iconSx = elegant
    ? {
        borderRadius: '50%',
        border: '1px solid',
        borderColor: colors.divider,
        bgcolor: 'transparent',
        color: colors.roseGold,
      }
    : {
        borderRadius: 2,
        bgcolor: 'primary.light',
        color: 'primary.dark',
      };

  const content = (
    <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          ...iconBox.md,
          ...iconSx,
        }}
      >
        <Icon sx={{ fontSize: { xs: 20, md: 24 } }} />
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography
          variant="subtitle2"
          fontWeight={600}
          gutterBottom
          sx={{
            fontSize: { xs: '0.8125rem', sm: '0.875rem' },
            ...(elegant && { color: colors.charcoal, letterSpacing: '0.04em' }),
          }}
        >
          {label}
        </Typography>
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{
            lineHeight: 1.6,
            fontSize: { xs: '0.8125rem', sm: '0.875rem' },
            wordBreak: 'break-word',
            ...(elegant && { color: colors.muted }),
          }}
        >
          {value}
        </Typography>
      </Box>
    </Box>
  );

  if (href) {
    return (
      <Link
        href={href}
        target={href.startsWith('http') ? '_blank' : undefined}
        rel={href.startsWith('http') ? 'noopener noreferrer' : undefined}
        underline="none"
        sx={{
          display: 'block',
          borderRadius: elegant ? 0 : 2,
          transition: 'background-color 0.2s ease',
          '&:hover': { bgcolor: elegant ? colors.blush : 'action.hover' },
        }}
      >
        {content}
      </Link>
    );
  }

  return content;
}

ContactItem.propTypes = {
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
  const {
    colors,
    sectionEyebrow,
    sectionTitleElegant,
    sectionSubtitleElegant,
    elegantCard,
  } = landingTheme;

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
      href: company.directionsUrl,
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

  return (
    <Box
      id="contact"
      component="section"
      sx={{
        ...sectionSx,
        bgcolor: elegant ? colors.cream : 'background.paper',
        scrollMarginTop: sectionSx?.scrollMarginTop,
      }}
    >
      <Container maxWidth="lg">
        {elegant ? (
          <Box sx={{ textAlign: 'center', mb: { xs: 4, md: 6 } }}>
            <Typography component="span" data-aos="fade-up" sx={sectionEyebrow}>
              {company.landing?.contactSection?.eyebrow || 'Visit Us'}
            </Typography>
            <Box
              sx={{
                width: 56,
                height: '1px',
                bgcolor: colors.roseGold,
                mx: 'auto',
                mb: 2.5,
                opacity: 0.7,
              }}
            />
            <Typography component="h2" data-aos="fade-up" sx={sectionTitleElegant}>
              Contact Us
            </Typography>
            <Typography data-aos="fade-up" data-aos-delay="100" sx={{ ...sectionSubtitleElegant, mt: 2 }}>
              {subtitleCopy}
            </Typography>
          </Box>
        ) : (
          <>
            <Typography variant="h4" component="h2" data-aos="fade-up" sx={sectionTitle} gutterBottom>
              Contact Us
            </Typography>
            <Typography variant="body1" data-aos="fade-up" data-aos-delay="100" sx={sectionSubtitle}>
              {subtitleCopy}
            </Typography>
          </>
        )}

        <Grid container spacing={gridSpacing} alignItems="stretch">
          <Grid size={{ xs: 12, lg: 5 }}>
            <Card
              data-aos="fade-right"
              elevation={elegant ? 0 : 1}
              sx={{
                height: '100%',
                ...(elegant ? elegantCard : {}),
              }}
            >
              <CardContent sx={{ p: cardPaddingLg }}>
                <Typography
                  variant="h6"
                  fontWeight={600}
                  gutterBottom
                  sx={{
                    fontSize: { xs: '1.05rem', sm: '1.25rem' },
                    ...(elegant && {
                      fontFamily: displayFont,
                      fontWeight: 400,
                      fontSize: { xs: '1.35rem', sm: '1.5rem' },
                      color: colors.charcoal,
                    }),
                  }}
                >
                  Get in touch
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{
                    mb: 3,
                    fontSize: { xs: '0.8125rem', sm: '0.875rem' },
                    ...(elegant && { color: colors.muted, lineHeight: 1.75 }),
                  }}
                >
                  Our team is available during clinic hours. We look forward to hearing from you.
                </Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                  {contactItems.map((item) => (
                    <ContactItem key={item.label} {...item} elegant={elegant} colors={colors} />
                  ))}
                </Box>
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, lg: 7 }}>
            <Paper
              data-aos="fade-left"
              data-aos-delay="100"
              elevation={0}
              sx={{
                height: '100%',
                minHeight: { xs: 260, sm: 320, md: 420 },
                overflow: 'hidden',
                borderRadius: elegant ? 0 : 2,
                border: 1,
                borderColor: elegant ? colors.divider : 'divider',
              }}
            >
              <Box
                sx={{
                  px: { xs: 2, sm: 2.5 },
                  py: { xs: 1.5, sm: 2 },
                  borderBottom: 1,
                  borderColor: elegant ? colors.divider : 'divider',
                  bgcolor: elegant ? colors.warmWhite : 'background.default',
                }}
              >
                <Typography
                  variant="subtitle1"
                  fontWeight={600}
                  sx={{
                    fontSize: { xs: '0.95rem', sm: '1rem' },
                    ...(elegant && { fontFamily: displayFont, fontWeight: 400, color: colors.charcoal }),
                  }}
                >
                  Find our clinic
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{
                    fontSize: { xs: '0.8125rem', sm: '0.875rem' },
                    ...(elegant && { color: colors.muted }),
                  }}
                >
                  {company.address}, {company.city}
                </Typography>
              </Box>
              <Box
                component="iframe"
                title={`${company.companyName} clinic location`}
                src={company.mapEmbedUrl}
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
                sx={{
                  width: '100%',
                  height: { xs: 240, sm: 300, md: 'calc(100% - 73px)' },
                  minHeight: { xs: 240, sm: 280 },
                  border: 0,
                  display: 'block',
                }}
              />
            </Paper>
          </Grid>
        </Grid>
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
