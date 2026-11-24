import { useEffect } from 'react';
import PropTypes from 'prop-types';
import { useLocation } from 'react-router-dom';
import { Box, Container, Paper, Typography } from '@mui/material';
import AuthNavbar from '../navigation/AuthNavbar';
import Footer from '../navigation/Footer';
import LegalDocumentSkeleton from '../skeletons/LegalDocumentSkeleton';
import { useLandingTheme } from '../../hooks/useLandingTheme';

function LegalDocumentPage({ title, lastUpdated, sections, loading = false }) {
  const location = useLocation();
  const {
    legalPageRoot,
    legalHero,
    legalTitle,
    legalLastUpdated,
    legalContentPaper,
    legalSectionTitle,
    legalBodyText,
  } = useLandingTheme();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [location.pathname]);

  return (
    <Box sx={legalPageRoot}>
      <AuthNavbar />

      <Container maxWidth="md" sx={{ flex: 1, py: { xs: 4, md: 6 } }}>
        <Box sx={legalHero}>
          <Typography component="h1" sx={legalTitle}>
            {title}
          </Typography>
          {lastUpdated && (
            <Typography component="p" sx={legalLastUpdated}>
              Last updated: {lastUpdated}
            </Typography>
          )}
        </Box>

        {loading ? (
          <LegalDocumentSkeleton />
        ) : (
          <Paper elevation={0} sx={legalContentPaper}>
            {sections.map((section) => (
              <Box key={section.title} sx={{ mb: section === sections[sections.length - 1] ? 0 : 3 }}>
                <Typography component="h2" sx={legalSectionTitle}>
                  {section.title}
                </Typography>
                {section.paragraphs.map((paragraph) => (
                  <Typography
                    key={paragraph.slice(0, 40)}
                    component="p"
                    paragraph
                    sx={legalBodyText}
                  >
                    {paragraph}
                  </Typography>
                ))}
              </Box>
            ))}
          </Paper>
        )}
      </Container>

      <Footer />
    </Box>
  );
}

LegalDocumentPage.propTypes = {
  title: PropTypes.string.isRequired,
  lastUpdated: PropTypes.string,
  loading: PropTypes.bool,
  sections: PropTypes.arrayOf(
    PropTypes.shape({
      title: PropTypes.string.isRequired,
      paragraphs: PropTypes.arrayOf(PropTypes.string).isRequired,
    }),
  ).isRequired,
};

export default LegalDocumentPage;
