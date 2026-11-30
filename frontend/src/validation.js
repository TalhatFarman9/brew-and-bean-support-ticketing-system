import { CATEGORIES } from './constants'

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

// These limits mirror the server rules (StoreTicketRequest). The server still checks everything again.
export function validateTicket({ subject, description, category, priority }) {
  const errors = {}
  const cleanSubject = subject.trim()
  const cleanDescription = description.trim()

  if (!cleanSubject) errors.subject = 'Add a short subject so we know what this is about.'
  else if (cleanSubject.length < 5) errors.subject = 'The subject must be at least 5 characters.'
  else if (cleanSubject.length > 150) errors.subject = 'The subject must be 150 characters or fewer.'

  if (!cleanDescription) errors.description = 'Tell us what went wrong.'
  else if (cleanDescription.length < 20) {
    errors.description = `Please add a little more detail (${cleanDescription.length}/20 characters so far).`
  } else if (cleanDescription.length > 5000) errors.description = 'The description must be 5000 characters or fewer.'

  if (!category) errors.category = 'Choose the category that fits best.'
  else if (!CATEGORIES.some((c) => c.value === category)) errors.category = 'Choose a category from the list.'

  if (!['low', 'normal', 'high'].includes(priority)) errors.priority = 'Choose low, normal or high priority.'

  return errors
}
