import {
  Link as RouterLink,
  Navigate as RouterNavigate,
  type LinkProps,
  type NavigateProps,
} from 'react-router'
import { localizeTo, useLang } from './index.ts'

export function Link(props: LinkProps) {
  const lang = useLang()
  return <RouterLink {...props} to={localizeTo(props.to, lang)} />
}

export function Navigate(props: NavigateProps) {
  const lang = useLang()
  return <RouterNavigate {...props} to={localizeTo(props.to, lang)} />
}
