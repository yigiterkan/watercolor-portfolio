import { useState, type FormEvent } from 'react'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Container from '@mui/material/Container'
import MuiLink from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useLocation } from 'react-router'
import { ApiError } from '../api/client.ts'
import { useAuth } from '../auth/AuthContext.ts'
import { useI18n, useNavigate } from '../i18n/index.ts'
import { Link, Navigate } from '../i18n/navigation.tsx'

// Backend'deki Identity şifre kurallarının aynısı.
function isPasswordValid(password: string) {
  return (
    password.length >= 6 &&
    /[A-Z]/.test(password) &&
    /[a-z]/.test(password) &&
    /[0-9]/.test(password) &&
    /[^A-Za-z0-9]/.test(password)
  )
}

function RegisterPage() {
  const { t } = useI18n()
  const { user, register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/'

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showErrors, setShowErrors] = useState(false)
  const [emailTaken, setEmailTaken] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (user) return <Navigate to={from} replace />

  const fullNameError = showErrors && !fullName.trim()
  const emailInvalid = showErrors && !/^\S+@\S+\.\S+$/.test(email.trim())
  const passwordError = showErrors && !isPasswordValid(password)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setShowErrors(true)
    setError(null)
    if (!fullName.trim() || !/^\S+@\S+\.\S+$/.test(email.trim()) || !isPasswordValid(password)) return

    setSubmitting(true)
    try {
      await register({ fullName: fullName.trim(), email: email.trim(), password })
      navigate(from, { replace: true })
    } catch (err) {
      if (err instanceof ApiError && ('DuplicateEmail' in err.errors || 'DuplicateUserName' in err.errors)) {
        setEmailTaken(true)
      } else if (err instanceof ApiError && err.status === 429) {
        setError(err.message)
      } else if (err instanceof ApiError && err.status === 400) {
        setError(t.auth.invalidData)
      } else {
        setError(t.auth.registerFailed)
      }
      setSubmitting(false)
    }
  }

  return (
    <Container maxWidth="xs" disableGutters>
      <Stack component="form" spacing={2} onSubmit={handleSubmit} noValidate>
        <Typography variant="h4" component="h1">
          {t.auth.registerTitle}
        </Typography>
        {error && <Alert severity="error">{error}</Alert>}
        <TextField
          label={t.auth.fullName}
          autoComplete="name"
          required
          autoFocus
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          error={fullNameError}
          helperText={fullNameError ? t.auth.fullNameRequired : undefined}
          slotProps={{ htmlInput: { maxLength: 100 } }}
        />
        <TextField
          label={t.auth.email}
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
            setEmailTaken(false)
          }}
          error={emailInvalid || emailTaken}
          helperText={emailTaken ? t.auth.emailTaken : emailInvalid ? t.auth.emailInvalid : undefined}
        />
        <TextField
          label={t.auth.password}
          type="password"
          autoComplete="new-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={passwordError}
          helperText={t.auth.passwordHint}
        />
        <Button type="submit" variant="contained" size="large" disabled={submitting}>
          {submitting ? t.auth.registering : t.auth.registerTitle}
        </Button>
        <Typography variant="body2">
          {t.auth.haveAccount}{' '}
          <MuiLink component={Link} to="/login" state={location.state}>
            {t.auth.loginTitle}
          </MuiLink>
        </Typography>
      </Stack>
    </Container>
  )
}

export default RegisterPage
