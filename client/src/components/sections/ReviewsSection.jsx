import PropTypes from 'prop-types';
import {
  Box,
  Container,
  Rating,
  Typography,
} from '@mui/material';
import FormatQuoteRoundedIcon from '@mui/icons-material/FormatQuoteRounded';
import { displayFont } from '../../theme/landing';

function ReviewsSection({
  reviews,
  colors,
  sectionSx,
  header,
}) {
  if (!Array.isArray(reviews) || reviews.length === 0) return null;

  const [featured, ...rest] = reviews;
  const sideReviews = rest.slice(0, 4);

  return (
    <Box
      id="reviews"
      component="section"
      sx={{
        ...sectionSx,
        bgcolor: colors.cream,
        borderTop: `1px solid ${colors.divider}`,
        borderBottom: `1px solid ${colors.divider}`,
      }}
    >
      <Container maxWidth="lg">
        {header}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', lg: '1.15fr 0.85fr' },
            gap: { xs: 4, lg: 5 },
            alignItems: 'stretch',
          }}
        >
          <Box
            data-aos="fade-up"
            sx={{
              position: 'relative',
              p: { xs: 3, md: 4.5 },
              bgcolor: colors.warmWhite,
              borderLeft: `4px solid ${colors.roseGold}`,
              minHeight: { md: 360 },
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <FormatQuoteRoundedIcon
              sx={{
                color: colors.roseGold,
                fontSize: { xs: 40, md: 52 },
                mb: 2,
                opacity: 0.85,
              }}
            />
            <Rating
              value={Number(featured.rating) || 0}
              readOnly
              sx={{
                mb: 2.5,
                color: colors.roseGold,
                '& .MuiRating-iconEmpty': { color: colors.divider },
              }}
            />
            <Typography
              sx={{
                fontFamily: displayFont,
                fontSize: { xs: '1.55rem', sm: '1.85rem', md: '2.1rem' },
                lineHeight: 1.3,
                color: colors.charcoal,
                letterSpacing: '-0.01em',
                flexGrow: 1,
              }}
            >
              {featured.comment
                ? `“${featured.comment}”`
                : `Rated their visit ${Number(featured.rating)} out of 5.`}
            </Typography>
            <Box sx={{ mt: 3.5, pt: 2.5, borderTop: `1px solid ${colors.divider}` }}>
              <Typography
                sx={{
                  fontFamily: displayFont,
                  fontSize: '1.2rem',
                  color: colors.charcoal,
                }}
              >
                {featured.clientName || 'Client'}
              </Typography>
              {featured.service ? (
                <Typography
                  sx={{
                    mt: 0.5,
                    color: colors.muted,
                    fontSize: '0.72rem',
                    letterSpacing: '0.14em',
                    textTransform: 'uppercase',
                  }}
                >
                  {featured.service}
                </Typography>
              ) : null}
            </Box>
          </Box>

          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              gap: 0,
              borderTop: { xs: `1px solid ${colors.divider}`, lg: 'none' },
            }}
          >
            {(sideReviews.length ? sideReviews : []).map((review, index) => (
              <Box
                key={review.id || `${review.clientName}-${index}`}
                data-aos="fade-left"
                data-aos-delay={Math.min(index * 70, 210)}
                sx={{
                  py: 2.5,
                  px: { xs: 0, lg: 1 },
                  borderBottom: `1px solid ${colors.divider}`,
                  display: 'grid',
                  gridTemplateColumns: 'auto 1fr',
                  gap: 2,
                  alignItems: 'start',
                  transition: 'transform 0.3s ease',
                  '&:hover': {
                    transform: 'translateX(4px)',
                  },
                }}
              >
                <Typography
                  sx={{
                    fontFamily: displayFont,
                    fontSize: '1.35rem',
                    color: colors.roseGold,
                    lineHeight: 1,
                    pt: 0.35,
                  }}
                >
                  {String(index + 2).padStart(2, '0')}
                </Typography>
                <Box>
                  <Rating
                    value={Number(review.rating) || 0}
                    readOnly
                    size="small"
                    sx={{
                      mb: 1,
                      color: colors.roseGold,
                      '& .MuiRating-iconEmpty': { color: colors.divider },
                    }}
                  />
                  <Typography
                    sx={{
                      color: colors.charcoal,
                      fontSize: '0.95rem',
                      lineHeight: 1.65,
                      fontStyle: review.comment ? 'italic' : 'normal',
                    }}
                  >
                    {review.comment
                      ? `“${review.comment}”`
                      : `Rated their visit ${Number(review.rating)} out of 5.`}
                  </Typography>
                  <Typography
                    sx={{
                      mt: 1.25,
                      fontFamily: displayFont,
                      fontSize: '1rem',
                      color: colors.charcoal,
                    }}
                  >
                    {review.clientName || 'Client'}
                    {review.service ? (
                      <Box
                        component="span"
                        sx={{
                          ml: 1.25,
                          color: colors.muted,
                          fontFamily: 'inherit',
                          fontSize: '0.72rem',
                          letterSpacing: '0.1em',
                          textTransform: 'uppercase',
                        }}
                      >
                        · {review.service}
                      </Box>
                    ) : null}
                  </Typography>
                </Box>
              </Box>
            ))}
            {sideReviews.length === 0 ? (
              <Typography sx={{ color: colors.muted, py: 2 }}>
                More client stories will appear here as reviews come in.
              </Typography>
            ) : null}
          </Box>
        </Box>
      </Container>
    </Box>
  );
}

ReviewsSection.propTypes = {
  reviews: PropTypes.arrayOf(PropTypes.object),
  colors: PropTypes.object.isRequired,
  elegantCard: PropTypes.object,
  sectionSx: PropTypes.object.isRequired,
  header: PropTypes.node,
};

export default ReviewsSection;
