# Broker-Independent Adapter Contract (`IBrokerAdapter`)

**Document ID:** ATP-BRK-CONTRACT-001  
**Document Title:** Broker Adapter Interface Contract & Error Normalization  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** SPECIFIED (Implemented concretely in `CapitalComAdapter`; formal `IBrokerAdapter` extraction `PROPOSED` per `ADR-016`)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Broker Integration Architect  
**Owner:** Project Owner  
**Source Baseline:** `src/server/capitalAdapter.ts`, `ADR-016`  
**Related Documents:** `ATP-BRK-001`, `ATP-BRK-RECON-001`, `ATP-EXEC-001`  
**Dependencies:** `ATP-SAD-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | Broker Integration Architect | Defined TypeScript `IBrokerAdapter` interface, canonical DTOs, normalized error taxonomy, and timeout safety contract. |

---

## 1. Broker Integration Architecture Diagram

```mermaid
flowchart LR
    EXEC["Execution Gateway"] --> IFACE["IBrokerAdapter Interface"]
    RECON["Reconciliation Service"] --> IFACE
    MD["Market Data Engine"] --> IFACE
    IFACE --> CAP_IMPL["CapitalComAdapter (Demo / Live)"]
    IFACE -.->|"Test & CI Only"| MOCK_IMPL["MockBrokerAdapter"]
```

## 2. Canonical `IBrokerAdapter` TypeScript Contract (`SPECIFIED`)

```typescript
export type NormalizedBrokerErrorCode =
  | 'AUTH_FAILED'
  | 'SESSION_EXPIRED'
  | 'RATE_LIMITED'
  | 'INSUFFICIENT_MARGIN'
  | 'MARKET_CLOSED'
  | 'INVALID_STOP_OR_DISTANCE'
  | 'TIMEOUT_AMBIGUOUS'
  | 'BROKER_UNAVAILABLE'
  | 'UNKNOWN';

export interface IBrokerAdapter {
  connect(env: BrokerEnvironment, creds?: VaultCredentials): Promise<BrokerSessionInitResult>;
  disconnect(): Promise<void>;
  getSessionDiagnostics(): BrokerDiagnostics;
  syncAccounts(env: BrokerEnvironment): Promise<BrokerAccountSummary[]>;
  switchAccount(env: BrokerEnvironment, accountId: string): Promise<void>;
  searchInstruments(env: BrokerEnvironment, query: string): Promise<BrokerInstrumentDTO[]>;
  getInstrumentDetails(env: BrokerEnvironment, epic: string): Promise<BrokerInstrumentDTO>;
  getHistoricalCandles(env: BrokerEnvironment, epic: string, resolution: string, maxBars: number): Promise<Candle[]>;
  updateQuoteSubscriptions(epics: string[]): void;
  onQuote(listener: (quote: MarketQuote) => void): () => void;
  submitOrder(req: NormalizedOrderSubmitRequest): Promise<{ dealReference: string }>;
  getOrderConfirmation(env: BrokerEnvironment, dealReference: string): Promise<NormalizedConfirmation>;
  modifyWorkingOrder(env: BrokerEnvironment, dealId: string, patch: WorkingOrderPatch): Promise<{ dealReference: string }>;
  cancelWorkingOrder(env: BrokerEnvironment, dealId: string): Promise<{ dealReference: string }>;
  getOpenPositions(env: BrokerEnvironment): Promise<BrokerPositionDTO[]>;
  modifyPositionProtection(env: BrokerEnvironment, dealId: string, stopLoss?: number, takeProfit?: number): Promise<{ dealReference: string }>;
  closePosition(env: BrokerEnvironment, dealId: string): Promise<{ dealReference: string }>;
}
```

## 3. Ambiguity & Availability Rules

1. **Never Assume Timeout == Rejection**: Any `ETIMEDOUT`, `ECONNRESET`, or HTTP `502/503/504` returned from `submitOrder()` throws `TIMEOUT_AMBIGUOUS`. `COMP-EXEC` must transition the order to `SUBMISSION_UNKNOWN` and halt automated retries until `reconcilePositions()` checks live broker positions and working orders.
2. **Error Normalization**: Raw HTTP statuses and Capital.com `errorCode` strings (e.g., `error.invalid.stoploss.maxvalue`, `error.not-enough-funds`, `error.market.closed`) are mapped cleanly to `NormalizedBrokerErrorCode` without leaking raw `CST` or `X-SECURITY-TOKEN` headers.
3. **Fail-Closed Disconnection**: If `getSessionDiagnostics().connected` becomes `false` (401/expired session), Risk Engine blocks all new entries immediately.
