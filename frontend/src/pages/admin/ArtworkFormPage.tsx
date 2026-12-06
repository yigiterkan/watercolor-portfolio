import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import UploadIcon from '@mui/icons-material/UploadFile'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useLocation, useParams } from 'react-router'
import {
  createArtwork,
  deleteArtworkImage,
  getArtwork,
  IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  updateArtwork,
  uploadArtworkImage,
  type Artwork,
  type ArtworkInput,
} from '../../api/artworks.ts'
import Loading from '../../components/Loading.tsx'
import { useI18n, useNavigate } from '../../i18n/index.ts'
import { Link } from '../../i18n/navigation.tsx'
import type { Messages } from '../../i18n/tr.ts'
import VariantsSection from './VariantsSection.tsx'

type FormValues = {
  title: string
  description: string
  titleEn: string
  descriptionEn: string
}

type FormErrors = Partial<Record<keyof FormValues, string>>

// Backend'deki ArtworkRequest kurallarının aynısı.
function validate(values: FormValues, t: Messages): { errors: FormErrors; input: ArtworkInput } {
  const errors: FormErrors = {}
  if (!values.title.trim()) errors.title = t.artworkForm.titleRequired

  return {
    errors,
    input: {
      title: values.title.trim(),
      description: values.description.trim() || null,
      titleEn: values.titleEn.trim() || null,
      descriptionEn: values.descriptionEn.trim() || null,
    },
  }
}

function ArtworkForm({ artwork }: { artwork: Artwork | null }) {
  const { t } = useI18n()
  const navigate = useNavigate()
  const [values, setValues] = useState<FormValues>({
    title: artwork?.title ?? '',
    description: artwork?.description ?? '',
    titleEn: artwork?.titleEn ?? '',
    descriptionEn: artwork?.descriptionEn ?? '',
  })
  const [showErrors, setShowErrors] = useState(false)
  const location = useLocation()
  const [arrival] = useState(() => (location.state as { created?: boolean; imageFailed?: boolean } | null) ?? {})
  const [submitError, setSubmitError] = useState<string | null>(arrival.imageFailed ? t.artworkForm.imageFailed : null)
  const [submitting, setSubmitting] = useState(false)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [removeImage, setRemoveImage] = useState(false)
  const [imageError, setImageError] = useState<string | null>(null)

  const shownImage = previewUrl ?? (removeImage ? null : (artwork?.imageUrl ?? null))

  const setSelectedImage = (file: File | null) => {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setImageFile(file)
    setPreviewUrl(file ? URL.createObjectURL(file) : null)
  }

  const handleImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = '' // aynı dosya tekrar seçilebilsin
    if (!file) return

    if (!IMAGE_TYPES.includes(file.type)) {
      setImageError(t.artworkForm.invalidImageType)
    } else if (file.size > MAX_IMAGE_BYTES) {
      setImageError(t.artworkForm.imageTooLarge)
    } else {
      setImageError(null)
      setRemoveImage(false)
      setSelectedImage(file)
    }
  }

  const handleImageRemove = () => {
    setImageError(null)
    setSelectedImage(null)
    setRemoveImage(true)
  }

  const { errors, input } = validate(values, t)
  const field = (name: keyof FormValues) => ({
    value: values[name],
    onChange: (event: { target: { value: string } }) => setValues({ ...values, [name]: event.target.value }),
    error: showErrors && errors[name] !== undefined,
    helperText: showErrors ? errors[name] : undefined,
  })

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setShowErrors(true)
    setSubmitError(null)
    if (Object.keys(errors).length > 0) return

    setSubmitting(true)
    let id: number
    try {
      if (artwork) {
        await updateArtwork(artwork.id, input)
        id = artwork.id
      } else {
        id = (await createArtwork(input)).id
      }
    } catch {
      setSubmitError(t.artworkForm.saveFailed)
      setSubmitting(false)
      return
    }

    try {
      if (imageFile) await uploadArtworkImage(id, imageFile)
      else if (removeImage && artwork?.imageUrl) await deleteArtworkImage(id)
    } catch {
      if (artwork) {
        setSubmitError(t.artworkForm.imageFailed)
        setSubmitting(false)
      } else {
        navigate(`/admin/artworks/${id}/edit`, { replace: true, state: { created: true, imageFailed: true } })
      }
      return
    }

    // Yeni eserde düzenleme sayfasına geçilir; böylece tekrar "Kaydet" ikinci bir eser oluşturmaz.
    if (artwork) navigate('/admin/artworks')
    else navigate(`/admin/artworks/${id}/edit`, { replace: true, state: { created: true } })
  }

  return (
    <Stack component="form" spacing={2} onSubmit={handleSubmit} noValidate sx={{ maxWidth: 560 }}>
      <Typography variant="h5" component="h2">
        {artwork ? t.artworkForm.editTitle : t.artworkForm.newTitle}
      </Typography>
      {arrival.created && !submitError && (
        <Alert severity="success">{t.artworkForm.created}</Alert>
      )}
      {submitError && <Alert severity="error">{submitError}</Alert>}
      <TextField label={t.artworkForm.title} required {...field('title')} slotProps={{ htmlInput: { maxLength: 200 } }} />
      <TextField
        label={t.artworkForm.description}
        multiline
        minRows={3}
        {...field('description')}
        slotProps={{ htmlInput: { maxLength: 2000 } }}
      />
      <Typography variant="subtitle2" component="h3">
        {t.artworkForm.english}
      </Typography>
      <TextField
        label={t.artworkForm.titleEn}
        lang="en"
        {...field('titleEn')}
        helperText={t.artworkForm.englishHint}
        slotProps={{ htmlInput: { maxLength: 200 } }}
      />
      <TextField
        label={t.artworkForm.descriptionEn}
        lang="en"
        multiline
        minRows={3}
        {...field('descriptionEn')}
        slotProps={{ htmlInput: { maxLength: 2000 } }}
      />
      {!artwork && (
        <Typography variant="body2" color="text.secondary">
          {t.artworkForm.pricingNote}
        </Typography>
      )}
      <Stack spacing={1} sx={{ alignItems: 'flex-start' }}>
        <Typography variant="subtitle2" component="h3">
          {t.artworkForm.image}
        </Typography>
        {shownImage && (
          <Box
            component="img"
            src={shownImage}
            alt={t.artworkForm.imagePreview}
            sx={{
              maxWidth: '100%',
              maxHeight: 280,
              objectFit: 'contain',
              borderRadius: 1,
              border: 1,
              borderColor: 'divider',
            }}
          />
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept={IMAGE_TYPES.join(',')}
          onChange={handleImageChange}
          aria-label={t.artworkForm.imageFile}
          hidden
        />
        <Stack direction="row" spacing={1}>
          <Button variant="outlined" startIcon={<UploadIcon />} onClick={() => fileInputRef.current?.click()}>
            {shownImage ? t.artworkForm.changeImage : t.artworkForm.chooseImage}
          </Button>
          {shownImage && (
            <Button color="error" onClick={handleImageRemove}>
              {t.artworkForm.removeImage}
            </Button>
          )}
        </Stack>
        <Typography variant="caption" color={imageError ? 'error' : 'text.secondary'} role={imageError ? 'alert' : undefined}>
          {imageError ?? t.artworkForm.imageHint}
        </Typography>
      </Stack>
      <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
        <Button component={Link} to="/admin/artworks" disabled={submitting}>
          {t.common.cancel}
        </Button>
        <Button type="submit" variant="contained" disabled={submitting}>
          {submitting ? t.common.saving : t.common.save}
        </Button>
      </Stack>
    </Stack>
  )
}

type LoadState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'notFound' }
  | { status: 'loaded'; artwork: Artwork }

function EditArtwork({ id }: { id: number }) {
  const { t } = useI18n()
  const [state, setState] = useState<LoadState>(
    Number.isInteger(id) ? { status: 'loading' } : { status: 'notFound' },
  )

  useEffect(() => {
    if (!Number.isInteger(id)) return

    getArtwork(id)
      .then((artwork) => setState(artwork ? { status: 'loaded', artwork } : { status: 'notFound' }))
      .catch(() => setState({ status: 'error' }))
  }, [id])

  if (state.status === 'loading') return <Loading />
  if (state.status === 'error') return <Alert severity="error">{t.artworkForm.loadError}</Alert>
  if (state.status === 'notFound') return <Alert severity="warning">{t.artwork.notFound}</Alert>

  return (
    <Stack spacing={5}>
      <ArtworkForm artwork={state.artwork} />
      <VariantsSection artworkId={state.artwork.id} initialVariants={state.artwork.variants} />
    </Stack>
  )
}

function ArtworkFormPage() {
  const { id } = useParams()

  return id === undefined ? <ArtworkForm artwork={null} /> : <EditArtwork key={id} id={Number(id)} />
}

export default ArtworkFormPage
