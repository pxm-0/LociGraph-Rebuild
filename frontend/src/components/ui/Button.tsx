import type { ButtonHTMLAttributes } from "react"
import { forwardRef } from "react"

type Variant = "primary" | "ghost"

const VARIANTS: Record<Variant, string> = {
  primary: "bg-accent text-accent-ink hover:brightness-110",
  ghost: "border border-control bg-surface text-ink hover:bg-surface-hover",
}

export function buttonClass(variant: Variant = "primary"): string {
  return `inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-control px-4 text-base font-semibold ${VARIANTS[variant]}`
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", type = "button", className = "", ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={`${buttonClass(variant)} disabled:cursor-not-allowed disabled:opacity-55 ${className}`}
      {...rest}
    />
  )
})
