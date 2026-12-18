import type { ReactNode } from 'react'

export function AuthLayout({ title, subtitle, children }: {
  title?: string
  subtitle?: string
  children?: ReactNode
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-10 text-slate-100">
      <div className="w-full max-w-md">
        <p className="mb-6 text-center text-3xl font-bold tracking-tight">
          Wash<span className="text-sky-400">Go</span>
        </p>
          <h1 className="text-xl font-semibold">{title}</h1>
          <p className="mb-6 mt-1 text-sm text-slate-400">{subtitle}</p>
          {children}
        </div>
    </main>
  )
}

export const inputClass =
  'w-full scheme-dark rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-400 outline-none ' +
  'focus:border-sky-400 focus:ring-1 focus:ring-sky-400'

export const buttonClass =
  'w-full rounded-lg bg-sky-500 py-2.5 text-sm font-semibold text-slate-950 transition ' +
  'hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-60'
