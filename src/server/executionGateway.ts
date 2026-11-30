import crypto from 'node:crypto';
import {
  appendAuditEvent,
  appendNotification,
  db,
  getActiveLiveAuthorization,
  getRiskPolicy,
} from './db.ts';
import { capitalAdapter } from './capitalAdapter.ts';
import { upsertPortfolioSnapshot } from './riskEngine.ts';
import type { BrokerEnvironment, EmergencyStopLevel, OrderStatus } from './types.ts';

export async function executeApprovedOrder(params: {
  tradingIntentId: string;
  riskAssessmentId: string;
  clientOrderId: string;
  actor: string;
}): Promise<{
  orderId: string;
  status: OrderStatus;
  brokerDealReference: string | null;
  brokerDealId: string | null;
  rejectionReason: string | null;
}> {
  // 1. Idempotency check: prevent duplicate broker orders
  const existing = db
    .prepare('SELECT * FROM orders WHERE client_order_id = ?')
    .get(params.clientOrderId) as Record<string, unknown> | undefined;

  if (existing) {
    return {
      orderId: String(existing.id),
      status: String(existing.status) as OrderStatus,
      brokerDealReference: existing.broker_deal_reference
        ? String(existing.broker_deal_reference)
        : null,
      brokerDealId: existing.broker_deal_id ? String(existing.broker_deal_id) : null,
      rejectionReason: existing.rejection_reason
        ? String(existing.rejection_reason)
        : null,
    };
  }

  // 2. Verify Risk Assessment exists, is APPROVED, unexpired, and matches intent
  const assessment = db
    .prepare('SELECT * FROM risk_assessments WHERE id = ?')
    .get(params.riskAssessmentId) as Record<string, unknown> | undefined;

  if (!assessment) {
    throw new Error('Missing risk assessment. Execution Gateway refuses unassessed orders.');
  }
  if (String(assessment.trading_intent_id) !== params.tradingIntentId) {
    throw new Error('Risk assessment does not match trading intent.');
  }
  if (String(assessment.decision) !== 'APPROVED') {
    throw new Error('Risk assessment was REJECTED. Execution blocked.');
  }
  if (Date.now() > new Date(String(assessment.expires_at)).getTime()) {
    throw new Error('Risk assessment expired. Re-evaluate risk before submission.');
  }

  const intent = db
    .prepare('SELECT * FROM trading_intents WHERE id = ?')
    .get(params.tradingIntentId) as Record<string, unknown> | undefined;

  if (!intent) {
    throw new Error('Trading intent not found.');
  }

  const env = String(intent.environment) as BrokerEnvironment;
  const accountId = String(intent.account_id);
  const epic = String(intent.epic);
  const policy = getRiskPolicy(env);

  if (Number(assessment.config_version ?? 1) !== policy.configVersion) {
    throw new Error(
      `Risk policy updated (assessment v${assessment.config_version ?? 1} vs active v${policy.configVersion}). Re-evaluate risk before execution.`
    );
  }
  if (policy.emergencyStopLevel >= 2) {
    throw new Error(
      `Execution blocked by Emergency Stop Level ${policy.emergencyStopLevel}.`
    );
  }
  if (env === 'LIVE') {
    const activeLiveAuth = getActiveLiveAuthorization();
    const bindingMatches =
      Boolean(activeLiveAuth) &&
      activeLiveAuth!.brokerAccountId === accountId &&
      activeLiveAuth!.configVersion === policy.configVersion &&
      activeLiveAuth!.policyVersion === policy.version;
    if (!policy.allowLiveExecution || !policy.liveAuthorizedByOwner || !bindingMatches) {
      throw new Error(
        'Live execution is disabled or requires explicit Owner Live Authorization for the current account and policy version.'
      );
    }
  }

  // Enforce unresolved order & unknown position exposure lock right before broker submission
  const unresolvedOrders = db
    .prepare(
      `SELECT COUNT(*) AS cnt FROM orders
       WHERE account_id = ? AND environment = ? AND epic = ?
       AND status IN ('SUBMISSION_PENDING', 'SUBMITTED', 'SUBMISSION_UNKNOWN', 'RECONCILING')`
    )
    .get(accountId, env, epic) as { cnt: number };
  const unknownPositions = db
    .prepare(
      `SELECT COUNT(*) AS cnt FROM positions
       WHERE account_id = ? AND environment = ? AND epic = ?
       AND status IN ('OPENING_UNKNOWN', 'MODIFY_UNKNOWN', 'CLOSE_UNKNOWN', 'MANUAL_REVIEW')`
    )
    .get(accountId, env, epic) as { cnt: number };
  if (Number(unresolvedOrders?.cnt ?? 0) + Number(unknownPositions?.cnt ?? 0) > 0) {
    throw new Error(
      `UNRESOLVED_ORDER_EXPOSURE: Unresolved order or unknown position exists on ${epic}. Run reconciliation first.`
    );
  }

  const orderId = crypto.randomUUID();
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO orders (
      id, client_order_id, trading_intent_id, risk_assessment_id, account_id,
      environment, epic, side, order_type, quantity, requested_price,
      stop_loss, take_profit, status, policy_version, config_version, submitted_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    orderId,
    params.clientOrderId,
    params.tradingIntentId,
    params.riskAssessmentId,
    accountId,
    env,
    epic,
    String(intent.side),
    String(intent.order_type),
    String(intent.requested_size),
    intent.entry_price ? String(intent.entry_price) : null,
    String(intent.stop_loss),
    intent.take_profit ? String(intent.take_profit) : null,
    'SUBMISSION_PENDING',
    String(assessment.policy_version),
    Number(assessment.config_version ?? policy.configVersion),
    now,
    now
  );

  let dealReference: string | null = null;
  try {
    const submitRes = await capitalAdapter.submitOrder({
      env,
      epic: String(intent.epic),
      side: String(intent.side) as 'BUY' | 'SELL',
      orderType: String(intent.order_type) as 'MARKET' | 'LIMIT' | 'STOP',
      size: Number(intent.requested_size),
      level: intent.entry_price ? Number(intent.entry_price) : undefined,
      stopLoss: Number(intent.stop_loss),
      takeProfit: intent.take_profit ? Number(intent.take_profit) : undefined,
    });
    dealReference = submitRes.dealReference;

    db.prepare(
      `UPDATE orders SET status = ?, broker_deal_reference = ?, updated_at = ? WHERE id = ?`
    ).run('SUBMITTED', dealReference, new Date().toISOString(), orderId);
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err);
    // Network / ambiguous error -> SUBMISSION_UNKNOWN (never auto-retry)
    db.prepare(
      `UPDATE orders SET status = ?, rejection_reason = ?, updated_at = ? WHERE id = ?`
    ).run('SUBMISSION_UNKNOWN', errMsg, new Date().toISOString(), orderId);

    appendAuditEvent({
      actor: params.actor,
      action: 'ORDER_SUBMISSION_UNKNOWN',
      entityType: 'ORDER',
      entityId: orderId,
      environment: env,
      correlationId: params.tradingIntentId,
      result: 'FAILURE',
      metadata: { error: errMsg, clientOrderId: params.clientOrderId },
    });

    return {
      orderId,
      status: 'SUBMISSION_UNKNOWN',
      brokerDealReference: null,
      brokerDealId: null,
      rejectionReason: errMsg,
    };
  }

  // Mandatory Capital.com confirmation: GET /api/v1/confirms/{dealReference}
  try {
    const confirm = await capitalAdapter.getConfirmation(env, dealReference);
    const confirmTime = new Date().toISOString();

    if (confirm.dealStatus === 'ACCEPTED') {
      const finalStatus: OrderStatus =
        String(intent.order_type) === 'MARKET' ? 'FILLED' : 'ACCEPTED';

      db.prepare(
        `UPDATE orders SET status = ?, broker_deal_id = ?, execution_price = ?, confirmed_at = ?, updated_at = ? WHERE id = ?`
      ).run(
        finalStatus,
        confirm.dealId,
        confirm.level !== undefined ? String(confirm.level) : null,
        confirmTime,
        confirmTime,
        orderId
      );

      if (finalStatus === 'FILLED') {
        await reconcilePositions(env, String(intent.account_id));
      }

      appendAuditEvent({
        actor: params.actor,
        action: 'ORDER_CONFIRMED',
        entityType: 'ORDER',
        entityId: orderId,
        environment: env,
        correlationId: params.tradingIntentId,
        result: 'SUCCESS',
        metadata: {
          dealReference,
          dealId: confirm.dealId,
          status: finalStatus,
          level: confirm.level,
        },
      });

      return {
        orderId,
        status: finalStatus,
        brokerDealReference: dealReference,
        brokerDealId: confirm.dealId,
        rejectionReason: null,
      };
    } else {
      const reason = confirm.reason || 'Rejected by Capital.com';
      db.prepare(
        `UPDATE orders SET status = ?, rejection_reason = ?, confirmed_at = ?, updated_at = ? WHERE id = ?`
      ).run('REJECTED', reason, confirmTime, confirmTime, orderId);

      appendAuditEvent({
        actor: params.actor,
        action: 'ORDER_REJECTED_BY_BROKER',
        entityType: 'ORDER',
        entityId: orderId,
        environment: env,
        correlationId: params.tradingIntentId,
        result: 'REJECTED',
        metadata: { dealReference, reason },
      });

      return {
        orderId,
        status: 'REJECTED',
        brokerDealReference: dealReference,
        brokerDealId: null,
        rejectionReason: reason,
      };
    }
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err);
    db.prepare(
      `UPDATE orders SET status = ?, rejection_reason = ?, updated_at = ? WHERE id = ?`
    ).run('RECONCILING', errMsg, new Date().toISOString(), orderId);

    return {
      orderId,
      status: 'RECONCILING',
      brokerDealReference: dealReference,
      brokerDealId: null,
      rejectionReason: errMsg,
    };
  }
}

export async function reconcilePositions(
  env: BrokerEnvironment,
  accountId: string
): Promise<{
  syncedCount: number;
  closedExternallyCount: number;
}> {
  const brokerPositions = await capitalAdapter.getPositions(env);
  const now = new Date().toISOString();

  const activeBrokerDealIds = new Set<string>();
  const upsert = db.prepare(
    `INSERT INTO positions (
      id, account_id, environment, epic, broker_deal_id, side, quantity,
      entry_price, current_price, stop_loss, take_profit, unrealized_pnl,
      status, opened_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(broker_deal_id, environment) DO UPDATE SET
      quantity = excluded.quantity,
      current_price = excluded.current_price,
      stop_loss = excluded.stop_loss,
      take_profit = excluded.take_profit,
      unrealized_pnl = excluded.unrealized_pnl,
      status = 'OPEN',
      updated_at = excluded.updated_at`
  );

  for (const item of brokerPositions) {
    const pos = item.position;
    const mkt = item.market;
    activeBrokerDealIds.add(pos.dealId);
    const currentPrice = pos.direction === 'BUY' ? mkt.bid : mkt.offer;

    upsert.run(
      crypto.randomUUID(),
      accountId,
      env,
      mkt.epic,
      pos.dealId,
      pos.direction,
      String(pos.size),
      String(pos.level),
      String(currentPrice),
      pos.stopLevel !== undefined ? String(pos.stopLevel) : null,
      pos.profitLevel !== undefined ? String(pos.profitLevel) : null,
      String(pos.upl),
      'OPEN',
      pos.createdDateUTC || now,
      now
    );
  }

  // Detect positions closed externally on broker
  const localOpen = db
    .prepare(
      `SELECT id, broker_deal_id FROM positions WHERE account_id = ? AND environment = ? AND status = 'OPEN'`
    )
    .all(accountId, env) as Array<{ id: string; broker_deal_id: string }>;

  let closedExternallyCount = 0;
  for (const row of localOpen) {
    if (!activeBrokerDealIds.has(row.broker_deal_id)) {
      db.prepare(
        `UPDATE positions SET status = 'CLOSED', closed_at = ?, updated_at = ? WHERE id = ?`
      ).run(now, now, row.id);
      closedExternallyCount += 1;
    }
  }

  // Refresh portfolio snapshot from latest synced trading account telemetry
  const accountRow = db
    .prepare('SELECT * FROM trading_accounts WHERE broker_account_id = ? AND environment = ?')
    .get(accountId, env) as Record<string, unknown> | undefined;
  if (accountRow) {
    upsertPortfolioSnapshot({
      accountId,
      environment: env,
      currency: String(accountRow.currency || 'USD'),
      equity: Number(accountRow.equity ?? 0),
      balance: Number(accountRow.balance ?? 0),
      unrealizedPnl: Number(accountRow.profit_loss ?? 0),
    });
  }

  appendAuditEvent({
    actor: 'RECONCILIATION',
    action: 'BROKER_POSITIONS_RECONCILED',
    entityType: 'PORTFOLIO',
    entityId: accountId,
    environment: env,
    correlationId: crypto.randomUUID(),
    result: 'SUCCESS',
    metadata: {
      syncedCount: brokerPositions.length,
      closedExternallyCount,
    },
  });

  return {
    syncedCount: brokerPositions.length,
    closedExternallyCount,
  };
}

export async function activateEmergencyStop(
  level: EmergencyStopLevel,
  reason: string,
  env: BrokerEnvironment
): Promise<{ level: EmergencyStopLevel; actionsExecuted: string[] }> {
  const now = new Date().toISOString();
  const policy = getRiskPolicy(env);
  db.prepare(
    `UPDATE risk_policies SET emergency_stop_level = ?, updated_at = ? WHERE environment = ?`
  ).run(level, now, env);

  const actionsExecuted: string[] = [`${env} emergency stop level set to ${level}`];

  if (level >= 1) {
    db.prepare(`UPDATE strategies SET enabled = 0, updated_at = ?`).run(now);
    actionsExecuted.push('All automated strategies paused.');
  }

  const diag = capitalAdapter.getDiagnostics();
  if (level >= 3 && diag.connected && diag.environment === env) {
    try {
      const workingOrders = await capitalAdapter.getWorkingOrders(env);
      for (const wo of workingOrders) {
        const orderData = (wo.workingOrderData ?? wo) as Record<string, unknown>;
        const dealId = orderData.dealId ? String(orderData.dealId) : null;
        if (dealId) {
          await capitalAdapter.cancelWorkingOrder(env, dealId);
          actionsExecuted.push(`Cancelled working order ${dealId}`);
        }
      }
    } catch (err) {
      actionsExecuted.push(
        `Working order cancellation warning: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }

  if (level >= 4 && diag.connected && diag.environment === env) {
    try {
      const positions = await capitalAdapter.getPositions(env);
      for (const p of positions) {
        await capitalAdapter.closePosition(env, p.position.dealId);
        actionsExecuted.push(`Close requested for deal ${p.position.dealId}`);
      }
    } catch (err) {
      actionsExecuted.push(
        `Position closure warning: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }

  appendNotification({
    environment: env,
    severity: level >= 2 ? 'CRITICAL' : 'INFO',
    category: 'EMERGENCY_STOP',
    title: `Emergency Stop Level ${level} (${env})`,
    message: `${reason} — ${actionsExecuted.join(' ')}`,
    metadata: { level, reason, actionsExecuted },
  });

  appendAuditEvent({
    actor: 'OWNER',
    action: 'EMERGENCY_STOP_ACTIVATED',
    entityType: 'RISK_POLICY',
    entityId: policy.id,
    environment: env,
    correlationId: crypto.randomUUID(),
    result: 'INFO',
    metadata: { level, reason, actionsExecuted },
  });

  return { level, actionsExecuted };
}
