import PropTypes from 'prop-types';
import {
  Box,
  Card,
  CardContent,
  Container,
  Grid,
  Rating,
  Typography,
} from '@mui/material';
import FormatQuoteRoundedIcon from '@mui/icons-material/FormatQuoteRounded';
import { displayFont } from '../theme/landing';
import { cardPaddingLg, gridSpacing } from '../theme/responsive';

function ReviewsSection({
  reviews,
  colors,
  elegantCard,
  sectionSx,
  header,
}) {
  if (!Array.isArray(reviews) || reviews.length === 0) return null;

  return (
    <Box
      id="reviews"
      component="section"
      sx={{ ...sectionSx, bgcolor: colors.warmWhite }}
    >
      <Container maxWidth="lg">
        {header}
        <Grid container spacing={gridSpacing}>
          {reviews.map((review, index) => (
            <Grid key={review.id || `${review.clientName}-${index}`} size={{ xs: 12, sm: 6, md: 4 }}>
              <Card
                data-aos="fade-up"
                data-aos-delay={Math.min(index * 60, 240)}
                elevation={0}
                sx={{
                  ...elegantCard,
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <CardContent sx={{ p: cardPaddingLg, flexGrow: 1 }}>
                  <FormatQuoteRoundedIcon
                    sx={{ color: colors.roseGold, opacity: 0.55, mb: 1.5, fontSize: 28 }}
                  />
                  <Rating
                    value={Number(review.rating) || 0}
                    readOnly
                    size="small"
                    sx={{
                      mb: 1.5,
                      color: colors.roseGold,
                      '& .MuiRating-iconEmpty': { color: colors.divider },
                    }}
                  />
                  {review.comment ? (
                    <Typography
                      sx={{
                        color: colors.charcoal,
                        fontSize: '0.95rem',
                        lineHeight: 1.7,
                        mb: 2,
                        fontStyle: 'italic',
                      }}
                    >
                      “{review.comment}”
                    </Typography>
                  ) : (
                    <Typography
                      sx={{
                        color: colors.muted,
                        fontSize: '0.9rem',
                        lineHeight: 1.6,
                        mb: 2,
                      }}
                    >
                      Rated their visit {Number(review.rating)} out of 5.
                    </Typography>
                  )}
                  <Box sx={{ mt: 'auto' }}>
                    <Typography
                      sx={{
                        fontFamily: displayFont,
                        fontSize: '1.05rem',
                        color: colors.charcoal,
                      }}
                    >
                      {review.clientName || 'Client'}
                    </Typography>
                    {review.service ? (
                      <Typography
                        sx={{
                          mt: 0.5,
                          color: colors.muted,
                          fontSize: '0.75rem',
                          letterSpacing: '0.04em',
                          textTransform: 'uppercase',
                        }}
                      >
                        {review.service}
                      </Typography>
                    ) : null}
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  );
}

ReviewsSection.propTypes = {
  reviews: PropTypes.arrayOf(PropTypes.object),
  colors: PropTypes.object.isRequired,
  elegantCard: PropTypes.object.isRequired,
  sectionSx: PropTypes.object.isRequired,
  header: PropTypes.node,
};

export default ReviewsSection;
