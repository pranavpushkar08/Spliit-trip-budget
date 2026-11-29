'use client'

import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { Currency } from '@/lib/currency'
import { amountAsMinorUnits, formatCurrency } from '@/lib/utils'
import { useLocale } from 'next-intl'
import { useEffect, useId, useState } from 'react'

type Props = {
  groupId: string
  currency: Currency
  spending: number
}

export function TripBudget({ groupId, currency, spending }: Props) {
  const locale = useLocale()
  const inputId = useId()
  const storageKey =
    'spliit:trip-budget:v1:' + JSON.stringify([groupId, currency.code])
  const digits = currency.decimal_digits
  const [draft, setDraft] = useState('')
  const [budget, setBudget] = useState<number | null>(null)
  const [message, setMessage] = useState('')

  useEffect(() => {
    try {
      const stored = Number(window.localStorage.getItem(storageKey))
      if (Number.isSafeInteger(stored) && stored > 0) {
        setBudget(stored)
        setDraft((stored / 10 ** digits).toFixed(digits))
      }
    } catch {
      setMessage('Browser storage is unavailable.')
    }
  }, [storageKey, digits])

  const remaining = budget === null ? null : budget - spending
  const format = (amount: number) => formatCurrency(currency, amount, locale)

  return (
    <Card className="mb-4">
      <CardHeader>
        <CardTitle>Trip budget</CardTitle>
        <CardDescription>
          Compare a budget saved in this browser with all-time group spending.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            const amount = amountAsMinorUnits(Number(draft), currency)
            if (!Number.isSafeInteger(amount) || amount <= 0) {
              setMessage('Enter a valid positive budget.')
              return
            }
            try {
              window.localStorage.setItem(storageKey, String(amount))
              setBudget(amount)
              setMessage('Budget saved.')
            } catch {
              setMessage('Could not save the budget in this browser.')
            }
          }}
        >
          <div className="space-y-2">
            <Label htmlFor={inputId}>Budget amount</Label>
            <Input
              id={inputId}
              type="number"
              min={10 ** -currency.decimal_digits}
              step={10 ** -currency.decimal_digits}
              required
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
          </div>
          <Button type="submit">Save budget</Button>
          {budget !== null && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                try {
                  window.localStorage.removeItem(storageKey)
                  setBudget(null)
                  setDraft('')
                  setMessage('Budget cleared.')
                } catch {
                  setMessage('Could not clear the saved budget.')
                }
              }}
            >
              Clear
            </Button>
          )}
        </form>
        <p>Group spending: {format(spending)}</p>
        {budget !== null && remaining !== null && (
          <div>
            <progress
              className="w-full accent-primary"
              aria-label="Trip budget used"
              max={budget}
              value={Math.max(0, Math.min(spending, budget))}
            />
            <p>
              {remaining < 0
                ? format(-remaining) + ' over budget'
                : format(remaining) + ' remaining'}
            </p>
          </div>
        )}
        <p role="status" className="text-sm text-muted-foreground">
          {message}
        </p>
      </CardContent>
    </Card>
  )
}
