import { dayKey, reportDateRange, reportDayCount, shiftDayKey } from "@/lib/dates"
import { useSearchParams } from "react-router"
import type { IncidentFilters, IncidentStatus, Network } from "@/data/incidents"

/** Period presets shared by every page. */
export type PeriodKey = "today" | "7d" | "14d" | "30d" | "all" | "custom"

export const PERIOD_OPTIONS: { value: PeriodKey; label: string }[] = [
  { value: "today", label: "Aujourd'hui" },
  { value: "7d", label: "7 jours" },
  { value: "14d", label: "14 jours" },
  { value: "30d", label: "30 jours" },
  { value: "all", label: "Historique" },
]

const days = { today: 1, "7d": 7, "14d": 14, "30d": 30 }

export function periodDays(start: string | undefined, end: string, incidents: { date: string }[]) {
  // Results are sorted newest first. Lifetime also includes any future-dated entries.
  const first = start ?? dayKey(incidents.at(-1)?.date ?? end)
  const last = !start && incidents.length ? [end, dayKey(incidents[0].date)].sort()[1] : end
  return Array.from({ length: reportDayCount(first, last) ?? 0 }, (_, i) => shiftDayKey(first, i))
}

export type DashboardFilterState = {
  period: PeriodKey
  network: Network | "all"
  status: IncidentStatus | "all"
  communeId: string | "all"
  incidentType: string | "all"
}

const DEFAULTS: DashboardFilterState = { period: "30d", network: "all", status: "all", communeId: "all", incidentType: "all" }

/**
 * Filters live in the URL (?periode=…&reseau=…), so a filtered view can be bookmarked or shared,
 * and moving between Vue d'ensemble, Carte and Incidents keeps the same filters.
 */
export function useDashboardFilters() {
  const [params, setParams] = useSearchParams()

  const today = dayKey(new Date())
  const requested = params.get("periode")
  const from = params.get("du") ?? ""
  const to = params.get("au") ?? ""
  const custom = requested === "custom" && from >= "1900-01-01" && to <= today && reportDayCount(from, to)
  const period = custom ? "custom" : PERIOD_OPTIONS.find((p) => p.value === requested)?.value ?? DEFAULTS.period
  const end = period === "custom" ? to : today
  const start = period === "custom" ? from : period === "all" ? undefined : shiftDayKey(end, 1 - days[period])
  const range = start ? reportDateRange(start, end) : null

  function setRange(from: string, to: string) {
    const next = new URLSearchParams(params)
    next.set("periode", "custom")
    next.set("du", from)
    next.set("au", to)
    setParams(next, { replace: true })
  }

  const state: DashboardFilterState = {
    period,
    network: (params.get("reseau") as Network) || DEFAULTS.network,
    status: (params.get("statut") as IncidentStatus) || DEFAULTS.status,
    communeId: params.get("commune") || DEFAULTS.communeId,
    incidentType: params.get("type") || DEFAULTS.incidentType,
  }

  const keyMap: Record<keyof DashboardFilterState, string> = {
    period: "periode",
    network: "reseau",
    status: "statut",
    communeId: "commune",
    incidentType: "type",
  }

  function setFilter<K extends keyof DashboardFilterState>(key: K, value: DashboardFilterState[K]) {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (key === "period") {
          next.delete("du")
          next.delete("au")
        }
        if (value === DEFAULTS[key]) next.delete(keyMap[key])
        else next.set(keyMap[key], String(value))
        return next
      },
      { replace: true },
    )
  }

  function reset() {
    setParams(new URLSearchParams(), { replace: true })
  }

  const { network, status, communeId, incidentType } = state
  const queryFilters: IncidentFilters = {
    from: range?.start,
    to: range?.end,
    network: network === "all" ? undefined : network,
    status: status === "all" ? undefined : status,
    communeId: communeId === "all" ? undefined : communeId,
    incidentType: incidentType === "all" ? undefined : incidentType,
  }

  const isFiltered = Object.keys(keyMap).some((k) => params.has(keyMap[k as keyof DashboardFilterState]))

  return { start, end, setRange, state, setFilter, reset, queryFilters, isFiltered }
}
