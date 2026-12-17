import logoBrancaUrl from '../../img/logo_branca.svg'
import logoVerdeUrl from '../../img/logo_verde.svg'

type Variant = 'on-dark' | 'on-light'
type Mode = 'lockup' | 'mark'

type Props = {
  /** lockup = símbolo + wordmark oficial; mark = hexágono isolado */
  mode?: Mode
  variant?: Variant
  /** Altura em px. */
  height?: number
  className?: string
  title?: string
}

/** Marca oficial (assets em frontend/img). */
export function BrandMark({
  mode = 'mark',
  variant = 'on-dark',
  height = 36,
  className,
  title = 'Aquele Trem',
}: Props) {
  if (mode === 'lockup') {
    const src = variant === 'on-dark' ? logoBrancaUrl : logoVerdeUrl
    return (
      <img
        src={src}
        alt={title}
        className={className}
        height={height}
        style={{ height, width: 'auto', maxWidth: '100%', display: 'block' }}
      />
    )
  }

  // Hexágono oficial — stroke branco ou brand conforme o fundo.
  const stroke = variant === 'on-dark' ? '#FFFFFF' : '#21483B'
  return (
    <svg
      className={className}
      width={height}
      height={height}
      viewBox="0 0 56 66"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={title}
    >
      <title>{title}</title>
      <g transform="translate(2 2)" fill="none" stroke={stroke} strokeWidth="4.5" strokeLinejoin="round">
        <path d="M4 48 L4 18 L28 4 L52 18 L52 48 L28 62 Z M4 33 L28 19 L52 33 M28 19 V62 M4 48 L28 34 L52 48" />
      </g>
    </svg>
  )
}
