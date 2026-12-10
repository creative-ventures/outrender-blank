import { siteTitle } from '@/app/site-settings'
import binding from '../../../.outrender-project.json'
import defaults from './default-logos.json'
import { showsRegisteredMark } from './registered'
import ChromeFooter from './ChromeFooter'

export default function FooterCompact(props) {
  return <ChromeFooter {...props} name={siteTitle} registered={showsRegisteredMark(binding.design, defaults.lockup)} wordmark={false}
    credit={{ brand: 'Outrender', href: 'https://www.outrender.net/' }} />
}
