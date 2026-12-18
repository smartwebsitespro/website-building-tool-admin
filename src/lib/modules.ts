// modules.ts (admin app, src/lib) | v1.3.0 | 12/17/2026 9:28 PM PST -- tool names now read Email Manager, Shop Manager and Review Manager, matching the client portal (the ids are unchanged). v1.2.0 | 12/17/2026 2:35 AM PST -- adds the Connections tool to the tick list (v1.1.0 added Reviews). Add every new tool here too, or it cannot be switched on for a project.
import type { BuildType } from './types'

export interface ModuleInfo {
  id: string
  label: string
  description: string
  builds: BuildType[]
}

export const BUILD_TYPES: { id: BuildType; label: string; hint: string }[] = [
  { id: 'worker', label: 'Worker site', hint: 'Pages served by the worker, like Packed House HQ' },
  { id: 'wordpress', label: 'WordPress site', hint: 'A WordPress site connected through The Plumbing' },
  { id: 'woocommerce', label: 'WooCommerce site', hint: 'WordPress with a WooCommerce store' },
]

export const MODULES: ModuleInfo[] = [
  { id: 'newsletter', label: 'Email Manager', description: 'Guided newsletter sending', builds: ['worker', 'wordpress', 'woocommerce'] },
  { id: 'site-settings', label: 'Site settings and branding', description: 'Business facts, logo, colors, buttons', builds: ['worker', 'wordpress', 'woocommerce'] },
  { id: 'wordpress-pages', label: 'WordPress pages and theme', description: 'Edit pages and theme files', builds: ['wordpress', 'woocommerce'] },
  { id: 'forms', label: 'Forms and leads', description: 'Form submissions and lead follow-up', builds: ['worker', 'wordpress', 'woocommerce'] },
  { id: 'documents', label: 'Document library', description: 'Files and downloads for visitors', builds: ['worker', 'wordpress', 'woocommerce'] },
  { id: 'reviews', label: 'Review Manager', description: 'Review link, automatic review requests and who has reviewed', builds: ['worker', 'wordpress', 'woocommerce'] },
  { id: 'store', label: 'Shop Manager', description: 'Products and orders', builds: ['worker', 'woocommerce'] },
  { id: 'connections', label: 'Connections', description: 'See which Google, Facebook, social and payment accounts are linked', builds: ['worker', 'wordpress', 'woocommerce'] },
]

export function moduleAllowed(id: string, build: BuildType): boolean {
  const m = MODULES.find(x => x.id === id)
  return !!m && m.builds.indexOf(build) >= 0
}

export function moduleLabel(id: string): string {
  const m = MODULES.find(x => x.id === id)
  return m ? m.label : id
}

export const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/
