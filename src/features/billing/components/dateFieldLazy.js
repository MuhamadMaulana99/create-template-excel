import { lazy } from 'react'

/** Date picker dimuat terpisah agar bundle halaman awal tetap ringan. */
export const DateField = lazy(() => import('./DateField.jsx'))

export const preloadDateField = () => import('./DateField.jsx')
