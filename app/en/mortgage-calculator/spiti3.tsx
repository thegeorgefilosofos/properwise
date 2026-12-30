'use client';
// Ο έλεγχος «Δικαιούμαι το Σπίτι μου ΙΙΙ;» με αγγλικές λέξεις. Μαζί με το en.tsx,
// τα μόνα component πελάτη που εισάγουν το λεξικό του στεγαστικού (guard-en-client).
import { SPITI3_EN } from '@/lib/i18n/en/tools/mortgage';
import type { ReactNode } from 'react';
import { Spiti3Check } from '@/app/ypologismos-stegastikou-daneiou/Spiti3Check';

export default function Spiti3En({ today, cta }: { today: string; cta?: ReactNode }) {
  return <Spiti3Check today={today} words={SPITI3_EN} cta={cta} />;
}
