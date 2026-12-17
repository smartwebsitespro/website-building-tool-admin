// WooCard.tsx (superadmin, src/components)
// v0.4.0 | 12/16/2026 10:22 PM PST -- 'Find my ids' button in the Website traffic box (needs worker v0.8.4): paste only the API token and it fills in the zone id, account id and Web Analytics site tag.
// v0.3.0 | 12/16/2026 9:52 PM PST -- new 'Website traffic (Cloudflare)' box (needs worker v0.8.3): API token and zone id (and optionally the account id and Web Analytics site tag for real-visitor numbers), a test button, and remove.
// v0.2.0 | 12/16/2026 9:17 PM PST -- new 'Read/write key' box (needs worker v0.8.1): a second store key, kept separate, that lets the client portal's Store tool change price and stock. Save or remove it here.
// v0.1.0 | 12/16/2026 8:32 PM PST -- WooCommerce sync and monitor card for a project (needs worker v0.8.0). Connect the store (key and secret are sent once and never shown again), test it (read only), create the order alerts in the store, check and set up the CRM contact fields, check one order without writing anything, switch between Watch only and Sync, run the monitor, see alerts and recent orders.
import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../lib/session'
import type { Project } from '../lib/types'
import { Badge, Button, Card, Field, Notice, formatTime, inputClass } from './ui'

interface Thresholds {
  not_exported_hours: number
  not_shipped_hours: number
  failed_per_hour: number
}
interface Woo {
  connected: boolean
  store_url?: string
  cutoff?: string
  mode?: 'watch' | 'sync'
  thresholds?: Thresholds
  hook_url?: string
  hooks_created?: number
  fields_ready?: boolean
  write_key?: boolean
  traffic?: boolean
  traffic_people?: boolean
  last_test_at?: number | null
  last_test_ok?: boolean | null
  last_test_note?: string | null
  last_monitor_at?: number | null
  orders_tracked?: number
  crm_states?: Record<string, number>
  open_alerts?: number
  alerts_received_24h?: number
  project_has_crm_token?: boolean
}
interface AlertRow {
  kind: string
  ref: string
  detail: string
  first_seen: number
  last_seen: number
  resolved: number
}
interface OrderRow {
  order_id: number
  status: string
  total: number
  date_created: string
  counted: number
  exported: number
  crm_state: string | null
  attempts: number
  last_error: string | null
  updated_at: number
}

const KIND_LABEL: Record<string, string> = {
  not_exported: 'Not sent to ShipStation',
  not_shipped: 'Sent but not shipped',
  failed_spike: 'Failed payments spike',
  email_failed: 'Order email failed',
  hook_off: 'Order alert switched off',
  hook_missing: 'Order alerts missing',
}

export default function WooCard({ project }: { project: Project }) {
  const { call } = useAuth()
  const slug = project.slug
  const base = `/admin/projects/${slug}/woo`
  const [woo, setWoo] = useState<Woo | null>(null)
  const [alerts, setAlerts] = useState<AlertRow[]>([])
  const [orders, setOrders] = useState<OrderRow[]>([])
  const [storeUrl, setStoreUrl] = useState('')
  const [ck, setCk] = useState('')
  const [cs, setCs] = useState('')
  const [wk, setWk] = useState('')
  const [ws, setWs] = useState('')
  const [cfTok, setCfTok] = useState('')
  const [cfZone, setCfZone] = useState('')
  const [cfAcc, setCfAcc] = useState('')
  const [cfSite, setCfSite] = useState('')
  const [cutoff, setCutoff] = useState('2026-12-11')
  const [orderId, setOrderId] = useState('')
  const [lim, setLim] = useState<Thresholds>({ not_exported_hours: 12, not_shipped_hours: 72, failed_per_hour: 10 })
  const [busy, setBusy] = useState('')
  const [lines, setLines] = useState<string[]>([])
  const [notice, setNotice] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)

  const load = useCallback(async () => {
    try {
      const r = await call<{ woo: Woo }>('GET', base)
      setWoo(r.woo)
      if (r.woo.connected) {
        setStoreUrl(r.woo.store_url ?? '')
        setCutoff(r.woo.cutoff ?? '2026-12-11')
        if (r.woo.thresholds) setLim(r.woo.thresholds)
        const a = await call<{ alerts: AlertRow[] }>('GET', base + '/alerts')
        setAlerts(a.alerts)
        const o = await call<{ orders: OrderRow[] }>('GET', base + '/orders')
        setOrders(o.orders)
      }
    } catch (e) {
      setNotice({ tone: 'error', text: e instanceof Error ? e.message : 'Could not load the store settings' })
    }
  }, [base, call])

  useEffect(() => {
    void load()
  }, [load])

  const act = async (name: string, fn: () => Promise<string[] | string | void>) => {
    setBusy(name)
    setNotice(null)
    setLines([])
    try {
      const out = await fn()
      if (Array.isArray(out)) setLines(out)
      else if (typeof out === 'string') setLines([out])
      await load()
    } catch (e) {
      setNotice({ tone: 'error', text: e instanceof Error ? e.message : 'That did not work' })
    } finally {
      setBusy('')
    }
  }

  const saveConnection = () =>
    act('save', async () => {
      await call('PUT', base + '/connection', { store_url: storeUrl, consumer_key: ck, consumer_secret: cs, cutoff })
      setCk('')
      setCs('')
      setNotice({ tone: 'ok', text: 'Store connection saved. The key and secret are stored encrypted and cannot be read back.' })
    })

  const findIds = () =>
    act('cffind', async () => {
      const r = await call<{ zone: { id: string; name: string; account_id: string | null } | null; site: string | null; message: string | null; sites_message: string | null }>('POST', base + '/traffic-find', { api_token: cfTok })
      if (r.zone) {
        setCfZone(r.zone.id)
        if (r.zone.account_id) setCfAcc(r.zone.account_id)
      }
      if (r.site) setCfSite(r.site)
      return [
        r.zone ? 'Found ' + r.zone.name + ' and filled in the zone id and account id.' : r.message ?? 'No matching site was found.',
        r.site ? 'Found the Web Analytics site tag.' : r.sites_message ?? '',
        r.zone ? 'Now press Save Cloudflare details.' : '',
      ].filter(Boolean)
    })

  const saveTraffic = () =>
    act('cfsave', async () => {
      await call('PUT', base + '/traffic', { api_token: cfTok, zone_id: cfZone, account_id: cfAcc, site_tag: cfSite })
      setCfTok('')
      setNotice({ tone: 'ok', text: 'Cloudflare details saved (the token is encrypted). Use the test button to check them.' })
    })

  const testTraffic = () =>
    act('cftest', async () => {
      const r = await call<{ zone: { ok: boolean; days?: number; message?: string }; people: { ok: boolean; days?: number; message?: string } | null }>('POST', base + '/traffic-test', {})
      return [
        r.zone.ok ? 'All-traffic numbers work.' : 'All-traffic numbers failed: ' + (r.zone.message ?? ''),
        r.people === null ? 'Real-visitor numbers are not set up (optional).' : r.people.ok ? 'Real-visitor numbers work.' : 'Real-visitor numbers failed: ' + (r.people.message ?? ''),
      ]
    })

  const removeTraffic = () => {
    if (!window.confirm('Remove the saved Cloudflare details? The Website traffic tab will stop showing numbers.')) return
    return act('cfoff', async () => {
      await call('PUT', base + '/traffic', { remove: true })
      setNotice({ tone: 'ok', text: 'Cloudflare details removed.' })
    })
  }

  const saveWriteKey = () =>
    act('wkey', async () => {
      await call('PUT', base + '/write-key', { consumer_key: wk, consumer_secret: ws })
      setWk('')
      setWs('')
      setNotice({ tone: 'ok', text: 'Read/write key saved (encrypted). The portal Store tool can now change price and stock.' })
    })

  const removeWriteKey = () => {
    if (!window.confirm('Remove the read/write key? The portal Store tool will stop being able to edit products.')) return
    return act('wkeyoff', async () => {
      await call('PUT', base + '/write-key', { remove: true })
      setNotice({ tone: 'ok', text: 'Read/write key removed.' })
    })
  }

  const testStore = () =>
    act('test', async () => {
      const r = await call<{ store_reachable: boolean; counts: Record<string, number | null>; note: string }>('POST', base + '/test', {})
      return [
        r.store_reachable ? 'The store answered. ' + r.note : 'The store did not answer fully: ' + r.note,
        ...Object.keys(r.counts).map(k => `${k.replace('_', ' ')}: ${r.counts[k] ?? 'refused'}`),
      ]
    })

  const makeHooks = () => {
    if (!window.confirm('This creates two order alerts (order created, order updated) in the store. Continue?')) return
    return act('hooks', async () => {
      const r = await call<{ hook_url: string; steps: { topic: string; action: string; ok: boolean }[] }>('POST', base + '/webhooks', { confirm: true })
      return r.steps.map(s => `${s.topic}: ${s.action}`)
    })
  }

  const crmCheck = () =>
    act('crmcheck', async () => {
      const r = await call<{ crm_reachable: boolean; location_name: string | null; location_error: string | null; fields: { ready?: boolean; missing?: string[]; error?: string } }>('POST', base + '/crm-check', {})
      const out = [r.crm_reachable ? `CRM location reached: ${r.location_name ?? 'ok'}` : `CRM location not reached: ${r.location_error ?? ''}`]
      if (r.fields.error) out.push(r.fields.error)
      else out.push(r.fields.ready ? 'All five contact fields exist.' : 'Missing contact fields: ' + (r.fields.missing ?? []).join(', '))
      return out
    })

  const crmSetup = () => {
    if (!window.confirm('This creates the missing "Woo ..." contact fields in the CRM. Continue?')) return
    return act('crmsetup', async () => {
      const r = await call<{ steps: { field: string; created: boolean; note: string }[]; fields_ready: boolean }>('POST', base + '/crm-setup', { confirm: true })
      return [...r.steps.map(s => `${s.field}: ${s.created ? 'created' : 'not created ' + s.note}`), r.fields_ready ? 'Fields are ready.' : 'Fields are not ready yet.']
    })
  }

  const dryRun = () =>
    act('dry', async () => {
      const r = await call<{ order: { id: number; status: string; created: string; total: string; email: string; exported_to_shipstation: boolean }; plan: string }>('POST', base + '/dry-run', { order_id: Number(orderId) })
      return [
        `Order ${r.order.id}: ${r.order.status}, $${r.order.total}, placed ${r.order.created}, customer ${r.order.email}, sent to ShipStation: ${r.order.exported_to_shipstation ? 'yes' : 'no'}`,
        'What would happen: ' + r.plan,
        'Nothing was written.',
      ]
    })

  const setMode = (mode: 'watch' | 'sync') => {
    if (mode === 'sync' && !window.confirm('Sync mode creates and updates contacts in the CRM for every new paid order from the cutoff date. Switch it on?')) return
    return act('mode', async () => {
      await call('PUT', base + '/settings', { mode, confirm: true })
      setNotice({ tone: 'ok', text: mode === 'sync' ? 'Sync mode is ON.' : 'Watch-only mode is ON. The CRM is not touched.' })
    })
  }

  const saveLimits = () =>
    act('limits', async () => {
      await call('PUT', base + '/settings', { cutoff, thresholds: lim })
      setNotice({ tone: 'ok', text: 'Cutoff date and alert limits saved.' })
    })

  const runMonitor = () =>
    act('monitor', async () => {
      const r = await call<{ found: { kind: string; ref: string; detail: string }[]; notes: string[]; not_available: string }>('POST', base + '/monitor', {})
      return [
        r.found.length ? `${r.found.length} thing(s) need a look (listed below).` : 'Nothing needs a look right now.',
        ...r.notes,
        'Not covered yet: ' + r.not_available,
      ]
    })

  const resync = () =>
    act('resync', async () => {
      const r = await call<{ result: { tried: number; ok: number; failed: number } }>('POST', base + '/resync', {})
      return [`Tried ${r.result.tried}, repaired ${r.result.ok}, still failing ${r.result.failed}.`]
    })

  if (!woo) return <Card title="WooCommerce sync and monitor">{notice ? <Notice tone={notice.tone}>{notice.text}</Notice> : <p className="text-sm text-slate-400">Loading</p>}</Card>

  const connected = woo.connected
  const open = alerts.filter(a => !a.resolved)
  const sync = woo.mode === 'sync'

  return (
    <Card
      title="WooCommerce sync and monitor"
      actions={connected ? <Badge tone={sync ? 'green' : 'amber'}>{sync ? 'Sync mode' : 'Watch only'}</Badge> : <Badge tone="slate">Not connected</Badge>}
    >
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}

      <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">1. Store connection</h3>
      <div className="grid gap-x-4 sm:grid-cols-2">
        <Field label="Store address" hint="Full https address, for example https://www.westcoastbelts.com">
          <input className={inputClass} value={storeUrl} onChange={e => setStoreUrl(e.target.value)} placeholder="https://" />
        </Field>
        <Field label="Count orders from this date" hint="Orders placed before this day are ignored">
          <input className={inputClass} value={cutoff} onChange={e => setCutoff(e.target.value)} placeholder="2026-12-11" />
        </Field>
        <Field label="Consumer key" hint={connected ? 'Saved. Leave empty to keep it.' : 'Starts with ck_'}>
          <input className={inputClass} type="password" autoComplete="off" value={ck} onChange={e => setCk(e.target.value)} />
        </Field>
        <Field label="Consumer secret" hint={connected ? 'Saved. Leave empty to keep it.' : 'Starts with cs_'}>
          <input className={inputClass} type="password" autoComplete="off" value={cs} onChange={e => setCs(e.target.value)} />
        </Field>
      </div>
      <div className="mb-5 flex flex-wrap gap-2">
        <Button busy={busy === 'save'} onClick={saveConnection}>Save connection</Button>
        {connected && <Button variant="secondary" busy={busy === 'test'} onClick={testStore}>Test the store (read only)</Button>}
      </div>
      {connected && (
        <div className="mb-5 rounded-lg border border-slate-200 bg-slate-50 p-3">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-600">
            Read/write key for the portal Store tool (price and stock edits) {woo.write_key ? <Badge tone="green">saved</Badge> : <Badge tone="slate">not set</Badge>}
          </div>
          <div className="grid gap-x-4 sm:grid-cols-2">
            <Field label="Read/write key" hint="Starts with ck_. Make it a different key from the read-only one.">
              <input className={inputClass} type="password" autoComplete="off" value={wk} onChange={e => setWk(e.target.value)} />
            </Field>
            <Field label="Read/write secret" hint="Starts with cs_">
              <input className={inputClass} type="password" autoComplete="off" value={ws} onChange={e => setWs(e.target.value)} />
            </Field>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" busy={busy === 'wkey'} disabled={!wk || !ws} onClick={saveWriteKey}>Save read/write key</Button>
            {woo.write_key && <Button variant="danger" busy={busy === 'wkeyoff'} onClick={removeWriteKey}>Remove it</Button>}
          </div>
        </div>
      )}

      {connected && (
        <>
          <div className="mb-5 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-600">
              Website traffic (Cloudflare) {woo.traffic ? <Badge tone="green">saved</Badge> : <Badge tone="slate">not set</Badge>} {woo.traffic_people && <Badge tone="blue">real visitors on</Badge>}
            </div>
            <p className="mb-2 text-xs text-slate-500">Paste the API token, then press Find my ids. It fills in the zone id, account id and Web Analytics site tag for you (the last two are optional and add real-visitor numbers). Then press Save.</p>
            <div className="grid gap-x-4 sm:grid-cols-2">
              <Field label="API token"><input className={inputClass} type="password" autoComplete="off" value={cfTok} onChange={e => setCfTok(e.target.value)} /></Field>
              <Field label="Zone id"><input className={inputClass} value={cfZone} onChange={e => setCfZone(e.target.value)} placeholder="32 letters and numbers" /></Field>
              <Field label="Account id (optional)"><input className={inputClass} value={cfAcc} onChange={e => setCfAcc(e.target.value)} placeholder="32 letters and numbers" /></Field>
              <Field label="Web Analytics site tag (optional)"><input className={inputClass} value={cfSite} onChange={e => setCfSite(e.target.value)} placeholder="32 letters and numbers" /></Field>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" busy={busy === 'cffind'} disabled={!cfTok && !woo.traffic} onClick={findIds}>Find my ids</Button>
              <Button variant="secondary" busy={busy === 'cfsave'} disabled={!cfTok || !cfZone} onClick={saveTraffic}>Save Cloudflare details</Button>
              {woo.traffic && <Button variant="secondary" busy={busy === 'cftest'} onClick={testTraffic}>Test it</Button>}
              {woo.traffic && <Button variant="danger" busy={busy === 'cfoff'} onClick={removeTraffic}>Remove</Button>}
            </div>
          </div>

          <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">2. Order alerts from the store</h3>
          <p className="mb-2 text-sm text-slate-600">
            {woo.hooks_created ? `${woo.hooks_created} order alert(s) created.` : 'No order alerts created yet.'} Receiver address: <code className="text-xs">{woo.hook_url}</code>. Alerts received in the last 24 hours: <b>{woo.alerts_received_24h ?? 0}</b>.
          </p>
          <div className="mb-5"><Button variant="secondary" busy={busy === 'hooks'} onClick={makeHooks}>Create or repair the order alerts</Button></div>

          <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">3. CRM</h3>
          <p className="mb-2 text-sm text-slate-600">
            CRM token: {woo.project_has_crm_token ? 'saved' : 'missing (add it in the Overview card)'}. Contact fields: {woo.fields_ready ? 'ready' : 'not set up'}.
          </p>
          <div className="mb-5 flex flex-wrap gap-2">
            <Button variant="secondary" busy={busy === 'crmcheck'} onClick={crmCheck}>Check the CRM (read only)</Button>
            <Button variant="secondary" busy={busy === 'crmsetup'} onClick={crmSetup}>Create the contact fields</Button>
          </div>

          <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">4. Check one order (writes nothing)</h3>
          <div className="mb-5 flex flex-wrap items-end gap-2">
            <div className="w-40"><input className={inputClass} value={orderId} onChange={e => setOrderId(e.target.value)} placeholder="Order number" /></div>
            <Button variant="secondary" busy={busy === 'dry'} disabled={!orderId} onClick={dryRun}>Show what would happen</Button>
          </div>

          <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">5. Mode</h3>
          <p className="mb-2 text-sm text-slate-600">
            Watch only logs orders and watches for problems; the CRM is never touched. Sync creates or updates a CRM contact for each new <b>paid</b> order and sets tags the CRM workflows listen for.
          </p>
          <div className="mb-5 flex flex-wrap gap-2">
            <Button variant={sync ? 'secondary' : 'primary'} busy={busy === 'mode'} disabled={!sync} onClick={() => setMode('watch')}>Watch only</Button>
            <Button variant={sync ? 'primary' : 'secondary'} busy={busy === 'mode'} disabled={sync || !woo.fields_ready} onClick={() => setMode('sync')}>Switch sync on</Button>
            {sync && <Button variant="secondary" busy={busy === 'resync'} onClick={resync}>Retry failed syncs</Button>}
          </div>

          <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">6. Monitor</h3>
          <div className="grid gap-x-4 sm:grid-cols-3">
            <Field label="Not sent to ShipStation after (hours)">
              <input className={inputClass} type="number" min={1} value={lim.not_exported_hours} onChange={e => setLim({ ...lim, not_exported_hours: Number(e.target.value) })} />
            </Field>
            <Field label="Sent but still Processing after (hours)">
              <input className={inputClass} type="number" min={1} value={lim.not_shipped_hours} onChange={e => setLim({ ...lim, not_shipped_hours: Number(e.target.value) })} />
            </Field>
            <Field label="Failed payments per hour that raise an alert">
              <input className={inputClass} type="number" min={1} value={lim.failed_per_hour} onChange={e => setLim({ ...lim, failed_per_hour: Number(e.target.value) })} />
            </Field>
          </div>
          <div className="mb-3 flex flex-wrap gap-2">
            <Button variant="secondary" busy={busy === 'limits'} onClick={saveLimits}>Save cutoff date and limits</Button>
            <Button busy={busy === 'monitor'} onClick={runMonitor}>Run the monitor now</Button>
          </div>
          <p className="mb-3 text-xs text-slate-400">Last monitor run: {formatTime(woo.last_monitor_at ?? null)}. It also runs by itself about every 15 minutes.</p>

          {lines.length > 0 && (
            <div className="mb-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
              {lines.map((l, i) => <div key={i}>{l}</div>)}
            </div>
          )}

          <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Alerts ({open.length} open)</h3>
          {alerts.length === 0 ? <p className="mb-4 text-sm text-slate-400">No alerts yet.</p> : (
            <div className="mb-4 divide-y divide-slate-100 rounded-lg border border-slate-200">
              {alerts.slice(0, 15).map(a => (
                <div key={a.kind + a.ref} className="flex flex-wrap items-center gap-2 px-3 py-2 text-sm">
                  <Badge tone={a.resolved ? 'slate' : 'red'}>{a.resolved ? 'Resolved' : 'Open'}</Badge>
                  <b>{KIND_LABEL[a.kind] ?? a.kind}</b>
                  <span className="text-slate-500">{a.ref.length < 12 && /^\d+$/.test(a.ref) ? 'order ' + a.ref : ''}</span>
                  <span className="text-slate-600">{a.detail}</span>
                  <span className="ml-auto text-xs text-slate-400">{formatTime(a.last_seen)}</span>
                </div>
              ))}
            </div>
          )}

          <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Recent orders ({woo.orders_tracked ?? 0} tracked)</h3>
          {orders.length === 0 ? <p className="text-sm text-slate-400">No orders received yet.</p> : (
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500">
                  <tr><th className="px-3 py-2">Order</th><th className="px-3 py-2">Status</th><th className="px-3 py-2">Total</th><th className="px-3 py-2">Paid</th><th className="px-3 py-2">ShipStation</th><th className="px-3 py-2">CRM</th><th className="px-3 py-2">Updated</th></tr>
                </thead>
                <tbody>
                  {orders.slice(0, 20).map(o => (
                    <tr key={o.order_id} className="border-t border-slate-100">
                      <td className="px-3 py-2 font-medium">{o.order_id}</td>
                      <td className="px-3 py-2">{o.status}</td>
                      <td className="px-3 py-2">${o.total.toFixed(2)}</td>
                      <td className="px-3 py-2">{o.counted ? 'yes' : 'no'}</td>
                      <td className="px-3 py-2">{o.exported ? 'sent' : '-'}</td>
                      <td className="px-3 py-2">{o.crm_state ?? '-'}{o.last_error ? ' (' + o.last_error + ')' : ''}</td>
                      <td className="px-3 py-2 text-slate-400">{formatTime(o.updated_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </Card>
  )
}
