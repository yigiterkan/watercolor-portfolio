import { useEffect, useState } from 'react'
import AddIcon from '@mui/icons-material/Add'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogContentText from '@mui/material/DialogContentText'
import DialogTitle from '@mui/material/DialogTitle'
import IconButton from '@mui/material/IconButton'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TablePagination from '@mui/material/TablePagination'
import TableRow from '@mui/material/TableRow'
import Typography from '@mui/material/Typography'
import { deleteArtwork, getArtworks, type Artwork } from '../../api/artworks.ts'
import { ApiError } from '../../api/client.ts'
import ArtworkImage from '../../components/ArtworkImage.tsx'
import Loading from '../../components/Loading.tsx'
import { useI18n } from '../../i18n/index.ts'
import { Link } from '../../i18n/navigation.tsx'
import type { Messages } from '../../i18n/tr.ts'
import { priceSummary } from '../../utils/variant.ts'

function describeVariants(artwork: Artwork, t: Messages) {
  const parts: string[] = []
  if (artwork.variants.some((variant) => variant.type === 'Original')) parts.push(t.variantTypes.Original)
  const prints = artwork.variants.filter((variant) => variant.type === 'Print').length
  if (prints > 0) parts.push(t.adminArtworks.prints(prints))
  return parts.join(', ')
}

function AdminArtworksPage() {
  const { t, formatPrice } = useI18n()
  const [artworks, setArtworks] = useState<Artwork[] | null>(null)
  const [totalCount, setTotalCount] = useState(0)
  const [page, setPage] = useState(0) // TablePagination 0'dan, API 1'den sayar.
  const [pageSize, setPageSize] = useState(10)
  const [reloadKey, setReloadKey] = useState(0)
  const [loadError, setLoadError] = useState(false)
  const [toDelete, setToDelete] = useState<Artwork | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    getArtworks({ page: page + 1, pageSize })
      .then((result) => {
        if (cancelled) return
        // Son sayfadaki son eser silindiyse bir önceki sayfaya dön.
        if (result.items.length === 0 && page > 0) {
          setPage(page - 1)
          return
        }
        setArtworks(result.items)
        setTotalCount(result.totalCount)
      })
      .catch(() => {
        if (!cancelled) setLoadError(true)
      })
    return () => {
      cancelled = true
    }
  }, [page, pageSize, reloadKey])

  const handleDelete = async () => {
    if (!toDelete) return

    setDeleting(true)
    setDeleteError(null)
    try {
      await deleteArtwork(toDelete.id)
      setReloadKey((key) => key + 1)
    } catch (err) {
      setDeleteError(
        err instanceof ApiError && err.status === 409
          ? t.adminArtworks.deleteConflict(toDelete.title)
          : t.adminArtworks.deleteFailed(toDelete.title),
      )
    }
    setDeleting(false)
    setToDelete(null)
  }

  return (
    <Stack spacing={2}>
      <Stack direction="row" sx={{ justifyContent: 'flex-end' }}>
        <Button component={Link} to="/admin/artworks/new" variant="contained" startIcon={<AddIcon />}>
          {t.adminArtworks.newArtwork}
        </Button>
      </Stack>
      {deleteError && (
        <Alert severity="error" onClose={() => setDeleteError(null)}>
          {deleteError}
        </Alert>
      )}
      {loadError ? (
        <Alert severity="error">{t.adminArtworks.loadError}</Alert>
      ) : !artworks ? (
        <Loading />
      ) : artworks.length === 0 ? (
        <Typography color="text.secondary">{t.adminArtworks.empty}</Typography>
      ) : (
        <TableContainer component={Paper} variant="outlined">
          <Table size="small" aria-label={t.admin.artworks}>
            <TableHead>
              <TableRow>
                <TableCell>{t.adminArtworks.artwork}</TableCell>
                <TableCell>{t.adminArtworks.options}</TableCell>
                <TableCell align="right">{t.common.price}</TableCell>
                <TableCell align="right">{t.adminArtworks.totalStock}</TableCell>
                <TableCell align="right">{t.common.actions}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {artworks.map((artwork) => (
                <TableRow key={artwork.id}>
                  <TableCell sx={{ minWidth: 200 }}>
                    <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                      <Box sx={{ width: 56, flexShrink: 0, borderRadius: 1, overflow: 'hidden' }}>
                        <ArtworkImage artwork={artwork} />
                      </Box>
                      <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>
                        {artwork.title}
                      </Typography>
                    </Stack>
                  </TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>
                    {artwork.variants.length === 0 ? (
                      <Typography variant="body2" color="warning.main">
                        {t.adminArtworks.noOptions}
                      </Typography>
                    ) : (
                      describeVariants(artwork, t)
                    )}
                  </TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                    {priceSummary(artwork, formatPrice) ?? '—'}
                  </TableCell>
                  <TableCell align="right">
                    {artwork.variants.reduce((sum, variant) => sum + variant.stock, 0)}
                  </TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                    <IconButton
                      component={Link}
                      to={`/admin/artworks/${artwork.id}/edit`}
                      aria-label={t.adminArtworks.edit(artwork.title)}
                    >
                      <EditOutlinedIcon />
                    </IconButton>
                    <IconButton aria-label={t.adminArtworks.remove(artwork.title)} onClick={() => setToDelete(artwork)}>
                      <DeleteOutlineIcon />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <TablePagination
            component="div"
            count={totalCount}
            page={page}
            onPageChange={(_, newPage) => setPage(newPage)}
            rowsPerPage={pageSize}
            onRowsPerPageChange={(event) => {
              setPageSize(Number(event.target.value))
              setPage(0)
            }}
            rowsPerPageOptions={[10, 25, 50]}
            labelRowsPerPage={t.common.rowsPerPage}
            labelDisplayedRows={t.common.displayedRows}
          />
        </TableContainer>
      )}
      <Dialog open={toDelete !== null} onClose={() => !deleting && setToDelete(null)}>
        <DialogTitle>{t.adminArtworks.confirmTitle}</DialogTitle>
        <DialogContent>
          <DialogContentText>{toDelete && t.adminArtworks.confirmText(toDelete.title)}</DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setToDelete(null)} disabled={deleting}>
            {t.common.cancel}
          </Button>
          <Button onClick={handleDelete} color="error" variant="contained" disabled={deleting}>
            {deleting ? t.common.deleting : t.common.delete}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}

export default AdminArtworksPage
