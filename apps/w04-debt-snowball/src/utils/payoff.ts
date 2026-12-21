import type { Debt, PayoffStrategy } from '../db';

export const MAX_SIMULATION_MONTHS = 600;

export interface DebtPayoffOrderEntry {
  debtId: number;
  name: string;
  paidOffMonth: number;
  paidOffDate: string; // YYYY-MM
  interestPaid: number;
}

export interface MonthlyDebtBreakdown {
  debtId: number;
  name: string;
  payment: number;
  interest: number;
  principal: number;
  endingBalance: number;
  paidOffThisMonth: boolean;
}

export interface MonthlyScheduleRow {
  monthIndex: number; // 1-indexed
  dateLabel: string; // YYYY-MM
  startingBalance: number;
  payment: number;
  principal: number;
  interest: number;
  endingBalance: number;
  breakdowns: MonthlyDebtBreakdown[];
}

export interface PayoffSimulation {
  debtFreeDate: string | null; // YYYY-MM
  monthsToPayoff: number;
  totalInterestPaid: number;
  totalPaid: number;
  payoffOrder: DebtPayoffOrderEntry[];
  schedule: MonthlyScheduleRow[];
  unpayableWarning: boolean;
}

export interface BaselineComparison {
  active: PayoffSimulation;
  snowball: PayoffSimulation;
  avalanche: PayoffSimulation;
  minimumsOnly: PayoffSimulation;
  interestSavedVsMinimums: number;
  monthsSavedVsMinimums: number;
}

function toCents(amount: number): number {
  return Math.round(amount * 100);
}

function fromCents(cents: number): number {
  return cents / 100;
}

const MONTH_RE = /^(\d{4})-(\d{2})$/;

function addMonths(startDate: string, offset: number): string {
  const match = MONTH_RE.exec(startDate);
  const now = new Date();
  const baseYear = match ? Number(match[1]) : now.getFullYear();
  const baseMonth = match ? Number(match[2]) : now.getMonth() + 1;

  const totalMonths = baseYear * 12 + (baseMonth - 1) + offset;
  const year = Math.floor(totalMonths / 12);
  const month = (totalMonths % 12) + 1;
  return `${year}-${String(month).padStart(2, '0')}`;
}

interface SimDebt {
  debtId: number;
  name: string;
  balanceCents: number;
  annualRate: number;
  minPaymentCents: number;
  totalInterestCents: number;
  paidOff: boolean;
}

function pickPriorityDebt(
  activeDebts: SimDebt[],
  strategy: PayoffStrategy,
): SimDebt {
  const sorted = [...activeDebts].sort((a, b) => {
    if (strategy === 'snowball') {
      return (
        a.balanceCents - b.balanceCents ||
        b.annualRate - a.annualRate ||
        a.debtId - b.debtId
      );
    }
    return (
      b.annualRate - a.annualRate ||
      a.balanceCents - b.balanceCents ||
      a.debtId - b.debtId
    );
  });
  return sorted[0]!;
}

/**
 * Simulates month-by-month debt payoff using Debt Snowball (lowest balance first)
 * or Debt Avalanche (highest APR first). Freed-up minimum payments roll automatically
 * into the priority target debt along with `extraMonthlyPayment`.
 */
export function simulatePayoff(
  debts: Debt[],
  extraMonthlyPayment: number,
  strategy: PayoffStrategy,
  startDate: string,
): PayoffSimulation {
  const simDebts: SimDebt[] = debts
    .filter((debt) => debt.balance > 0)
    .map((debt, index) => ({
      debtId: debt.id ?? -(index + 1),
      name: debt.name,
      balanceCents: toCents(debt.balance),
      annualRate: Math.max(0, debt.annualRate),
      minPaymentCents: Math.max(0, toCents(debt.minPayment)),
      totalInterestCents: 0,
      paidOff: false,
    }));

  if (simDebts.length === 0) {
    return {
      debtFreeDate: null,
      monthsToPayoff: 0,
      totalInterestPaid: 0,
      totalPaid: 0,
      payoffOrder: [],
      schedule: [],
      unpayableWarning: false,
    };
  }

  const safeExtraCents = Math.max(0, toCents(extraMonthlyPayment));
  const baseMonthlyBudgetCents =
    simDebts.reduce((sum, debt) => sum + debt.minPaymentCents, 0) +
    safeExtraCents;

  // Check if initial monthly interest already meets or exceeds total monthly budget
  const initialMonthlyInterestCents = simDebts.reduce(
    (sum, debt) => sum + Math.round(debt.balanceCents * (debt.annualRate / 100 / 12)),
    0,
  );
  let unpayableWarning =
    baseMonthlyBudgetCents <= 0 ||
    initialMonthlyInterestCents >= baseMonthlyBudgetCents;

  const schedule: MonthlyScheduleRow[] = [];
  const payoffOrder: DebtPayoffOrderEntry[] = [];
  let totalInterestPaidCents = 0;
  let totalPaidCents = 0;

  for (let monthIndex = 1; monthIndex <= MAX_SIMULATION_MONTHS; monthIndex += 1) {
    const activeAtStart = simDebts.filter((debt) => !debt.paidOff && debt.balanceCents > 0);
    if (activeAtStart.length === 0) {
      break;
    }

    const dateLabel = addMonths(startDate, monthIndex - 1);
    const startingBalanceCents = activeAtStart.reduce(
      (sum, debt) => sum + debt.balanceCents,
      0,
    );

    const monthInterestMap = new Map<number, number>();
    const monthPaymentMap = new Map<number, number>();
    let monthInterestCents = 0;

    // 1. Accrue monthly interest
    for (const debt of activeAtStart) {
      const interestCents = Math.round(
        debt.balanceCents * (debt.annualRate / 100 / 12),
      );
      debt.balanceCents += interestCents;
      debt.totalInterestCents += interestCents;
      monthInterestMap.set(debt.debtId, interestCents);
      monthPaymentMap.set(debt.debtId, 0);
      monthInterestCents += interestCents;
    }

    // 2. Apply minimum payments first
    let remainingBudgetCents = baseMonthlyBudgetCents;
    for (const debt of activeAtStart) {
      const minDue = Math.min(debt.minPaymentCents, debt.balanceCents, remainingBudgetCents);
      if (minDue > 0) {
        debt.balanceCents -= minDue;
        monthPaymentMap.set(
          debt.debtId,
          (monthPaymentMap.get(debt.debtId) ?? 0) + minDue,
        );
        remainingBudgetCents -= minDue;
      }
    }

    // 3. Roll extra + freed-up minimums into the priority debt(s)
    while (remainingBudgetCents > 0) {
      const stillOwing = activeAtStart.filter((debt) => debt.balanceCents > 0);
      if (stillOwing.length === 0) {
        break;
      }

      const target = pickPriorityDebt(stillOwing, strategy);
      const extraPay = Math.min(remainingBudgetCents, target.balanceCents);
      if (extraPay <= 0) {
        break;
      }

      target.balanceCents -= extraPay;
      monthPaymentMap.set(
        target.debtId,
        (monthPaymentMap.get(target.debtId) ?? 0) + extraPay,
      );
      remainingBudgetCents -= extraPay;
    }

    // 4. Collect row stats and mark newly paid-off debts
    let monthPaymentCents = 0;
    let endingBalanceCents = 0;
    const breakdowns: MonthlyDebtBreakdown[] = [];

    for (const debt of activeAtStart) {
      const paymentCents = monthPaymentMap.get(debt.debtId) ?? 0;
      const interestCents = monthInterestMap.get(debt.debtId) ?? 0;
      const principalCents = paymentCents - interestCents;
      const paidOffThisMonth = debt.balanceCents === 0;

      if (paidOffThisMonth && !debt.paidOff) {
        debt.paidOff = true;
        payoffOrder.push({
          debtId: debt.debtId,
          name: debt.name,
          paidOffMonth: monthIndex,
          paidOffDate: dateLabel,
          interestPaid: fromCents(debt.totalInterestCents),
        });
      }

      monthPaymentCents += paymentCents;
      endingBalanceCents += debt.balanceCents;

      breakdowns.push({
        debtId: debt.debtId,
        name: debt.name,
        payment: fromCents(paymentCents),
        interest: fromCents(interestCents),
        principal: fromCents(principalCents),
        endingBalance: fromCents(debt.balanceCents),
        paidOffThisMonth,
      });
    }

    totalInterestPaidCents += monthInterestCents;
    totalPaidCents += monthPaymentCents;

    schedule.push({
      monthIndex,
      dateLabel,
      startingBalance: fromCents(startingBalanceCents),
      payment: fromCents(monthPaymentCents),
      principal: fromCents(monthPaymentCents - monthInterestCents),
      interest: fromCents(monthInterestCents),
      endingBalance: fromCents(endingBalanceCents),
      breakdowns,
    });

    if (endingBalanceCents >= startingBalanceCents) {
      unpayableWarning = true;
    }

    if (endingBalanceCents === 0) {
      break;
    }
  }

  const remainingAny = simDebts.some((debt) => debt.balanceCents > 0);
  if (remainingAny) {
    unpayableWarning = true;
  }

  const lastRow = schedule[schedule.length - 1];
  return {
    debtFreeDate: !remainingAny && lastRow ? lastRow.dateLabel : null,
    monthsToPayoff: schedule.length,
    totalInterestPaid: fromCents(totalInterestPaidCents),
    totalPaid: fromCents(totalPaidCents),
    payoffOrder,
    schedule,
    unpayableWarning,
  };
}

export function computeBaselineComparison(
  debts: Debt[],
  extraMonthlyPayment: number,
  strategy: PayoffStrategy,
  startDate: string,
): BaselineComparison {
  const snowball = simulatePayoff(debts, extraMonthlyPayment, 'snowball', startDate);
  const avalanche = simulatePayoff(debts, extraMonthlyPayment, 'avalanche', startDate);
  const active = strategy === 'snowball' ? snowball : avalanche;
  const minimumsOnly = simulatePayoff(debts, 0, strategy, startDate);

  const interestSavedVsMinimums =
    !active.unpayableWarning && !minimumsOnly.unpayableWarning
      ? Math.max(
          0,
          fromCents(
            toCents(minimumsOnly.totalInterestPaid) -
              toCents(active.totalInterestPaid),
          ),
        )
      : 0;

  const monthsSavedVsMinimums =
    !active.unpayableWarning && !minimumsOnly.unpayableWarning
      ? Math.max(0, minimumsOnly.monthsToPayoff - active.monthsToPayoff)
      : 0;

  return {
    active,
    snowball,
    avalanche,
    minimumsOnly,
    interestSavedVsMinimums,
    monthsSavedVsMinimums,
  };
}
