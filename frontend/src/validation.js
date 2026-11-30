const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateLogin({ email, password }) {
  const errors = {}

  if (!email.trim()) errors.email = 'Enter your email address.'
  else if (!EMAIL.test(email.trim())) errors.email = 'Enter a valid email address, like name@example.com.'

  if (!password) errors.password = 'Enter your password.'

  return errors
}

export function validateRegister({ name, email, password, password_confirmation }) {
  const errors = {}

  if (!name.trim()) errors.name = 'Enter your name.'
  else if (name.trim().length > 100) errors.name = 'Your name must be 100 characters or fewer.'

  if (!email.trim()) errors.email = 'Enter your email address.'
  else if (!EMAIL.test(email.trim())) errors.email = 'Enter a valid email address, like name@example.com.'

  if (!password) errors.password = 'Choose a password.'
  else if (password.length < 8) errors.password = 'Your password must be at least 8 characters.'
  else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    errors.password = 'Your password must include at least one letter and one number.'
  }

  if (!password_confirmation) errors.password_confirmation = 'Type your password again to confirm it.'
  else if (password_confirmation !== password) errors.password_confirmation = 'The two passwords do not match.'

  return errors
}
