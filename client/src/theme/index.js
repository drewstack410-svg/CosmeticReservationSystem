import { createTheme, responsiveFontSizes } from '@mui/material/styles';
import { colors, getContainedButtonStyles } from './colors';
import { typography } from './fonts';
import { brand } from './brand';

export {
  colors,
  palette,
  defaultPalette,
  paletteFieldGroups,
  syncThemePalette,
  applyColorVariables,
  getContainedButtonStyles,
} from './colors';
export { fonts, fontFamily, googleFontsUrl, typography } from './fonts';
export { brand } from './brand';
export * from './responsive';

const shadowSm = '0 1px 3px 0 rgb(15 23 42 / 0.08)';
const shadowBase = '0 4px 6px -1px rgb(15 23 42 / 0.1)';
const shadowLg = '0 10px 25px -5px rgb(15 23 42 / 0.12)';

export function createAppTheme() {
  return responsiveFontSizes(createTheme({
    palette: {
      mode: 'light',
      primary: colors.primary,
      secondary: colors.secondary,
      background: colors.background,
      text: colors.text,
      error: colors.error,
      warning: colors.warning,
      info: colors.info,
      success: colors.success,
      divider: colors.divider,
    },
    typography,
    shape: {
      borderRadius: 8,
    },
    shadows: [
      'none',
      shadowSm,
      shadowBase,
      '0 6px 12px -2px rgb(15 23 42 / 0.1)',
      shadowLg,
      '0 20px 40px -10px rgb(15 23 42 / 0.14)',
      ...Array(19).fill(shadowBase),
    ],
    components: {
      MuiContainer: {
        styleOverrides: {
          root: {
            paddingLeft: 16,
            paddingRight: 16,
            '@media (min-width:600px)': {
              paddingLeft: 24,
              paddingRight: 24,
            },
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: 8,
            padding: '10px 20px',
            boxShadow: 'none',
            '&:hover': {
              boxShadow: shadowSm,
            },
            variants: [
              {
                props: { variant: 'contained', color: 'primary' },
                style: getContainedButtonStyles(),
              },
            ],
          },
          sizeLarge: {
            '@media (max-width:599.95px)': {
              padding: '8px 16px',
              fontSize: '0.9375rem',
            },
          },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
            borderRadius: 12,
            border: `1px solid ${colors.border.default}`,
            boxShadow: shadowSm,
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
          },
          elevation3: {
            boxShadow: shadowLg,
          },
        },
      },
      MuiAppBar: {
        defaultProps: {
          color: 'default',
        },
        styleOverrides: {
          root: {
            backgroundImage: 'none',
            backgroundColor: colors.background.paper,
            color: colors.text.primary,
            borderBottom: `1px solid ${colors.divider}`,
          },
        },
      },
      MuiTextField: {
        styleOverrides: {
          root: {
            '& .MuiOutlinedInput-root': {
              backgroundColor: colors.background.paper,
              '& fieldset': {
                borderColor: colors.border.default,
              },
              '&:hover fieldset': {
                borderColor: colors.border.hover,
              },
              '&.Mui-focused fieldset': {
                borderColor: colors.border.focus,
              },
            },
          },
        },
      },
    },
    brand,
  }));
}

const theme = createAppTheme();

export default theme;
