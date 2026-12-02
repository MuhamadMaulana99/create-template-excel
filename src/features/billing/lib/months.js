const MONTH_NAMES = [
  'JANUARI',
  'FEBRUARI',
  'MARET',
  'APRIL',
  'MEI',
  'JUNI',
  'JULI',
  'AGUSTUS',
  'SEPTEMBER',
  'OKTOBER',
  'NOVEMBER',
  'DESEMBER',
]

export const MONTH_INDEX = Object.fromEntries(MONTH_NAMES.map((name, index) => [name, index]))

export const currentMonthName = () =>
  Object.keys(MONTH_INDEX).find((name) => MONTH_INDEX[name] === new Date().getMonth())
