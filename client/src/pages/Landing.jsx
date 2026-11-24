import { useEffect, useState } from 'react';
import AOS from 'aos';
import 'aos/dist/aos.css';
import {
  Box,
  Container,
  Typography,
  Grid,
  Button,
  Avatar,
} from '@mui/material';
import {
  Spa,
  FaceRetouchingNatural,
  AutoAwesome,
  SelfImprovement,
  ArrowOutward,
} from '@mui/icons-material';
import { useLocation, useNavigate } from 'react-router-dom';
import AuthNavbar from '../components/navigation/AuthNavbar';
import HeroSlider from '../components/sliders/HeroSlider';
import ServicesCarousel from '../components/carousels/ServicesCarousel';
import ServicesCarouselSkeleton from '../components/skeletons/ServicesCarouselSkeleton';
import ServiceDetailDialog from '../components/dialogs/ServiceDetailDialog';
import ServiceLandingCard from '../components/cards/ServiceLandingCard';
import Footer from '../components/navigation/Footer';
import OurStoryDialog from '../components/dialogs/OurStoryDialog';
import RichTextContent from '../components/RichTextContent';
import ContactSection from '../components/sections/ContactSection';
import ReviewsSection from '../components/sections/ReviewsSection';
import { useCompany } from '../contexts/CompanyProvider';
import { useAuth } from '../contexts/AuthContext';
import { useLandingTheme } from '../hooks/useLandingTheme';
import { fetchLandingTeam } from '../api/users';
import { fetchServices } from '../api/services';
import { fetchPublicReviews } from '../api/appointments';
import { getStoryPreview } from '../theme/company';
import { displayFont } from '../theme/landing';
import {
  section,
  cardPaddingLg,
  avatarSize,
} from '../theme/responsive';

const SERVICE_ICONS = [Spa, FaceRetouchingNatural, AutoAwesome, SelfImprovement];

function SectionRail({ index, eyebrow, title, subtitle, align = 'start', theme, invert = false }) {
  const { colors } = theme;
  const textColor = invert ? colors.onInk : colors.charcoal;
  const muted = invert ? colors.onInkMuted : colors.muted;
  const accent = invert ? colors.accentLight || colors.roseGoldLight : colors.roseGold;

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: '88px 1fr' },
        gap: { xs: 1.5, md: 3 },
        alignItems: 'start',
        textAlign: align,
        mb: { xs: 4, md: 5 },
      }}
    >
      <Typography
        component="span"
        data-aos="fade-up"
        sx={{
          fontFamily: displayFont,
          fontSize: { xs: '2.75rem', md: '3.5rem' },
          lineHeight: 0.9,
          color: accent,
          opacity: 0.9,
          letterSpacing: '-0.04em',
        }}
      >
        {index}
      </Typography>
      <Box>
        <Typography
          component="span"
          data-aos="fade-up"
          data-aos-delay="40"
          sx={{
            display: 'inline-block',
            letterSpacing: '0.28em',
            textTransform: 'uppercase',
            fontSize: '0.68rem',
            fontWeight: 600,
            color: accent,
            mb: 1.25,
          }}
        >
          {eyebrow}
        </Typography>
        <Typography
          component="h2"
          data-aos="fade-up"
          data-aos-delay="80"
          sx={{
            fontFamily: displayFont,
            fontWeight: 400,
            fontSize: { xs: '2.15rem', sm: '2.6rem', md: '3.1rem' },
            lineHeight: 1.05,
            color: textColor,
            letterSpacing: '-0.02em',
            maxWidth: 640,
          }}
        >
          {title}
        </Typography>
        {subtitle ? (
          <Typography
            data-aos="fade-up"
            data-aos-delay="120"
            sx={{
              mt: 2,
              color: muted,
              fontSize: { xs: '0.95rem', sm: '1.05rem' },
              lineHeight: 1.75,
              maxWidth: 520,
            }}
          >
            {subtitle}
          </Typography>
        ) : null}
      </Box>
    </Box>
  );
}

function Landing() {
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { company } = useCompany();
  const landingTheme = useLandingTheme();
  const { colors, elegantCard } = landingTheme;
  const landing = company.landing;
  const [storyOpen, setStoryOpen] = useState(false);
  const [teamMembers, setTeamMembers] = useState([]);
  const [activeServices, setActiveServices] = useState([]);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [reviews, setReviews] = useState([]);
  const [selectedService, setSelectedService] = useState(null);

  useEffect(() => {
    AOS.init({
      duration: 900,
      easing: 'ease-out-cubic',
      once: true,
      offset: 56,
    });
  }, []);

  useEffect(() => {
    let cancelled = false;

    fetchLandingTeam()
      .then((members) => {
        if (!cancelled) {
          setTeamMembers(Array.isArray(members) ? members : []);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setTeamMembers([]);
        }
      });

    fetchPublicReviews({ limit: 12 })
      .then((items) => {
        if (!cancelled) {
          setReviews(Array.isArray(items) ? items : []);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setReviews([]);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    fetchServices()
      .then((services) => {
        if (!cancelled) {
          setActiveServices(Array.isArray(services) ? services : []);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setActiveServices([]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setServicesLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!servicesLoading) {
      AOS.refresh();
    }
  }, [servicesLoading, activeServices]);

  useEffect(() => {
    if (!location.hash) return;
    const id = location.hash.replace('#', '');
    const timer = setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      AOS.refresh();
    }, 100);
    return () => clearTimeout(timer);
  }, [location]);

  const scrollToContact = () => {
    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleAvailNow = () => {
    setSelectedService(null);

    if (!currentUser) {
      navigate('/login', { state: { from: { pathname: '/' } } });
      return;
    }

    scrollToContact();
  };

  return (
    <Box sx={{ bgcolor: colors.cream, overflow: 'hidden', width: '100%' }}>
      <AuthNavbar overlay />
      <HeroSlider hero={company.hero} legacySlides={company.heroSlides} />

      {/* 01 — Services: sticky intro rail + carousel */}
      <Box
        id="services"
        component="section"
        sx={{
          py: { xs: 7, md: 11 },
          bgcolor: colors.cream,
          scrollMarginTop: section.scrollMarginTop,
          borderBottom: `1px solid ${colors.divider}`,
        }}
      >
        <Container maxWidth="lg">
          <Grid container spacing={{ xs: 4, md: 6 }} alignItems="start">
            <Grid size={{ xs: 12, md: 4 }}>
              <Box
                sx={{
                  position: { md: 'sticky' },
                  top: { md: 112 },
                }}
              >
                <SectionRail
                  theme={landingTheme}
                  index="01"
                  eyebrow={landing.servicesSection.eyebrow}
                  title={landing.servicesSection.title}
                  subtitle={landing.servicesSection.subtitle}
                />
              </Box>
            </Grid>
            <Grid size={{ xs: 12, md: 8 }}>
              {servicesLoading && <ServicesCarouselSkeleton />}
              {!servicesLoading && activeServices.length === 0 && (
                <Typography variant="body2" sx={{ color: colors.muted, py: 2 }}>
                  No active services at the moment.
                </Typography>
              )}
              {!servicesLoading && activeServices.length > 0 && (
                <Box
                  data-aos="fade-left"
                  sx={{
                    mr: { md: -3, lg: -6 },
                    pl: { xs: 0, md: 1 },
                  }}
                >
                  <ServicesCarousel colors={colors}>
                    {activeServices.map((service, index) => {
                      const Icon = SERVICE_ICONS[index % SERVICE_ICONS.length];
                      return (
                        <ServiceLandingCard
                          key={service.id || service.name}
                          service={service}
                          icon={Icon}
                          colors={colors}
                          elegantCard={elegantCard}
                          cardPaddingLg={cardPaddingLg}
                          onOpen={setSelectedService}
                          onAvailNow={handleAvailNow}
                        />
                      );
                    })}
                  </ServicesCarousel>
                </Box>
              )}
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* 02 — About: overlapping story stage + mission ledger */}
      <Box
        id="about"
        component="section"
        sx={{
          py: { xs: 7, md: 11 },
          bgcolor: colors.warmWhite,
          scrollMarginTop: section.scrollMarginTop,
          position: 'relative',
        }}
      >
        <Box
          aria-hidden
          sx={{
            position: 'absolute',
            inset: 0,
            background: `radial-gradient(ellipse 70% 50% at 100% 0%, ${colors.roseGold}14 0%, transparent 55%)`,
            pointerEvents: 'none',
          }}
        />
        <Container maxWidth="lg" sx={{ position: 'relative' }}>
          <SectionRail
            theme={landingTheme}
            index="02"
            eyebrow={landing.aboutSection.eyebrow}
            title={landing.aboutSection.title}
            subtitle={landing.aboutSection.subtitle}
          />

          <Grid container spacing={{ xs: 3, md: 4, lg: 5 }} alignItems="start">
            <Grid size={{ xs: 12, md: 5, lg: 4 }}>
              <Box data-aos="fade-up" sx={{ position: 'relative', maxWidth: { md: 360 } }}>
                <Box
                  component="img"
                  src={landing.storyImage}
                  alt={`${company.companyName} treatment room`}
                  sx={{
                    width: '100%',
                    height: { xs: 220, sm: 260, md: 300 },
                    objectFit: 'cover',
                    objectPosition: 'center top',
                    display: 'block',
                    filter: 'saturate(0.92)',
                  }}
                />
                <Box
                  data-aos="fade-up"
                  data-aos-delay="120"
                  sx={{
                    mt: { xs: -4, md: -5 },
                    ml: { xs: 1.5, md: 2 },
                    mr: { xs: 1.5, md: 0 },
                    p: { xs: 2, md: 2.5 },
                    bgcolor: colors.ink,
                    color: colors.onInk,
                    boxShadow: `0 20px 44px ${colors.charcoal}2e`,
                  }}
                >
                  <Typography
                    sx={{
                      fontFamily: displayFont,
                      fontSize: { xs: '1.35rem', md: '1.5rem' },
                      mb: 1,
                      color: colors.onInkHeading,
                    }}
                  >
                    Our Story
                  </Typography>
                  <Typography
                    sx={{
                      color: colors.onInkMuted,
                      fontSize: { xs: '0.85rem', sm: '0.9rem' },
                      lineHeight: 1.7,
                      mb: 2,
                    }}
                  >
                    {getStoryPreview(company.ourStory, 180)}
                  </Typography>
                  <Button
                    onClick={() => setStoryOpen(true)}
                    endIcon={<ArrowOutward sx={{ fontSize: 16 }} />}
                    sx={{
                      color: colors.roseGoldLight,
                      px: 0,
                      minWidth: 0,
                      letterSpacing: '0.12em',
                      textTransform: 'uppercase',
                      fontSize: '0.7rem',
                      fontWeight: 600,
                      '&:hover': {
                        bgcolor: 'transparent',
                        color: colors.onInk,
                      },
                    }}
                  >
                    Read the full story
                  </Button>
                </Box>
              </Box>
            </Grid>

            <Grid size={{ xs: 12, md: 7, lg: 8 }}>
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  pl: { md: 2, lg: 4 },
                  borderLeft: { md: `1px solid ${colors.divider}` },
                }}
              >
                {[
                  { label: 'Mission', content: company.mission },
                  { label: 'Vision', content: company.vision },
                ].map((block, index) => (
                  <Box
                    key={block.label}
                    data-aos="fade-left"
                    data-aos-delay={100 + index * 100}
                    sx={{
                      py: { xs: 2.5, md: 3 },
                      borderTop: index === 0 ? 'none' : `1px solid ${colors.divider}`,
                    }}
                  >
                    <Typography
                      sx={{
                        letterSpacing: '0.22em',
                        textTransform: 'uppercase',
                        fontSize: '0.68rem',
                        fontWeight: 600,
                        color: colors.roseGold,
                        mb: 1.25,
                      }}
                    >
                      0{index + 1} · {block.label}
                    </Typography>
                    <RichTextContent
                      html={block.content}
                      sx={{
                        color: colors.muted,
                        fontFamily: displayFont,
                        fontSize: { xs: '1.05rem', sm: '1.15rem' },
                        lineHeight: 1.75,
                        '& p': { mb: 1.25 },
                        '& p:first-of-type': {
                          fontSize: { xs: '1.25rem', sm: '1.4rem' },
                          color: colors.charcoal,
                          fontWeight: 500,
                          letterSpacing: '-0.01em',
                        },
                      }}
                    />
                  </Box>
                ))}
              </Box>
            </Grid>
          </Grid>

          {teamMembers.length > 0 && (
            <Box sx={{ mt: { xs: 10, md: 14 } }}>
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: { xs: 'column', md: 'row' },
                  justifyContent: 'space-between',
                  alignItems: { md: 'end' },
                  gap: 2,
                  mb: { xs: 3, md: 4 },
                }}
              >
                <Box>
                  <Typography
                    component="span"
                    sx={{
                      display: 'block',
                      letterSpacing: '0.28em',
                      textTransform: 'uppercase',
                      fontSize: '0.68rem',
                      fontWeight: 600,
                      color: colors.roseGold,
                      mb: 1,
                    }}
                  >
                    {landing.teamSection.eyebrow}
                  </Typography>
                  <Typography
                    component="h3"
                    sx={{
                      fontFamily: displayFont,
                      fontSize: { xs: '1.9rem', md: '2.4rem' },
                      color: colors.charcoal,
                      letterSpacing: '-0.02em',
                    }}
                  >
                    {landing.teamSection.title}
                  </Typography>
                </Box>
                {landing.teamSection.subtitle ? (
                  <Typography
                    sx={{
                      color: colors.muted,
                      maxWidth: 360,
                      fontSize: '0.95rem',
                      lineHeight: 1.7,
                    }}
                  >
                    {landing.teamSection.subtitle}
                  </Typography>
                ) : null}
              </Box>

              <Box
                sx={{
                  display: 'flex',
                  gap: { xs: 2.5, md: 3 },
                  overflowX: 'auto',
                  pb: 2,
                  mx: { xs: -2, sm: 0 },
                  px: { xs: 2, sm: 0 },
                  scrollSnapType: 'x mandatory',
                  '&::-webkit-scrollbar': { height: 6 },
                  '&::-webkit-scrollbar-thumb': {
                    bgcolor: colors.roseGold,
                    borderRadius: 999,
                  },
                }}
              >
                {teamMembers.map((member, index) => (
                  <Box
                    key={member.id || member.name}
                    data-aos="fade-up"
                    data-aos-delay={80 + index * 60}
                    sx={{
                      flex: '0 0 auto',
                      width: { xs: 220, sm: 240 },
                      scrollSnapAlign: 'start',
                    }}
                  >
                    <Avatar
                      src={member.photoURL || undefined}
                      alt={member.name}
                      sx={{
                        ...avatarSize.team,
                        width: { xs: 220, sm: 240 },
                        height: { xs: 260, sm: 280 },
                        borderRadius: 0,
                        mb: 2,
                        bgcolor: colors.blush,
                        color: colors.roseGold,
                        fontSize: '2.5rem',
                        fontFamily: displayFont,
                      }}
                    >
                      {member.name?.charAt(0)?.toUpperCase() || '?'}
                    </Avatar>
                    <Typography
                      sx={{
                        fontFamily: displayFont,
                        fontSize: '1.35rem',
                        color: colors.charcoal,
                        lineHeight: 1.2,
                      }}
                    >
                      {member.name}
                    </Typography>
                    <Typography
                      sx={{
                        mt: 0.75,
                        color: colors.roseGold,
                        fontWeight: 600,
                        letterSpacing: '0.14em',
                        textTransform: 'uppercase',
                        fontSize: '0.68rem',
                      }}
                    >
                      {member.role}
                    </Typography>
                    {member.description ? (
                      <Typography
                        sx={{
                          mt: 1.25,
                          color: colors.muted,
                          fontSize: '0.85rem',
                          lineHeight: 1.65,
                        }}
                      >
                        {member.description}
                      </Typography>
                    ) : null}
                  </Box>
                ))}
              </Box>
            </Box>
          )}
        </Container>
      </Box>

      <ReviewsSection
        reviews={reviews}
        colors={colors}
        sectionSx={{
          py: { xs: 7, md: 11 },
          scrollMarginTop: section.scrollMarginTop,
        }}
        header={(
          <SectionRail
            theme={landingTheme}
            index="03"
            eyebrow={landing.reviewsSection?.eyebrow || 'Client Stories'}
            title={landing.reviewsSection?.title || 'Ratings & Reviews'}
            subtitle={
              landing.reviewsSection?.subtitle
              || 'Real feedback from clients after their treatments.'
            }
          />
        )}
      />

      {/* CTA — split ink band */}
      <Box
        component="section"
        sx={{
          position: 'relative',
          bgcolor: colors.ink,
          color: colors.onInk,
          overflow: 'hidden',
          borderTop: `1px solid ${colors.borderOnInk || `${colors.onInk}22`}`,
        }}
      >
        <Box
          aria-hidden
          sx={{
            position: 'absolute',
            width: 420,
            height: 420,
            borderRadius: '50%',
            right: { xs: -160, md: -80 },
            top: { xs: -180, md: -120 },
            background: `radial-gradient(circle, ${colors.roseGold}55 0%, transparent 70%)`,
            filter: 'blur(8px)',
            pointerEvents: 'none',
          }}
        />
        <Container maxWidth="lg" sx={{ position: 'relative' }}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '1.4fr 0.8fr' },
              gap: { xs: 3.5, md: 6 },
              alignItems: 'center',
              py: { xs: 7, md: 10 },
            }}
          >
            <Box>
              <Typography
                data-aos="fade-up"
                sx={{
                  fontFamily: displayFont,
                  fontSize: { xs: '2.4rem', sm: '3rem', md: '3.6rem' },
                  lineHeight: 1.05,
                  letterSpacing: '-0.03em',
                  color: colors.onInkHeading,
                  maxWidth: 640,
                }}
              >
                {landing.ctaSection.title}
              </Typography>
              <Typography
                data-aos="fade-up"
                data-aos-delay="80"
                sx={{
                  mt: 2.5,
                  color: colors.onInkMuted,
                  fontSize: { xs: '0.98rem', sm: '1.08rem' },
                  lineHeight: 1.75,
                  maxWidth: 480,
                }}
              >
                {landing.ctaSection.subtitle}
              </Typography>
            </Box>
            <Box
              data-aos="fade-left"
              data-aos-delay="120"
              sx={{
                display: 'flex',
                justifyContent: { xs: 'flex-start', md: 'flex-end' },
              }}
            >
              <Button
                variant="contained"
                disableElevation
                size="large"
                onClick={scrollToContact}
                endIcon={<ArrowOutward />}
                sx={{
                  backgroundImage: `linear-gradient(135deg, ${colors.accent || colors.roseGold} 0%, ${colors.roseGoldLight} 100%) !important`,
                  backgroundColor: `${colors.roseGold} !important`,
                  color: `${colors.onInk} !important`,
                  borderRadius: 999,
                  px: 3.5,
                  py: 1.55,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  boxShadow: 'none !important',
                  '&:hover': {
                    filter: 'brightness(1.08)',
                    boxShadow: `0 16px 40px ${colors.roseGold}55 !important`,
                  },
                }}
              >
                {landing.ctaSection.buttonLabel}
              </Button>
            </Box>
          </Box>
        </Container>
      </Box>

      <ContactSection
        sectionSx={{
          py: { xs: 7, md: 11 },
          scrollMarginTop: section.scrollMarginTop,
        }}
        elegant
      />

      <Footer />
      <OurStoryDialog open={storyOpen} onClose={() => setStoryOpen(false)} />
      <ServiceDetailDialog
        open={Boolean(selectedService)}
        service={selectedService}
        colors={colors}
        onClose={() => setSelectedService(null)}
        onAvailNow={handleAvailNow}
      />
    </Box>
  );
}

export default Landing;
