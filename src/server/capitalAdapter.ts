import crypto from 'node:crypto';
import WebSocket from 'ws';
import { appendAuditEvent, db, getActiveEnvironment, setActiveEnvironment } from './db.ts';
import type {
  BrokerAccountSummary,
  BrokerEnvironment,
  Candle,
  MarketQuote,
  OrderSide,
  OrderType,
} from './types.ts';

const CAPITAL_REST_ENDPOINTS: Record<BrokerEnvironment, string> = {
  DEMO: 'https://demo-api-capital.backend-capital.com',
  LIVE: 'https://api-capital.backend-capital.com',
};

const CAPITAL_WS_ENDPOINT = 'wss://api-streaming-capital.backend-capital.com/connect';

const MAX_WS_SUBSCRIPTIONS = 40;
const MAX_REST_RPS = 10;
const MIN_ORDER_INTERVAL_MS = 120; // Capital.com limit: max 1 creation per 0.1s
const PING_INTERVAL_MS = 8 * 60 * 1000; // Keepalive before 10m expiry

interface VaultCredentials {
  apiKey: string;
  identifier: string;
  password: string;
}

interface ActiveSession {
  environment: BrokerEnvironment;
  cst: string;
  securityToken: string;
  currentAccountId: string | null;
  connectedAt: string;
  lastPingAt: string;
}

type QuoteListener = (quote: MarketQuote) => void;

class CapitalComAdapter {
  private credentials: Partial<Record<BrokerEnvironment, VaultCredentials>> = {};
  private session: ActiveSession | null = null;
  private ws: WebSocket | null = null;
  private wsConnected = false;
  private subscribedEpics = new Set<string>();
  private latestQuotes = new Map<string, MarketQuote>();
  private quoteListeners = new Set<QuoteListener>();
  private pingTimer: NodeJS.Timeout | null = null;

  // Rate limiting & serialized execution queue
  private requestTimestamps: number[] = [];
  private lastOrderTimestamp = 0;
  private orderQueue: Promise<unknown> = Promise.resolve();
  private demoHourlyOrderCount = 0;
  private demoHourlyResetAt = Date.now() + 3600_000;
  private lastError: string | null = null;

  constructor() {
    this.loadEnvCredentials();
  }

  private loadEnvCredentials(): void {
    const demoKey = (process.env.CAPITAL_DEMO_API_KEY || '').trim();
    const demoId = (process.env.CAPITAL_DEMO_IDENTIFIER || '').trim();
    const demoPass = (process.env.CAPITAL_DEMO_PASSWORD || '').trim();
    if (demoKey && demoId && demoPass) {
      this.credentials.DEMO = {
        apiKey: demoKey,
        identifier: demoId,
        password: demoPass,
      };
    }

    const liveKey = (process.env.CAPITAL_LIVE_API_KEY || '').trim();
    const liveId = (process.env.CAPITAL_LIVE_IDENTIFIER || '').trim();
    const livePass = (process.env.CAPITAL_LIVE_PASSWORD || '').trim();
    if (liveKey && liveId && livePass) {
      this.credentials.LIVE = {
        apiKey: liveKey,
        identifier: liveId,
        password: livePass,
      };
    }
  }

  public onQuote(listener: QuoteListener): () => void {
    this.quoteListeners.add(listener);
    return () => {
      this.quoteListeners.delete(listener);
    };
  }

  public getQuote(epic: string): MarketQuote | null {
    const quote = this.latestQuotes.get(epic) ?? null;
    if (!quote) return null;
    return quote;
  }

  public getAllQuotes(): MarketQuote[] {
    return Array.from(this.latestQuotes.values());
  }

  public getDiagnostics() {
    const env = getActiveEnvironment();
    const now = Date.now();
    if (now > this.demoHourlyResetAt) {
      this.demoHourlyOrderCount = 0;
      this.demoHourlyResetAt = now + 3600_000;
    }

    return {
      environment: env,
      restBaseUrl: CAPITAL_REST_ENDPOINTS[env],
      wsEndpoint: CAPITAL_WS_ENDPOINT,
      connected: Boolean(this.session && this.session.environment === env),
      wsConnected: this.wsConnected,
      hasEnvCredentials: {
        DEMO: Boolean(process.env.CAPITAL_DEMO_API_KEY),
        LIVE: Boolean(process.env.CAPITAL_LIVE_API_KEY),
      },
      hasSessionCredentials: {
        DEMO: Boolean(this.credentials.DEMO),
        LIVE: Boolean(this.credentials.LIVE),
      },
      currentAccountId: this.session?.currentAccountId ?? null,
      connectedAt: this.session?.connectedAt ?? null,
      lastPingAt: this.session?.lastPingAt ?? null,
      subscribedEpicsCount: this.subscribedEpics.size,
      maxSubscriptions: MAX_WS_SUBSCRIPTIONS,
      demoHourlyOrderCount: this.demoHourlyOrderCount,
      demoHourlyOrderLimit: 1000,
      lastError: this.lastError,
    };
  }

  private async enforceRateLimit(): Promise<void> {
    const now = Date.now();
    this.requestTimestamps = this.requestTimestamps.filter((ts) => now - ts < 1000);
    if (this.requestTimestamps.length >= MAX_REST_RPS) {
      const oldest = this.requestTimestamps[0];
      const waitMs = Math.max(25, 1000 - (now - oldest) + 10);
      await new Promise((r) => setTimeout(r, waitMs));
    }
    this.requestTimestamps.push(Date.now());
  }

  private async capitalFetch<T>(
    env: BrokerEnvironment,
    path: string,
    options: RequestInit = {},
    authenticated = true
  ): Promise<{ data: T; headers: Headers }> {
    await this.enforceRateLimit();
    const baseUrl = CAPITAL_REST_ENDPOINTS[env];
    const headers = new Headers(options.headers || {});
    headers.set('Content-Type', 'application/json');

    if (authenticated) {
      if (!this.session || this.session.environment !== env) {
        throw new Error(`No active Capital.com ${env} session. Connect first.`);
      }
      headers.set('CST', this.session.cst);
      headers.set('X-SECURITY-TOKEN', this.session.securityToken);
    }

    const res = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers,
    });

    if (!res.ok) {
      const text = await res.text();
      let parsedMsg = text;
      try {
        const j = JSON.parse(text);
        parsedMsg = j.errorCode || j.message || text;
      } catch {
        // keep raw text
      }
      throw new Error(`Capital.com API ${res.status} (${path}): ${parsedMsg}`);
    }

    const raw = await res.text();
    const data = raw ? (JSON.parse(raw) as T) : ({} as T);
    return { data, headers: res.headers };
  }

  private encryptCapitalPassword(
    password: string,
    encryptionKeyBase64: string,
    timestamp: number
  ): string {
    const payload = Buffer.from(`${password}|${timestamp}`, 'utf8').toString('base64');
    const derBuffer = Buffer.from(encryptionKeyBase64, 'base64');
    const publicKey = crypto.createPublicKey({
      key: derBuffer,
      format: 'der',
      type: 'spki',
    });
    const encrypted = crypto.publicEncrypt(
      {
        key: publicKey,
        padding: crypto.constants.RSA_PKCS1_PADDING,
      },
      Buffer.from(payload, 'utf8')
    );
    return encrypted.toString('base64');
  }

  private maskIdentifier(id: string): string {
    if (id.length <= 4) return '****';
    return `${id.slice(0, 2)}***${id.slice(-2)}`;
  }

  public async connect(
    env: BrokerEnvironment,
    inputCreds?: VaultCredentials
  ): Promise<{
    environment: BrokerEnvironment;
    accounts: BrokerAccountSummary[];
    currentAccountId: string | null;
  }> {
    if (inputCreds) {
      this.credentials[env] = inputCreds;
    }

    const creds = this.credentials[env];
    if (!creds) {
      throw new Error(
        `Missing Capital.com ${env} credentials. Provide API key, identifier, and password or configure server env vars.`
      );
    }

    // Disconnect previous session cleanly
    await this.disconnect();
    setActiveEnvironment(env);

    try {
      // Step 1: Retrieve RSA encryption key
      const { data: keyResp } = await this.capitalFetch<{
        encryptionKey: string;
        timeStamp: number;
      }>(
        env,
        '/api/v1/session/encryptionKey',
        {
          method: 'GET',
          headers: { 'X-CAP-API-KEY': creds.apiKey },
        },
        false
      );

      // Step 2: Encrypt password per Capital.com specification
      const encryptedPassword = this.encryptCapitalPassword(
        creds.password,
        keyResp.encryptionKey,
        keyResp.timeStamp
      );

      // Step 3: Create authenticated session
      const { data: sessionResp, headers } = await this.capitalFetch<{
        currentAccountId?: string;
        accountInfo?: Record<string, unknown>;
      }>(
        env,
        '/api/v1/session',
        {
          method: 'POST',
          headers: { 'X-CAP-API-KEY': creds.apiKey },
          body: JSON.stringify({
            identifier: creds.identifier,
            password: encryptedPassword,
            encryptedPassword: true,
          }),
        },
        false
      );

      const cst = headers.get('CST');
      const securityToken = headers.get('X-SECURITY-TOKEN');
      if (!cst || !securityToken) {
        throw new Error('Capital.com session response missing CST or X-SECURITY-TOKEN headers.');
      }

      const now = new Date().toISOString();
      this.session = {
        environment: env,
        cst,
        securityToken,
        currentAccountId: sessionResp.currentAccountId ?? null,
        connectedAt: now,
        lastPingAt: now,
      };
      this.lastError = null;

      db.prepare(
        `INSERT INTO broker_connections (
          id, broker_code, environment, identifier_masked, status, last_connected_at, last_error, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(broker_code, environment) DO UPDATE SET
          identifier_masked = excluded.identifier_masked,
          status = excluded.status,
          last_connected_at = excluded.last_connected_at,
          last_error = NULL,
          updated_at = excluded.updated_at`
      ).run(
        `capital-${env.toLowerCase()}`,
        'CAPITAL_COM',
        env,
        this.maskIdentifier(creds.identifier),
        'CONNECTED',
        now,
        null,
        now
      );

      const accounts = await this.syncAccounts(env);
      this.startKeepalive();
      this.connectWebSocket();

      appendAuditEvent({
        actor: 'OWNER',
        action: 'BROKER_CONNECTED',
        entityType: 'BROKER_CONNECTION',
        entityId: `capital-${env.toLowerCase()}`,
        environment: env,
        correlationId: crypto.randomUUID(),
        result: 'SUCCESS',
        metadata: {
          accountCount: accounts.length,
          currentAccountId: this.session.currentAccountId,
        },
      });

      return {
        environment: env,
        accounts,
        currentAccountId: this.session.currentAccountId,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.lastError = msg;
      const now = new Date().toISOString();
      db.prepare(
        `INSERT INTO broker_connections (
          id, broker_code, environment, identifier_masked, status, last_error, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(broker_code, environment) DO UPDATE SET
          status = excluded.status,
          last_error = excluded.last_error,
          updated_at = excluded.updated_at`
      ).run(
        `capital-${env.toLowerCase()}`,
        'CAPITAL_COM',
        env,
        this.maskIdentifier(creds.identifier),
        'ERROR',
        msg,
        now
      );
      appendAuditEvent({
        actor: 'SYSTEM',
        action: 'BROKER_CONNECT_FAILED',
        entityType: 'BROKER_CONNECTION',
        entityId: `capital-${env.toLowerCase()}`,
        environment: env,
        correlationId: crypto.randomUUID(),
        result: 'FAILURE',
        metadata: { error: msg },
      });
      throw err;
    }
  }

  public async disconnect(): Promise<void> {
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore close error
      }
      this.ws = null;
      this.wsConnected = false;
    }
    this.session = null;
    this.latestQuotes.clear();
  }

  private startKeepalive(): void {
    if (this.pingTimer) clearInterval(this.pingTimer);
    this.pingTimer = setInterval(async () => {
      if (!this.session) return;
      try {
        await this.capitalFetch(this.session.environment, '/api/v1/ping', { method: 'GET' });
        this.session.lastPingAt = new Date().toISOString();
        if (this.ws && this.wsConnected) {
          this.ws.send(
            JSON.stringify({
              destination: 'ping',
              correlationId: crypto.randomUUID(),
              cst: this.session.cst,
              securityToken: this.session.securityToken,
            })
          );
        }
      } catch (err) {
        this.lastError = err instanceof Error ? err.message : String(err);
      }
    }, PING_INTERVAL_MS);
  }

  private connectWebSocket(): void {
    if (!this.session) return;
    const currentSession = this.session;
    const ws = new WebSocket(CAPITAL_WS_ENDPOINT);
    this.ws = ws;

    ws.on('open', () => {
      this.wsConnected = true;
      const rows = db
        .prepare('SELECT broker_epic FROM instruments WHERE subscribed = 1 LIMIT 40')
        .all() as { broker_epic: string }[];
      const epics = rows.map((r) => r.broker_epic);
      this.subscribedEpics = new Set(epics);
      if (epics.length > 0) {
        ws.send(
          JSON.stringify({
            destination: 'marketData.subscribe',
            correlationId: crypto.randomUUID(),
            cst: currentSession.cst,
            securityToken: currentSession.securityToken,
            payload: { epics },
          })
        );
      }
    });

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as {
          destination?: string;
          payload?: {
            epic?: string;
            bid?: number;
            ofr?: number;
            timestamp?: number;
          };
        };
        if (msg.destination === 'quote' && msg.payload?.epic) {
          const bid = Number(msg.payload.bid ?? 0);
          const ask = Number(msg.payload.ofr ?? bid);
          if (!Number.isFinite(bid) || !Number.isFinite(ask) || bid <= 0) return;
          const mid = (bid + ask) / 2;
          const spread = Math.max(0, ask - bid);
          const spreadPct = mid > 0 ? (spread / mid) * 100 : 0;
          const quote: MarketQuote = {
            epic: msg.payload.epic,
            symbol: msg.payload.epic,
            bid,
            ask,
            mid,
            spread,
            spreadPct,
            brokerTimestamp: msg.payload.timestamp
              ? new Date(msg.payload.timestamp).toISOString()
              : new Date().toISOString(),
            receivedAt: new Date().toISOString(),
            source: 'CAPITAL_COM_WS',
            stale: false,
          };
          this.latestQuotes.set(quote.epic, quote);
          for (const listener of this.quoteListeners) {
            listener(quote);
          }
        }
      } catch {
        // ignore malformed frames
      }
    });

    ws.on('close', () => {
      this.wsConnected = false;
    });

    ws.on('error', (err) => {
      this.lastError = err.message;
      this.wsConnected = false;
    });
  }

  public updateSubscriptions(epics: string[]): void {
    const capped = epics.slice(0, MAX_WS_SUBSCRIPTIONS);
    this.subscribedEpics = new Set(capped);
    if (this.ws && this.wsConnected && this.session && capped.length > 0) {
      this.ws.send(
        JSON.stringify({
          destination: 'marketData.subscribe',
          correlationId: crypto.randomUUID(),
          cst: this.session.cst,
          securityToken: this.session.securityToken,
          payload: { epics: capped },
        })
      );
    }
  }

  public async getServerTime(env: BrokerEnvironment): Promise<{ serverTime: string }> {
    const { data } = await this.capitalFetch<{ serverTime: string }>(
      env,
      '/api/v1/time',
      { method: 'GET' },
      false
    );
    return data;
  }

  public async syncAccounts(env: BrokerEnvironment): Promise<BrokerAccountSummary[]> {
    const { data } = await this.capitalFetch<{
      accounts: Array<{
        accountId: string;
        accountName: string;
        accountType: string;
        preferred: boolean;
        currency: string;
        balance: {
          balance: number;
          deposit: number;
          profitLoss: number;
          available: number;
        };
      }>;
    }>(env, '/api/v1/accounts', { method: 'GET' });

    const now = new Date().toISOString();
    const upsert = db.prepare(
      `INSERT INTO trading_accounts (
        id, broker_account_id, environment, account_name, currency,
        balance, available, equity, profit_loss, used_margin, preferred, last_synced_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(broker_account_id, environment) DO UPDATE SET
        account_name = excluded.account_name,
        currency = excluded.currency,
        balance = excluded.balance,
        available = excluded.available,
        equity = excluded.equity,
        profit_loss = excluded.profit_loss,
        used_margin = excluded.used_margin,
        preferred = excluded.preferred,
        last_synced_at = excluded.last_synced_at`
    );

    const summaries: BrokerAccountSummary[] = (data.accounts || []).map((acc) => {
      const balance = Number(acc.balance?.balance ?? 0);
      const profitLoss = Number(acc.balance?.profitLoss ?? 0);
      const available = Number(acc.balance?.available ?? 0);
      const equity = balance + profitLoss;
      const usedMargin = Math.max(0, equity - available);
      const marginUtilizationPct = equity > 0 ? (usedMargin / equity) * 100 : 0;

      upsert.run(
        `${env.toLowerCase()}-${acc.accountId}`,
        acc.accountId,
        env,
        acc.accountName || acc.accountId,
        acc.currency || 'USD',
        String(balance),
        String(available),
        String(equity),
        String(profitLoss),
        String(usedMargin),
        acc.preferred ? 1 : 0,
        now
      );

      return {
        accountId: acc.accountId,
        accountName: acc.accountName,
        accountType: acc.accountType,
        currency: acc.currency,
        balance,
        deposit: Number(acc.balance?.deposit ?? 0),
        profitLoss,
        available,
        equity,
        usedMargin,
        marginUtilizationPct,
        environment: env,
        preferred: Boolean(acc.preferred),
        lastSyncedAt: now,
      };
    });

    return summaries;
  }

  public async switchAccount(env: BrokerEnvironment, accountId: string): Promise<void> {
    await this.capitalFetch(env, '/api/v1/session', {
      method: 'PUT',
      body: JSON.stringify({ accountId }),
    });
    if (this.session) {
      this.session.currentAccountId = accountId;
    }
    // Reconnect WS per Capital.com requirement when switching active account
    if (this.ws) {
      this.ws.close();
      this.connectWebSocket();
    }
  }

  public async searchMarkets(env: BrokerEnvironment, searchTerm: string) {
    const { data } = await this.capitalFetch<{
      markets: Array<Record<string, unknown>>;
    }>(env, `/api/v1/markets?searchTerm=${encodeURIComponent(searchTerm)}`, {
      method: 'GET',
    });
    return data.markets || [];
  }

  public async getMarketDetails(env: BrokerEnvironment, epic: string) {
    const { data } = await this.capitalFetch<Record<string, unknown>>(
      env,
      `/api/v1/markets/${encodeURIComponent(epic)}`,
      { method: 'GET' }
    );
    return data;
  }

  public async getHistoricalPrices(
    env: BrokerEnvironment,
    epic: string,
    resolution = 'HOUR',
    max = 200
  ): Promise<Candle[]> {
    const safeMax = Math.min(1000, Math.max(10, max));
    const { data } = await this.capitalFetch<{
      prices: Array<{
        snapshotTimeUTC?: string;
        snapshotTime?: string;
        openPrice: { bid: number; ask: number };
        highPrice: { bid: number; ask: number };
        lowPrice: { bid: number; ask: number };
        closePrice: { bid: number; ask: number };
        lastTradedVolume?: number;
      }>;
    }>(
      env,
      `/api/v1/prices/${encodeURIComponent(epic)}?resolution=${encodeURIComponent(
        resolution
      )}&max=${safeMax}`,
      { method: 'GET' }
    );

    return (data.prices || []).map((p) => ({
      timestamp: p.snapshotTimeUTC || p.snapshotTime || new Date().toISOString(),
      open: (p.openPrice.bid + p.openPrice.ask) / 2,
      high: (p.highPrice.bid + p.highPrice.ask) / 2,
      low: (p.lowPrice.bid + p.lowPrice.ask) / 2,
      close: (p.closePrice.bid + p.closePrice.ask) / 2,
      volume: Number(p.lastTradedVolume ?? 0),
    }));
  }

  public async getPositions(env: BrokerEnvironment) {
    const { data } = await this.capitalFetch<{
      positions: Array<{
        position: {
          dealId: string;
          dealReference: string;
          size: number;
          direction: 'BUY' | 'SELL';
          level: number;
          upl: number;
          stopLevel?: number;
          profitLevel?: number;
          createdDateUTC: string;
        };
        market: {
          epic: string;
          instrumentName: string;
          bid: number;
          offer: number;
        };
      }>;
    }>(env, '/api/v1/positions', { method: 'GET' });
    return data.positions || [];
  }

  public async getWorkingOrders(env: BrokerEnvironment) {
    const { data } = await this.capitalFetch<{
      workingOrders: Array<Record<string, unknown>>;
    }>(env, '/api/v1/workingorders', { method: 'GET' });
    return data.workingOrders || [];
  }

  private async enqueueExecution<T>(fn: () => Promise<T>): Promise<T> {
    const run = this.orderQueue.then(async () => {
      const elapsed = Date.now() - this.lastOrderTimestamp;
      if (elapsed < MIN_ORDER_INTERVAL_MS) {
        await new Promise((r) => setTimeout(r, MIN_ORDER_INTERVAL_MS - elapsed));
      }
      this.lastOrderTimestamp = Date.now();
      return fn();
    });
    this.orderQueue = run.catch(() => undefined);
    return run;
  }

  public async submitOrder(params: {
    env: BrokerEnvironment;
    epic: string;
    side: OrderSide;
    orderType: OrderType;
    size: number;
    level?: number;
    stopLoss: number;
    takeProfit?: number;
  }): Promise<{ dealReference: string }> {
    return this.enqueueExecution(async () => {
      if (params.env === 'DEMO') {
        this.demoHourlyOrderCount += 1;
      }

      if (params.orderType === 'MARKET') {
        const body: Record<string, unknown> = {
          epic: params.epic,
          direction: params.side,
          size: params.size,
          stopLevel: params.stopLoss,
        };
        if (params.takeProfit) {
          body.profitLevel = params.takeProfit;
        }
        const { data } = await this.capitalFetch<{ dealReference: string }>(
          params.env,
          '/api/v1/positions',
          {
            method: 'POST',
            body: JSON.stringify(body),
          }
        );
        return data;
      } else {
        const body: Record<string, unknown> = {
          epic: params.epic,
          direction: params.side,
          size: params.size,
          level: params.level,
          type: params.orderType,
          stopLevel: params.stopLoss,
        };
        if (params.takeProfit) {
          body.profitLevel = params.takeProfit;
        }
        const { data } = await this.capitalFetch<{ dealReference: string }>(
          params.env,
          '/api/v1/workingorders',
          {
            method: 'POST',
            body: JSON.stringify(body),
          }
        );
        return data;
      }
    });
  }

  public async getConfirmation(env: BrokerEnvironment, dealReference: string) {
    const { data } = await this.capitalFetch<{
      date: string;
      status: string;
      reason?: string;
      dealStatus: 'ACCEPTED' | 'REJECTED';
      epic: string;
      dealReference: string;
      dealId: string;
      affectedDeals?: Array<{ dealId: string; status: string }>;
      level?: number;
      size?: number;
      direction?: OrderSide;
    }>(env, `/api/v1/confirms/${encodeURIComponent(dealReference)}`, {
      method: 'GET',
    });
    return data;
  }

  public async modifyPosition(
    env: BrokerEnvironment,
    dealId: string,
    stopLevel?: number,
    profitLevel?: number
  ) {
    const body: Record<string, unknown> = {};
    if (stopLevel !== undefined) body.stopLevel = stopLevel;
    if (profitLevel !== undefined) body.profitLevel = profitLevel;
    const { data } = await this.capitalFetch<{ dealReference: string }>(
      env,
      `/api/v1/positions/${encodeURIComponent(dealId)}`,
      {
        method: 'PUT',
        body: JSON.stringify(body),
      }
    );
    return data;
  }

  public async closePosition(env: BrokerEnvironment, dealId: string) {
    return this.enqueueExecution(async () => {
      const { data } = await this.capitalFetch<{ dealReference: string }>(
        env,
        `/api/v1/positions/${encodeURIComponent(dealId)}`,
        { method: 'DELETE' }
      );
      return data;
    });
  }

  public async cancelWorkingOrder(env: BrokerEnvironment, dealId: string) {
    return this.enqueueExecution(async () => {
      const { data } = await this.capitalFetch<{ dealReference: string }>(
        env,
        `/api/v1/workingorders/${encodeURIComponent(dealId)}`,
        { method: 'DELETE' }
      );
      return data;
    });
  }

  public async getClientSentiment(env: BrokerEnvironment, marketIds: string[]) {
    const { data } = await this.capitalFetch<{
      clientSentiments: Array<{
        marketId: string;
        longPositionPercentage: number;
        shortPositionPercentage: number;
      }>;
    }>(
      env,
      `/api/v1/clientsentiment?marketIds=${encodeURIComponent(marketIds.join(','))}`,
      { method: 'GET' }
    );
    return data.clientSentiments || [];
  }
}

export const capitalAdapter = new CapitalComAdapter();
