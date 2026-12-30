'use client';
// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΣΚΕΤΟ ΠΕΔΙΟ ΠΟΣΟΥ: ΔΕΧΕΤΑΙ «1.200,50» ΟΠΩΣ ΤΟ ΓΡΑΦΕΙ Ο ΕΛΛΗΝΑΣ
// ─────────────────────────────────────────────────────────────────────────
// Το ντόπιο πεδίο αριθμού διάβαζε το «1.200» ως 1,2 και, με αγγλικό περιβάλλον, το
// «650,50» ως 65050 (εικονικοί πελάτες, 30/12/2026). Εδώ το κείμενο μένει όπως
// γράφτηκε και ο γονέας παίρνει πάντα τον αριθμό με τελεία («1200.50»), όπως πριν.
// Φεύγοντας από το πεδίο φαίνεται τι κατάλαβε η εφαρμογή: «1.200,5».
// Για κουτί με ετικέτα και κατάληξη υπάρχει το `NumberInput`.
// ═══════════════════════════════════════════════════════════════════════════
import { useState } from 'react';
import { acceptNumeric, forDisplay, groupedDisplay, type NumKind } from '@/lib/core/numInput';

type Props = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type' | 'inputMode' | 'min' | 'max' | 'step'> & {
  value: string | number;
  onValue: (canonical: string) => void;
  /** 'money' για ευρώ, 'number' για τ.μ. και κιλοβατώρες, 'rate' για ποσοστά. */
  kind?: NumKind;
  max?: number;
};

export default function AmountInput({ value, onValue, kind = 'money', max, onFocus, onBlur, ...rest }: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const canonical = String(value ?? '');
  const shown = draft ?? (focused || kind === 'rate' ? forDisplay(canonical) : groupedDisplay(canonical));
  return (
    <input {...rest} type="text" inputMode="decimal" value={shown}
      onChange={e => {
        const v = acceptNumeric(e.target.value, max, kind);
        if (v === null) return;
        setDraft(kind === 'rate' ? forDisplay(v) : e.target.value);
        // Μισή γραφή («,» ή «12,») δεν είναι ακόμη αριθμός: ο γονέας παίρνει ό,τι διαβάζεται.
        onValue(v === '.' ? '' : v.replace(/\.$/, ''));
      }}
      onFocus={e => { setFocused(true); onFocus?.(e); }}
      onBlur={e => { setFocused(false); setDraft(null); onBlur?.(e); }} />
  );
}
/** Για το `Field` του οδηγού: παίρνει `id`, όχι `ariaLabel`, σαν ντόπιο πεδίο. */
AmountInput.nativeField = true;
