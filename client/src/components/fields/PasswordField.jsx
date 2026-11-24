import { useState } from 'react';
import PropTypes from 'prop-types';
import { IconButton, InputAdornment, TextField } from '@mui/material';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';

/**
 * TextField for passwords with a show/hide visibility toggle.
 * Forwards all standard TextField / Formik-compatible props.
 */
function PasswordField({
  label = 'Password',
  name = 'password',
  autoComplete = 'current-password',
  InputProps,
  ...rest
}) {
  const [visible, setVisible] = useState(false);

  return (
    <TextField
      {...rest}
      label={label}
      name={name}
      type={visible ? 'text' : 'password'}
      autoComplete={autoComplete}
      InputProps={{
        ...InputProps,
        endAdornment: (
          <InputAdornment position="end">
            <IconButton
              aria-label={visible ? 'Hide password' : 'Show password'}
              onClick={() => setVisible((prev) => !prev)}
              onMouseDown={(event) => event.preventDefault()}
              edge="end"
              size="small"
              tabIndex={-1}
            >
              {visible ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
            </IconButton>
          </InputAdornment>
        ),
      }}
    />
  );
}

PasswordField.propTypes = {
  label: PropTypes.string,
  name: PropTypes.string,
  autoComplete: PropTypes.string,
  InputProps: PropTypes.object,
};

export default PasswordField;
