import type { Plan } from '@/server/types';

/** Pricing from the business plan: per student on an AttendAI roster per school year, without VAT. */
export const PRICE: Record<Plan, number> = { standard: 99, premium: 149 };
export const MINIMUM = 15000;
export const ROLLCALL_COST_PER_STUDENT = 490;
export const SMALL_CONTRACT_LIMIT = 3000000;

export function licenceCost(plan: Plan, students: number) {
  return Math.max(MINIMUM, students * PRICE[plan]);
}

export function czk(n: number) {
  return `${Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} CZK`;
}
