import type { Expense, ExpenseSplit, Member } from '../db';

export interface MemberBalance {
  memberId: number;
  name: string;
  paid: number;
  owed: number;
  net: number;
  netCents: number;
}

export interface Settlement {
  fromMemberId: number;
  toMemberId: number;
  amount: number;
}

export function toCents(amount: number): number {
  return Math.round(amount * 100);
}

export function fromCents(cents: number): number {
  return cents / 100;
}

/**
 * Splits an amount equally across the selected members using integer cents,
 * distributing any remainder cents across the first members so the sum matches exactly.
 */
export function computeEqualSplits(
  amount: number,
  memberIds: number[],
): ExpenseSplit[] {
  if (memberIds.length === 0) {
    return [];
  }

  const totalCents = toCents(amount);
  const count = memberIds.length;
  const baseCents = Math.floor(totalCents / count);
  const remainder = totalCents - baseCents * count;

  return memberIds.map((memberId, index) => ({
    memberId,
    amount: fromCents(baseCents + (index < remainder ? 1 : 0)),
  }));
}

/**
 * Computes each member's net balance (`paid - owed`).
 * Positive values mean the member is owed money; negative values mean the member owes money.
 */
export function computeNetBalances(
  members: Member[],
  expenses: Expense[],
): MemberBalance[] {
  const paidMap = new Map<number, number>();
  const owedMap = new Map<number, number>();

  for (const member of members) {
    if (member.id !== undefined) {
      paidMap.set(member.id, 0);
      owedMap.set(member.id, 0);
    }
  }

  for (const expense of expenses) {
    const amountCents = toCents(expense.amount);
    if (paidMap.has(expense.paidByMemberId)) {
      paidMap.set(
        expense.paidByMemberId,
        (paidMap.get(expense.paidByMemberId) ?? 0) + amountCents,
      );
    }

    for (const split of expense.splits) {
      if (owedMap.has(split.memberId)) {
        owedMap.set(
          split.memberId,
          (owedMap.get(split.memberId) ?? 0) + toCents(split.amount),
        );
      }
    }
  }

  return members
    .filter((member): member is Member & { id: number } => member.id !== undefined)
    .map((member) => {
      const paidCents = paidMap.get(member.id) ?? 0;
      const owedCents = owedMap.get(member.id) ?? 0;
      const netCents = paidCents - owedCents;

      return {
        memberId: member.id,
        name: member.name,
        paid: fromCents(paidCents),
        owed: fromCents(owedCents),
        net: fromCents(netCents),
        netCents,
      };
    });
}

/**
 * Greedy min-cash-flow debt simplification: repeatedly matches the largest debtor
 * with the largest creditor to produce the minimum practical set of transfers.
 * Ignores rounding dust smaller than 1 cent (< 0.01).
 */
export function simplifyDebts(balances: MemberBalance[]): Settlement[] {
  const debtors: { memberId: number; amountCents: number }[] = [];
  const creditors: { memberId: number; amountCents: number }[] = [];

  for (const entry of balances) {
    if (entry.netCents < 0) {
      const owed = -entry.netCents;
      if (owed >= 1) {
        debtors.push({ memberId: entry.memberId, amountCents: owed });
      }
    } else if (entry.netCents >= 1) {
      creditors.push({ memberId: entry.memberId, amountCents: entry.netCents });
    }
  }

  const settlements: Settlement[] = [];

  while (debtors.length > 0 && creditors.length > 0) {
    debtors.sort(
      (a, b) => b.amountCents - a.amountCents || a.memberId - b.memberId,
    );
    creditors.sort(
      (a, b) => b.amountCents - a.amountCents || a.memberId - b.memberId,
    );

    const largestDebtor = debtors[0]!;
    const largestCreditor = creditors[0]!;
    const transferCents = Math.min(
      largestDebtor.amountCents,
      largestCreditor.amountCents,
    );

    if (transferCents >= 1) {
      settlements.push({
        fromMemberId: largestDebtor.memberId,
        toMemberId: largestCreditor.memberId,
        amount: fromCents(transferCents),
      });
    }

    largestDebtor.amountCents -= transferCents;
    largestCreditor.amountCents -= transferCents;

    if (largestDebtor.amountCents < 1) {
      debtors.shift();
    }
    if (largestCreditor.amountCents < 1) {
      creditors.shift();
    }
  }

  return settlements;
}

export function getMemberIdsWithActivity(expenses: Expense[]): Set<number> {
  const used = new Set<number>();
  for (const expense of expenses) {
    used.add(expense.paidByMemberId);
    for (const split of expense.splits) {
      used.add(split.memberId);
    }
  }
  return used;
}
