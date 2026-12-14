export type RuleInput = {
  id: string;
  priority: number;
  createdAt: Date;
  method: 'FIXED' | 'PERCENT';
  amountKobo?: bigint | null;
  percentBps?: number | null;
};

export type AllocationResult = {
  ruleId: string;
  requestedKobo: bigint;
  amountKobo: bigint;
  availableKobo: bigint;
  outcome: 'ALLOCATE' | 'SKIP_INSUFFICIENT_FUNDS' | 'SKIP_ZERO_AMOUNT' | 'SKIP_LIMIT';
};

export type PayoutLimits = {
  ruleIds: Set<string>;
  perTransferKobo: bigint;
  dailyRemainingKobo: bigint;
};

export type SplitPlan = {
  allocations: AllocationResult[];
  allocatedKobo: bigint;
  remainingKobo: bigint;
};

export function requestedAmount(rule: RuleInput, baseKobo: bigint): bigint {
  if (rule.method === 'FIXED') {
    return rule.amountKobo ?? 0n;
  }
  return (baseKobo * BigInt(rule.percentBps ?? 0)) / 10000n;
}

export function sortRules<T extends RuleInput>(rules: T[]): T[] {
  return [...rules].sort((a, b) => {
    if (a.priority !== b.priority) return a.priority - b.priority;
    return a.createdAt.getTime() - b.createdAt.getTime();
  });
}

export function planSplit(
  baseKobo: bigint,
  availableKobo: bigint,
  rules: RuleInput[],
  limits?: PayoutLimits,
): SplitPlan {
  let remaining = availableKobo;
  let dailyRemaining = limits?.dailyRemainingKobo ?? 0n;
  const allocations: AllocationResult[] = [];

  for (const rule of sortRules(rules)) {
    const requested = requestedAmount(rule, baseKobo);

    if (requested <= 0n) {
      allocations.push({
        ruleId: rule.id,
        requestedKobo: requested,
        amountKobo: 0n,
        availableKobo: remaining,
        outcome: 'SKIP_ZERO_AMOUNT',
      });
      continue;
    }

    if (requested > remaining) {
      allocations.push({
        ruleId: rule.id,
        requestedKobo: requested,
        amountKobo: 0n,
        availableKobo: remaining,
        outcome: 'SKIP_INSUFFICIENT_FUNDS',
      });
      continue;
    }

    const limited = limits?.ruleIds.has(rule.id);
    if (limited && (requested > limits!.perTransferKobo || requested > dailyRemaining)) {
      allocations.push({
        ruleId: rule.id,
        requestedKobo: requested,
        amountKobo: 0n,
        availableKobo: remaining,
        outcome: 'SKIP_LIMIT',
      });
      continue;
    }

    allocations.push({
      ruleId: rule.id,
      requestedKobo: requested,
      amountKobo: requested,
      availableKobo: remaining,
      outcome: 'ALLOCATE',
    });
    remaining -= requested;
    if (limited) dailyRemaining -= requested;
  }

  return {
    allocations,
    allocatedKobo: availableKobo - remaining,
    remainingKobo: remaining,
  };
}

export type ExecutionOutcome = 'PENDING' | 'SUCCESSFUL' | 'PARTIALLY_COMPLETED' | 'FAILED';

export function executionStatus(statuses: string[]): ExecutionOutcome {
  if (statuses.length === 0) return 'FAILED';
  if (statuses.includes('PENDING')) return 'PENDING';

  const succeeded = statuses.filter((s) => s === 'SUCCESS').length;
  if (succeeded === statuses.length) return 'SUCCESSFUL';
  if (succeeded > 0) return 'PARTIALLY_COMPLETED';
  return 'FAILED';
}
