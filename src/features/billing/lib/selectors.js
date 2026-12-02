import { greetingForName, resolveMessage } from './messages.js'
import { normalizeContactLog } from './contactLog.js'

export function buildBlockOptions(parsed) {
  return [
    { id: 'all', label: 'Semua Instansi/Blok' },
    ...(parsed?.blocks ?? []).map((block) => ({ id: block.id, label: block.label })),
  ]
}

/**
 * Objek klien dipertahankan selama datanya tidak berubah supaya React.memo
 * pada ClientCard benar-benar melewati render kartu yang tidak terpengaruh.
 */
export function deriveClientsWithCache({
  cache,
  baseClients,
  overrides,
  contactedMap,
  paymentMap,
  scopePrefix,
  greetingMode,
  bankText,
}) {
  const nextCache = new Map()

  const clients = baseClients.map((client) => {
    const id = client.id
    const override = overrides[id]
    const clientKey = `${scopePrefix}${encodeURIComponent(String(id))}`
    const rawContact = contactedMap[clientKey]
    const rawPayment = paymentMap[clientKey]
    const cached = cache.get(id)

    if (
      cached &&
      cached.base === client &&
      cached.override === override &&
      cached.rawContact === rawContact &&
      cached.rawPayment === rawPayment &&
      cached.greetingMode === greetingMode &&
      cached.bankText === bankText
    ) {
      nextCache.set(id, cached)
      return cached.client
    }

    const effectiveName = override?.name ?? client.displayName
    const greeting =
      override?.greeting ?? (greetingMode === 'auto' ? greetingForName(effectiveName) : greetingMode)
    const contactLog = normalizeContactLog(rawContact)
    const isPaid = rawPayment ? rawPayment === 'paid' : client.isPaid
    const status = isPaid ? 'paid' : client.dueStatus
    const ket = isPaid ? client.ket || (rawPayment === 'paid' ? 'Lunas manual' : '') : ''
    const messageSource = { ...client, isPaid, status, ket }
    const nextClient = {
      ...client,
      greeting,
      override,
      contactLog,
      isPaid,
      status,
      ket,
      isContacted: Boolean(contactLog),
      message: resolveMessage(messageSource, { ...override, greeting }, bankText),
    }

    nextCache.set(id, {
      base: client,
      override,
      rawContact,
      rawPayment,
      greetingMode,
      bankText,
      client: nextClient,
    })
    return nextClient
  })

  return { clients, cache: nextCache }
}

export function filterClients(clients, statusTab, needle) {
  return clients.filter((client) => {
    if (statusTab === 'untagged' && (client.isPaid || client.isContacted)) return false
    if (statusTab === 'tagged' && (client.isPaid || !client.isContacted)) return false
    if (statusTab === 'unpaid' && client.isPaid) return false
    if (statusTab === 'paid' && !client.isPaid) return false
    if (!needle) return true
    return [
      client.displayName,
      client.override?.name,
      client.nameRaw,
      client.spk,
      client.bagian,
      client.blockLabel,
      client.instansi,
      client.phone,
    ]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(needle))
  })
}

export function computeStats(clients, filtered, parsed) {
  const paid = clients.filter((client) => client.isPaid).length
  const contacted = clients.filter((client) => client.isContacted && !client.isPaid).length
  const untagged = clients.filter((client) => !client.isPaid && !client.isContacted).length
  const overdue = clients.filter((client) => client.status === 'overdue' && !client.isContacted).length

  return {
    blocks: parsed?.blocks.length || 0,
    shown: filtered.length,
    totalShown: filtered.reduce((sum, client) => sum + client.amount, 0),
    totalAll: clients.reduce((sum, client) => sum + client.amount, 0),
    total: clients.length,
    paid,
    contacted,
    untagged,
    unpaid: clients.length - paid,
    overdue,
  }
}
