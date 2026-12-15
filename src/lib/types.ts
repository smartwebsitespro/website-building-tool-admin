export type BuildType = 'worker' | 'wordpress' | 'woocommerce'

export interface Project {
  slug: string
  name: string
  build_type: BuildType
  location_id: string | null
  domain: string | null
  logo_url?: string | null
  status: 'active' | 'suspended'
  modules: string[]
  connected: boolean
  pit_set_at: number | null
  client_can_replace_pit: boolean
  created_at: number
  updated_at: number
}

export interface ClientUser {
  id: number
  email: string
  name: string | null
  created_at: number
  last_login: number | null
  invited: number
}

export interface AuditEntry {
  id: number
  ts: number
  actor: string
  action: string
  project_slug: string | null
  detail: string | null
}

export interface Invite {
  email: string
  code: string
  expires_in: number
}

export interface CheckItem {
  id: string
  label: string
  ok: boolean
  status: number
  detail: string
}

export interface CheckResult {
  summary: string
  checks: CheckItem[]
}
