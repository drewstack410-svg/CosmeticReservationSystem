import { useEffect, useState } from 'react';
import AOS from 'aos';
import 'aos/dist/aos.css';
import {
  Box,
  Container,
  Typography,
  Grid,
  Card,
  CardContent,
  Paper,
  Button,
  Avatar,
  Divider,
} from '@mui/material';
import {
  Spa,
  FaceRetouchingNatural,
  AutoAwesome,
  SelfImprovement,
} from '@mui/icons-material';
import { useLocation, useNavigate } from 'react-router-dom';
import AuthNavbar from '../components/AuthNavbar';
import HeroSlider from '../components/HeroSlider';
import ServicesCarousel from '../components/ServicesCarousel';
import ServicesCarouselSkeleton from '../components/services/ServicesCarouselSkeleton';
import ServiceDetailDialog from '../components/services/ServiceDetailDialog';
import ServiceLandingCard from '../components/services/ServiceLandingCard';
import Footer from '../components/Footer';
import OurStoryDialog from '../components/OurStoryDialog';
import RichTextContent from '../components/RichTextContent';
import ContactSection from '../components/ContactSection';
import ReviewsSection from '../components/ReviewsSection';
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
  gridSpacing,
  cardPadding,
  cardPaddingLg,
  avatarSize,
} from '../theme/responsive';

const SERVICE_ICONS = [Spa, FaceRetouchingNatural, AutoAwesome, SelfImprovement];

const sectionSx = {
  ...section,
};

function SectionHeader({ eyebrow, title, subtitle, id, theme }) {
  const { colors, sectionEyebrow, sectionTitleElegant, sectionSubtitleElegant } = theme;

  return (
    <Box id={id} sx={{ textAlign: 'center', mb: { xs: 4, md: 6 }, scrollMarginTop: section.scrollMarginTop }}>
      <Typography component="span" sx={sectionEyebrow}>
        {eyebrow}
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
      <Typography component="h2" sx={sectionTitleElegant}>
        {title}
      </Typography>
      {subtitle && (
        <Typography sx={{ ...sectionSubtitleElegant, mt: 2, mb: 0 }}>
          {subtitle}
        </Typography>
      )}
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
      duration: 800,
      easing: 'ease-out-cubic',
      once: true,
      offset: 48,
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

      <Box
        id="services"
        component="section"
        sx={{ ...sectionSx, bgcolor: colors.cream, scrollMarginTop: section.scrollMarginTop }}
      >
        <Container maxWidth="lg">
          <SectionHeader
            theme={landingTheme}
            eyebrow={landing.servicesSection.eyebrow}
            title={landing.servicesSection.title}
            subtitle={landing.servicesSection.subtitle}
          />

          {servicesLoading && <ServicesCarouselSkeleton />}
          {!servicesLoading && activeServices.length === 0 && (
            <Typography variant="body2" sx={{ textAlign: 'center', color: colors.muted, py: 2 }}>
              No active services at the moment.
            </Typography>
          )}
          {!servicesLoading && activeServices.length > 0 && (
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
          )}
        </Container>
      </Box>

      <Box
        id="about"
        component="section"
        sx={{ ...sectionSx, bgcolor: colors.warmWhite, scrollMarginTop: section.scrollMarginTop }}
      >
        <Container maxWidth="lg">
          <SectionHeader
            theme={landingTheme}
            eyebrow={landing.aboutSection.eyebrow}
            title={landing.aboutSection.title}
            subtitle={landing.aboutSection.subtitle}
          />

          <Grid container spacing={gridSpacing} alignItems="stretch">
            <Grid size={{ xs: 12, lg: 7 }}>
              <Paper
                data-aos="fade-right"
                elevation={0}
                sx={{
                  overflow: 'hidden',
                  height: '100%',
                  borderRadius: 0,
                  border: '1px solid',
                  borderColor: colors.divider,
                  bgcolor: colors.warmWhite,
                }}
              >
                <Box
                  component="img"
                  src={landing.storyImage}
                  alt={`${company.companyName} treatment room`}
                  sx={{
                    width: '100%',
                    height: { xs: 220, sm: 300, md: 360 },
                    objectFit: 'cover',
                    display: 'block',
                  }}
                />
                <Box sx={{ p: cardPaddingLg }}>
                  <Typography
                    sx={{
                      fontFamily: displayFont,
                      fontSize: { xs: '1.5rem', md: '1.75rem' },
                      color: colors.charcoal,
                      mb: 2,
                    }}
                  >
                    Our Story
                  </Typography>
                  <Typography
                    variant="body1"
                    sx={{
                      color: colors.muted,
                      fontSize: { xs: '0.9375rem', sm: '1rem' },
                      lineHeight: 1.85,
                      mb: 3,
                    }}
                  >
                    {getStoryPreview(company.ourStory, 280)}
                  </Typography>
                  <Button
                    variant="outlined"
                    onClick={() => setStoryOpen(true)}
                    sx={{
                      borderColor: colors.roseGold,
                      color: colors.charcoal,
                      borderRadius: 0,
                      px: 3,
                      py: 1.1,
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                      fontSize: '0.75rem',
                      fontWeight: 500,
                      '&:hover': {
                        borderColor: colors.roseGold,
                        bgcolor: colors.blush,
                      },
                    }}
                  >
                    Read More
                  </Button>
                </Box>
              </Paper>
            </Grid>

            <Grid size={{ xs: 12, lg: 5 }}>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: { xs: 2, md: 3 }, height: '100%' }}>
                {[
                  { title: 'Our Mission', content: company.mission },
                  { title: 'Our Vision', content: company.vision },
                ].map((block, index) => (
                  <Card
                    key={block.title}
                    data-aos="fade-left"
                    data-aos-delay={100 + index * 100}
                    elevation={0}
                    sx={{ ...elegantCard, flex: 1 }}
                  >
                    <CardContent sx={{ p: cardPaddingLg }}>
                      <Typography
                        sx={{
                          fontFamily: displayFont,
                          fontSize: { xs: '1.35rem', md: '1.5rem' },
                          color: colors.charcoal,
                          mb: 2,
                        }}
                      >
                        {block.title}
                      </Typography>
                      <Divider sx={{ borderColor: colors.divider, mb: 2 }} />
                      <RichTextContent
                        html={block.content}
                        sx={{
                          color: colors.muted,
                          fontSize: { xs: '0.9rem', sm: '0.95rem' },
                          lineHeight: 1.85,
                          '& p': { mb: 1.5 },
                        }}
                      />
                    </CardContent>
                  </Card>
                ))}
              </Box>
            </Grid>
          </Grid>

          {teamMembers.length > 0 && (
            <Box sx={{ mt: { xs: 6, md: 10 } }}>
              <SectionHeader
                theme={landingTheme}
                eyebrow={landing.teamSection.eyebrow}
                title={landing.teamSection.title}
                subtitle={landing.teamSection.subtitle}
              />
              <Grid container spacing={gridSpacing} justifyContent="center">
                {teamMembers.map((member, index) => (
                  <Grid key={member.id || member.name} size={{ xs: 12, sm: 6, lg: 3 }}>
                    <Card
                      data-aos="fade-up"
                      data-aos-delay={150 + index * 75}
                      elevation={0}
                      sx={{ ...elegantCard, height: '100%', textAlign: 'center' }}
                    >
                      <CardContent sx={{ p: cardPadding }}>
                        <Avatar
                          src={member.photoURL || undefined}
                          alt={member.name}
                          sx={{
                            ...avatarSize.team,
                            mx: 'auto',
                            mb: 2,
                            border: '2px solid',
                            borderColor: colors.roseGoldLight,
                            boxShadow: 'none',
                          }}
                        >
                          {member.name?.charAt(0)?.toUpperCase() || '?'}
                        </Avatar>
                        <Typography
                          sx={{
                            fontFamily: displayFont,
                            fontSize: { xs: '1.2rem', sm: '1.3rem' },
                            color: colors.charcoal,
                            mb: 0.5,
                          }}
                        >
                          {member.name}
                        </Typography>
                        <Typography
                          variant="body2"
                          sx={{
                            color: colors.roseGold,
                            fontWeight: 500,
                            letterSpacing: '0.06em',
                            textTransform: 'uppercase',
                            fontSize: '0.72rem',
                            mb: 1.5,
                          }}
                        >
                          {member.role}
                        </Typography>
                        {member.description && (
                          <Typography
                            variant="body2"
                            sx={{ color: colors.muted, fontSize: '0.875rem', lineHeight: 1.7 }}
                          >
                            {member.description}
                          </Typography>
                        )}
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            </Box>
          )}
        </Container>
      </Box>

      <ReviewsSection
        reviews={reviews}
        colors={colors}
        elegantCard={elegantCard}
        sectionSx={sectionSx}
        header={(
          <SectionHeader
            theme={landingTheme}
            eyebrow={landing.reviewsSection?.eyebrow || 'Client Stories'}
            title={landing.reviewsSection?.title || 'Ratings & Reviews'}
            subtitle={
              landing.reviewsSection?.subtitle
              || 'Real feedback from clients after their treatments.'
            }
          />
        )}
      />

      <Box
        component="section"
        sx={{
          py: { xs: 6, md: 8 },
          px: 2,
          bgcolor: colors.blush,
          borderTop: '1px solid',
          borderBottom: '1px solid',
          borderColor: colors.divider,
          textAlign: 'center',
        }}
      >
        <Container maxWidth="sm">
          <Typography
            data-aos="fade-up"
            sx={{
              fontFamily: displayFont,
              fontSize: { xs: '2rem', md: '2.5rem' },
              color: colors.charcoal,
              mb: 2,
              lineHeight: 1.2,
            }}
          >
            {landing.ctaSection.title}
          </Typography>
          <Typography
            data-aos="fade-up"
            data-aos-delay="80"
            sx={{
              color: colors.muted,
              fontSize: { xs: '0.95rem', sm: '1.05rem' },
              lineHeight: 1.75,
              mb: 3.5,
            }}
          >
            {landing.ctaSection.subtitle}
          </Typography>
          <Button
            data-aos="fade-up"
            data-aos-delay="160"
            variant="contained"
            disableElevation
            size="large"
            onClick={scrollToContact}
            sx={{
              background: `${colors.ctaBg} !important`,
              backgroundImage: 'none !important',
              color: `${colors.ctaText} !important`,
              borderRadius: 0,
              px: 4,
              py: 1.4,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              fontSize: '0.78rem',
              fontWeight: 500,
              boxShadow: 'none !important',
              '&:hover': {
                background: `${colors.ctaHover} !important`,
                backgroundImage: 'none !important',
                boxShadow: `0 12px 32px ${colors.charcoal}2e !important`,
              },
            }}
          >
            {landing.ctaSection.buttonLabel}
          </Button>
        </Container>
      </Box>

      <ContactSection sectionSx={sectionSx} elegant />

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
