import SiteActions from './SiteActions'
import GridSection from './GridSection'
import './quiet-opener.css'

const translations = {
  "en": {
    "label": "Independent design studio",
    "title": "Brand and digital design",
    "body": "We build visual identities and websites for teams bringing a new product to market.",
    "primary": "Start a project",
    "secondary": "Request portfolio"
  },
  "ru": {
    "label": "Независимая дизайн-студия",
    "title": "Брендинг и цифровой дизайн",
    "body": "Создаём айдентику и сайты для команд, которые выводят на рынок новый продукт.",
    "primary": "Начать проект",
    "secondary": "Запросить портфолио"
  },
  "ar": {
    "label": "استوديو تصميم مستقل",
    "title": "تصميم الهوية والتجارب الرقمية",
    "body": "نصمّم الهويات البصرية والمواقع للفرق التي تطلق منتجات جديدة في السوق.",
    "primary": "ابدأ مشروعًا",
    "secondary": "اطلب ملف الأعمال"
  },
  "zh": {
    "label": "独立设计工作室",
    "title": "品牌与数字设计",
    "body": "我们为将新产品推向市场的团队设计视觉识别和网站。",
    "primary": "启动项目",
    "secondary": "索取作品集"
  }
}

export default function QuietOpener({ locale = 'en' } = {}) {
  const copy = translations[locale.split('-')[0]] ?? translations.en
  if (true) {
    return (
      <GridSection motion={false} layout="quiet-opener" title="Quiet opener" product="sites">
        <div className="band-grid">
          <div className="band-cell opener-intro" style={{ gridColumn: '1 / span 7', justifyContent: 'center' }}>
            <small className="label">{copy.label}</small>
            <h2 className="title">{copy.title}</h2>
            <p className="body">{copy.body}</p>
            <SiteActions
              primaryFirst
              primary={{ label: copy.primary, href: 'mailto:hello@example.com?subject=New%20project' }}
              secondary={{ label: copy.secondary, href: 'mailto:hello@example.com?subject=Portfolio' }}
            />
          </div>
        </div>
      </GridSection>
    )
  }
  return (
    <GridSection motion={false} layout="quiet-opener" title={'Quiet opener'} product="sites">
      <div className="band-grid" style={{ gridTemplateRows: '2fr 1fr' }}>
        <div
          className="band-cell bk display"
          style={{ gridColumnStart: '1', gridColumnEnd: 'span 8', gridRowStart: '1', gridRowEnd: 'span 1' }}
        >
          <h2 className="title">{'One screen, one thing'}</h2>
        </div>
        <div
          className="band-cell bk"
          style={{ gridColumnStart: '5', gridColumnEnd: 'span 4', gridRowStart: '2', gridRowEnd: 'span 1' }}
        >
          <h3 className="note">{'Nothing else is on the screen.'}</h3>
          <p className="caption">{'Give the opening claim room to breathe.'}</p>
        </div>
      </div>
    </GridSection>
  )
}
