import { useEffect } from 'react';
import {
  Box,
  Button,
  Container,
  Grid,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import {
  Android,
  Download as DownloadIcon,
} from '@mui/icons-material';
import AuthNavbar from '../components/navigation/AuthNavbar';
import Footer from '../components/navigation/Footer';
import HeroSlider from '../components/sliders/HeroSlider';
import { useCompany } from '../contexts/CompanyProvider';
import { useLandingTheme } from '../hooks/useLandingTheme';
import { brand } from '../theme/brand';
import { normalizeHero } from '../theme/hero';
import { gridSpacing } from '../theme/responsive';

const androidDownload = {
  id: 'android',
  title: 'Android',
  description: 'Book appointments and manage your clinic experience on the go.',
  icon: Android,
  storeLabel: 'Download APK',
  url: '/app-release.apk',
  filename: 'app-release.apk',
};

function Download() {
  const { company } = useCompany();
  const {
    colors,
    elegantCard,
    navCtaSx,
    sectionEyebrow,
    sectionTitleElegant,
    authSubheading,
    legalPageRoot,
  } = useLandingTheme();
  const heroContent = normalizeHero(company.hero, company.heroSlides);
  const hasSlideImages = heroContent.images.some((image) => Boolean(image?.trim()));
  const downloadOptions = [androidDownload];

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <Box sx={{ ...legalPageRoot, minHeight: 'auto' }}>
      <Box
        sx={{
          minHeight: '95vh',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <AuthNavbar overlay />

        <Box
          component="main"
          sx={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            px: { xs: 2, sm: 3, md: 4 },
            py: { xs: 3, md: 4 },
            pt: { xs: 'calc(56px + 24px)', sm: 'calc(64px + 24px)', md: 'calc(72px + 32px)' },
          }}
        >
          <Container
            maxWidth="lg"
            sx={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <Grid
              container
              spacing={gridSpacing}
              alignItems="stretch"
              sx={{ flex: 1, minHeight: 0 }}
            >
            <Grid size={{ xs: 12, md: 7 }} sx={{ display: 'flex' }}>
              <Paper
                elevation={0}
                sx={{
                  flex: 1,
                  width: '100%',
                  borderRadius: 0,
                  overflow: 'hidden',
                  border: `1px solid ${colors.divider}`,
                  boxShadow: 'none',
                  minHeight: { xs: 280, sm: 360, md: 420 },
                  position: 'relative',
                }}
              >
                <Box sx={{ position: 'absolute', inset: 0 }}>
                  {hasSlideImages ? (
                    <HeroSlider
                      hero={heroContent}
                      mode="background"
                      autoSlide
                    />
                  ) : (
                    <Box
                      sx={{
                        height: '100%',
                        bgcolor: colors.ink,
                      }}
                    />
                  )}
                </Box>
              </Paper>
            </Grid>

            <Grid size={{ xs: 12, md: 5 }}>
              <Stack spacing={3} sx={{ height: '100%' }}>
                <Box>
                  <Typography component="span" sx={sectionEyebrow}>
                    Mobile app
                  </Typography>
                  <Box
                    sx={{
                      width: 56,
                      height: '1px',
                      bgcolor: colors.roseGold,
                      mb: 2.5,
                      opacity: 0.7,
                    }}
                  />
                  <Typography component="h1" sx={sectionTitleElegant}>
                    Download {brand.name}
                  </Typography>
                  <Typography
                    sx={{
                      ...authSubheading,
                      mt: 2,
                      mb: 0,
                      textAlign: 'left',
                      maxWidth: 'none',
                    }}
                  >
                    Download the {brand.name} mobile app and book your appointments from anywhere.
                  </Typography>
                </Box>

                <Stack spacing={2} sx={{ flex: 1 }}>
                    {downloadOptions.map((option) => {
                      const Icon = option.icon;

                      return (
                        <Paper
                          key={option.id}
                          elevation={0}
                          sx={{
                            ...elegantCard,
                            p: { xs: 2, md: 2.5 },
                          }}
                        >
                          <Stack spacing={1.5}>
                            <Stack direction="row" spacing={1.5} alignItems="center">
                              <Box
                                sx={{
                                  width: 44,
                                  height: 44,
                                  borderRadius: 0,
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  bgcolor: colors.blush,
                                  color: colors.roseGold,
                                  flexShrink: 0,
                                }}
                              >
                                <Icon />
                              </Box>
                              <Box sx={{ flex: 1, minWidth: 0 }}>
                                <Typography
                                  variant="subtitle1"
                                  sx={{
                                    fontWeight: 600,
                                    color: colors.charcoal,
                                    letterSpacing: '0.02em',
                                  }}
                                >
                                  {option.title}
                                </Typography>
                                <Typography
                                  variant="body2"
                                  sx={{ color: colors.muted, lineHeight: 1.65, mt: 0.25 }}
                                >
                                  {option.description}
                                </Typography>
                              </Box>
                            </Stack>

                            <Button
                              variant="contained"
                              disableElevation
                              size="medium"
                              fullWidth
                              component="a"
                              href={option.url}
                              download={option.filename}
                              startIcon={<DownloadIcon />}
                              sx={{
                                ...navCtaSx,
                                width: '100%',
                                textDecoration: 'none',
                              }}
                            >
                              {option.storeLabel}
                            </Button>

                            {option.filename && (
                              <Typography
                                variant="caption"
                                sx={{ display: 'block', color: colors.muted }}
                              >
                                {option.filename}
                              </Typography>
                            )}
                          </Stack>
                        </Paper>
                      );
                    })}
                </Stack>
              </Stack>
            </Grid>
            </Grid>
          </Container>
        </Box>
      </Box>

      <Footer />
    </Box>
  );
}

export default Download;
