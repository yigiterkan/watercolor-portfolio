import Chip from '@mui/material/Chip'
import Stack from '@mui/material/Stack'
import { Link } from '../i18n/navigation.tsx'
import { isWhite, pigmentSlug } from './guide.ts'

type Props = { codes: string[]; highlight?: string[]; size?: 'small' | 'medium' }

// Beyazların rehberde sayfası yok; onlar bağlantısız gösterilir.
function PigmentChips({ codes, highlight = [], size = 'small' }: Props) {
  return (
    <Stack direction="row" spacing={0.5} useFlexGap sx={{ flexWrap: 'wrap' }}>
      {codes.map((code) =>
        isWhite(code) ? (
          <Chip key={code} label={code} size={size} variant="outlined" />
        ) : (
          <Chip
            key={code}
            label={code}
            size={size}
            clickable
            component={Link}
            to={`/pigments/${pigmentSlug(code)}`}
            color={highlight.includes(code) ? 'primary' : 'default'}
            variant={highlight.includes(code) ? 'filled' : 'outlined'}
          />
        ),
      )}
    </Stack>
  )
}

export default PigmentChips
