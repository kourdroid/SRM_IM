import { format, parseISO } from "date-fns"
import { fr } from "date-fns/locale/fr"
import { CalendarDays } from "lucide-react"
import { useState } from "react"
import type { DateRange } from "react-day-picker"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { dayKey } from "@/lib/dates"

type Props = {
  start?: string
  end: string
  label: string
  onApply: (start: string, end: string) => void
}

export function RangePicker({ start, end, label, onApply }: Props) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<DateRange>()
  const today = parseISO(dayKey(new Date()))

  function apply() {
    if (!draft?.from) return
    onApply(format(draft.from, "yyyy-MM-dd"), format(draft.to ?? draft.from, "yyyy-MM-dd"))
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={(next) => {
      if (next) setDraft(start ? { from: parseISO(start), to: parseISO(end) } : undefined)
      setOpen(next)
    }}>
      <PopoverTrigger asChild>
        <Button variant={start ? "secondary" : "outline"} aria-label={`Période personnalisée · ${label}`}>
          <CalendarDays />{label}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-auto max-h-[var(--radix-popover-content-available-height)] overflow-auto p-0" aria-label="Période personnalisée">
        <Calendar
          mode="range"
          locale={fr}
          captionLayout="dropdown"
          startMonth={new Date(1900, 0)}
          endMonth={today}
          today={today}
          defaultMonth={draft?.from ?? today}
          disabled={{ after: today }}
          selected={draft}
          onSelect={setDraft}
          resetOnSelect
        />
        <div className="flex items-center justify-between gap-2 border-t p-3">
          <span className="text-xs tabular-nums" aria-live="polite">
            {draft?.from ? format(draft.from, "dd/MM/yyyy") : "Choisir une date"}
            {draft?.from && draft.to && draft.to > draft.from && ` – ${format(draft.to, "dd/MM/yyyy")}`}
          </span>
          <Button size="sm" disabled={!draft?.from} onClick={apply}>Appliquer</Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
