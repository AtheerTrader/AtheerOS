# **ATHEER Trading Pro**

## **Foundational Platform Architecture & Engineering Specification**

**Document ID:** ATP-FAS-001\
**Version:** 1.0.0\
**Status:** Foundational Engineering Baseline — Proposed for Owner Approval\
**Document Classification:** Private — Proprietary Engineering Documentation\
**Language:** English\
**Platform Model:** Fully Web-Based\
**Broker Integration:** Capital.com CFD Trading API\
**Primary Asset Classes:** Commodities, Precious Metals, and other supported CFD instruments\
**Trading Modes:** Manual Trading, Algorithmic Trading, and AI-Assisted Trading\
**Execution Environments:** Demo and Live\
**Architecture Philosophy:** Build Once. Develop Continuously.

# **Document Purpose and Engineering Mandate**

This document establishes the engineering foundation for ATHEER Trading Pro.

ATHEER is conceived as a private, owner-controlled, intelligent algorithmic trading platform. It is not merely a charting application, a collection of technical indicators, a trading signal generator, or an AI chatbot that recommends buy and sell opportunities.

It is intended to become a complete trading system capable of:

1. Connecting to authorized financial brokers.
2. Receiving and processing real-time market data.
3. Monitoring financial instruments and market conditions continuously.
4. Conducting quantitative, technical, statistical, and AI-assisted analysis.
5. Identifying and evaluating potential trading opportunities.
6. Generating algorithmic trading decisions.
7. Applying centralized risk controls before every order.
8. Submitting authorized orders to the broker.
9. Managing open positions throughout their lifecycle.
10. Dynamically evaluating stop-losses, take-profits, and changing market conditions.
11. Closing positions when predefined or dynamically evaluated conditions require it.
12. Reconciling internal trading records against actual broker records.
13. Maintaining complete audit trails and operational observability.
14. Providing the owner with direct control over trading configurations, permissions, capital exposure, and execution authority.

The platform must support both simulated trading through Capital.com Demo and real-money trading through Capital.com Live, with strict separation between the two environments.

The system must be engineered so that its foundational architecture remains stable while new capabilities can be introduced incrementally.

**The objective is to avoid repeated architectural resets, duplicated implementation, and development that cannot be carried forward.**

The engineering approach is therefore:

- Establish requirements before implementation.
- Resolve critical architectural decisions before committing to technology.
- Define explicit contracts between system components.
- Implement vertical trading capabilities rather than disconnected features.
- Verify each capability through reproducible tests.
- Preserve all accepted engineering decisions and evidence.
- Require explicit owner authorization for consequential trading and architectural decisions.

# **Document Control and Scope**

This specification is the parent engineering reference for the ATHEER documentation suite.

It establishes the common terminology, system boundaries, architectural principles, component responsibilities, technology direction, security requirements, and implementation sequence.

The following subordinate engineering documents are defined as part of the same specification:

| Document ID | Document                                       | Primary responsibility                                                  |
| ----------- | ---------------------------------------------- | ----------------------------------------------------------------------- |
| ATP-PRD-001 | Product Requirements Document                  | Product vision, objectives, users, capabilities and acceptance criteria |
| ATP-SRS-001 | Software Requirements Specification            | Functional and non-functional software requirements                     |
| ATP-SAD-001 | Software Architecture Document                 | System architecture, components, interfaces and deployment              |
| ATP-DBD-001 | Database Design Specification                  | Data model, entities, relationships, constraints and persistence        |
| ATP-API-001 | API Contract Specification                     | Internal APIs, broker adapters, events and integration contracts        |
| ATP-TFD-001 | Trading Flow Specification                     | Market-data-to-order execution and position lifecycle                   |
| ATP-RSK-001 | Risk Engine Specification                      | Capital protection, exposure controls and trading authorization         |
| ATP-AI-001  | AI and Quantitative Intelligence Specification | Strategy intelligence, models, research and decision support            |
| ATP-SEC-001 | Security and Access Control Specification      | Authentication, authorization, secrets and threat controls              |
| ATP-TST-001 | Testing and Verification Strategy              | Unit, integration, simulation, safety and acceptance testing            |
| ATP-OPS-001 | Deployment and Operations Specification        | Infrastructure, monitoring, recovery and operational governance         |
| ATP-ADR-001 | Architecture Decision Register                 | Approved technology and architecture decisions                          |

These documents are not independent designs. They must share the same system boundaries, domain model, terminology, and interface contracts.

## **1. Document governance**

The following authority model applies:

- **Project Owner:** Final authority over product direction, capital exposure policies, live-trading activation, and reserved architectural decisions.
- **Chief Engineer / Head of Engineering:** Responsible for architecture, engineering consistency, technical implementation, and verification.
- **Engineering Components:** Must operate within their documented contracts and permissions.
- **AI Components:** May analyze, calculate, evaluate, and propose decisions within approved policies. They do not possess unrestricted authority over capital or system safety controls.

No component may bypass the centralized Risk Engine or the authorized execution pathway.

A documented proposal is not an approved implementation.

An implementation is not accepted merely because it compiles.

A passing test suite does not, by itself, establish operational readiness or authorize live trading.

# **PART I — PRODUCT REQUIREMENTS DOCUMENT (PRD)**

**Document ID:** ATP-PRD-001

## **2. Product Definition**

### **2.1 Product identity**

**Product name:** ATHEER Trading Pro

**Product category:** Private Intelligent Algorithmic Trading Platform.

**Operating model:** Fully Web-Based.

**Primary purpose:** Autonomous and owner-supervised execution of algorithmic trading strategies in supported financial markets.

ATHEER will provide a centralized environment in which market intelligence, quantitative research, strategy execution, capital management, and operational monitoring work together.

### **2.2 Product vision**

To develop an intelligent trading platform that functions as an extension of an experienced professional trader.

The platform should be capable of:

- Understanding market conditions through quantitative analysis.
- Identifying potential opportunities across supported instruments.
- Evaluating opportunities against multiple independent criteria.
- Selecting strategies according to current market regimes.
- Calculating position sizes based on risk and capital constraints.
- Executing trades through authorized broker connections.
- Monitoring open positions continuously.
- Adjusting position-management objectives when justified by new information.
- Recognizing deteriorating conditions and responding according to predefined policies.
- Preserving capital through strict, centralized risk management.

The system must never assume that artificial intelligence can guarantee profitability or eliminate market risk.

### **2.3 Product objectives**

| ID     | Objective                     | Expected outcome                                                   |
| ------ | ----------------------------- | ------------------------------------------------------------------ |
| PO-001 | Broker connectivity           | Reliable Capital.com Demo and Live integration                     |
| PO-002 | Real-time market intelligence | Continuous market-data ingestion and processing                    |
| PO-003 | Quantitative analysis         | Accurate indicators, statistics and market features                |
| PO-004 | Strategy management           | Configurable and independently testable strategies                 |
| PO-005 | Automated execution           | Controlled algorithmic order submission                            |
| PO-006 | Manual trading                | Owner-controlled manual execution through the same safety controls |
| PO-007 | Risk management               | Centralized pre-trade and ongoing risk enforcement                 |
| PO-008 | Position management           | Continuous monitoring and lifecycle management                     |
| PO-009 | AI intelligence               | AI-assisted market analysis and decision support                   |
| PO-010 | Portfolio visibility          | Unified account, position and exposure monitoring                  |
| PO-011 | Auditability                  | Complete event history and execution reconciliation                |
| PO-012 | Extensibility                 | Modular architecture for future capabilities                       |

### **2.4 Scope**

**Included in the initial product scope**

1. Web-based application.
2. Secure user authentication.
3. Capital.com API integration.
4. Demo and Live account configuration.
5. Instrument discovery.
6. Real-time price streaming.
7. Historical market-data access.
8. Native charting infrastructure.
9. Technical indicator calculations.
10. Strategy configuration.
11. Backtesting infrastructure.
12. Paper trading and simulation.
13. Centralized Risk Engine.
14. Order management.
15. Position management.
16. Execution reconciliation.
17. Notifications and audio alerts.
18. AI-assisted analytical services.
19. Administrative settings.
20. Audit and operational monitoring.

**Outside the initial release scope**

- Unrestricted autonomous AI control over live capital.
- Unapproved third-party broker integrations.
- Unverified high-frequency trading capabilities.
- Guaranteed profitability.
- Unsupervised deployment of newly trained models.
- Direct AI-generated broker orders without deterministic authorization.

These may be reconsidered through formal product and architecture decisions.

## **3. Product operating modes**

ATHEER must support three distinct operational modes.

### **3.1 Manual Trading**

The owner selects the instrument, direction, position size, and order parameters.

The platform validates the order through the Risk Engine before submission.

### **3.2 Algorithmic Trading**

An enabled strategy generates trading intentions from market conditions.

The intention is evaluated by the Risk Engine and then passed to the Execution Gateway.

### **3.3 AI-Assisted Trading**

AI services evaluate market context, identify potential scenarios, assess strategy performance, and produce structured analytical outputs.

AI recommendations must be translated into validated, deterministic trading intents before execution.

AI must never directly access broker credentials or bypass risk authorization.

## **4. Initial instrument universe**

The initial strategy and instrument priorities are:

| Instrument category | Initial instruments     | Priority |
| ------------------- | ----------------------- | -------- |
| Precious metals     | Gold CFDs               | High     |
| Energy              | Oil CFDs                | High     |
| Precious metals     | Silver CFDs             | Medium   |
| Major indices       | Supported index CFDs    | Later    |
| Forex               | Selected currency pairs | Later    |

Instrument identifiers must be obtained dynamically from Capital.com rather than hardcoded.

The platform must distinguish between:

- Internal instrument identifier.
- Broker instrument identifier (`epic`).
- Display name.
- Asset class.
- Currency.
- Minimum deal size.
- Deal-size increment.
- Trading hours.
- Market status.
- Contract specifications.
- Margin requirements.
- Stop-distance restrictions.

The availability of any instrument depends on the user's broker account, jurisdiction, and applicable product permissions.

## **5. Product acceptance criteria**

The product is not considered to have achieved its first meaningful operational milestone until it can demonstrate the following complete workflow:

1. Authenticate with a Capital.com Demo account.
2. Retrieve available account information.
3. Discover a supported instrument.
4. Receive genuine broker market prices.
5. Validate market-data timestamps and freshness.
6. Calculate technical indicators.
7. Generate a strategy decision.
8. Calculate a proposed position size.
9. Pass centralized risk validation.
10. Submit a Demo order.
11. Retrieve the resulting execution status.
12. Identify the corresponding broker position.
13. Monitor the open position.
14. Modify or close the position through an authorized workflow.
15. Reconcile the final broker state with internal records.
16. Preserve the complete audit trail.

A simulated internal order is not evidence of successful broker execution.

# **PART II — SOFTWARE REQUIREMENTS SPECIFICATION (SRS)**

**Document ID:** ATP-SRS-001

## **6. System requirements**

Requirements are assigned unique identifiers to support traceability between implementation, testing, and acceptance.

### **6.1 Functional requirements**

| ID     | Requirement                                                                   | Priority |
| ------ | ----------------------------------------------------------------------------- | -------- |
| FR-001 | The system shall authenticate authorized users.                               | Critical |
| FR-002 | The system shall support Capital.com Demo connectivity.                       | Critical |
| FR-003 | The system shall support separately configured Capital.com Live connectivity. | Critical |
| FR-004 | The system shall securely store broker credentials and API secrets.           | Critical |
| FR-005 | The system shall retrieve account balances and account status.                | Critical |
| FR-006 | The system shall retrieve available trading instruments.                      | Critical |
| FR-007 | The system shall receive real-time market prices.                             | Critical |
| FR-008 | The system shall retrieve historical market data.                             | High     |
| FR-009 | The system shall calculate technical indicators.                              | High     |
| FR-010 | The system shall support strategy configuration.                              | High     |
| FR-011 | The system shall support strategy backtesting.                                | High     |
| FR-012 | The system shall support simulated trading.                                   | High     |
| FR-013 | The system shall validate all trading intents through the Risk Engine.        | Critical |
| FR-014 | The system shall route authorized orders through a unified Execution Gateway. | Critical |
| FR-015 | The system shall monitor order lifecycle states.                              | Critical |
| FR-016 | The system shall monitor open positions.                                      | Critical |
| FR-017 | The system shall support stop-loss and take-profit management.                | Critical |
| FR-018 | The system shall reconcile internal positions with broker positions.          | Critical |
| FR-019 | The system shall record all trading decisions and execution events.           | Critical |
| FR-020 | The system shall generate operational notifications.                          | High     |
| FR-021 | The system shall support configurable audio alerts.                           | Medium   |
| FR-022 | The system shall provide AI-assisted analytical capabilities.                 | High     |
| FR-023 | The system shall maintain separate Demo and Live operational contexts.        | Critical |
| FR-024 | The system shall support emergency trading suspension.                        | Critical |
| FR-025 | The system shall provide historical performance analytics.                    | High     |

### **6.2 Non-functional requirements**

| ID      | Category        | Requirement                                                                                      |
| ------- | --------------- | ------------------------------------------------------------------------------------------------ |
| NFR-001 | Reliability     | Trading services must recover from transient failures without duplicating orders.                |
| NFR-002 | Security        | Broker secrets must never be exposed to browser code.                                            |
| NFR-003 | Integrity       | Financial records must be transactionally consistent.                                            |
| NFR-004 | Performance     | Market-data processing must not depend on synchronous browser requests.                          |
| NFR-005 | Scalability     | Additional instruments and strategies must be supported without redesigning core domains.        |
| NFR-006 | Maintainability | Components must have explicit contracts and bounded responsibilities.                            |
| NFR-007 | Observability   | All critical workflows must emit structured logs, metrics and traces.                            |
| NFR-008 | Recoverability  | The system must recover internal trading state from persisted records and broker reconciliation. |
| NFR-009 | Security        | All external communication must use encrypted transport.                                         |
| NFR-010 | Auditability    | Financially consequential actions must be attributable to an actor and recorded.                 |
| NFR-011 | Extensibility   | Broker integrations must be replaceable through adapters.                                        |
| NFR-012 | Safety          | Live trading must remain disabled unless explicitly authorized.                                  |

### **6.3 Performance targets**

The following are initial engineering targets, not claims about Capital.com execution latency.

| Metric                                    | Initial target                    |
| ----------------------------------------- | --------------------------------- |
| Internal API response, p95                | Under 300 ms                      |
| Strategy evaluation, p95                  | Under 250 ms                      |
| Internal risk validation, p95             | Under 50 ms                       |
| Internal event processing, p95            | Under 500 ms                      |
| Web dashboard update after received event | Under 1 second                    |
| Critical service availability target      | 99.9% monthly                     |
| Duplicate internal order creation         | Zero tolerated                    |
| Unreconciled trading state                | Must trigger an operational alert |

External broker latency, network conditions, liquidity, spreads, and market execution conditions are outside ATHEER's direct control.

# **PART III — SOFTWARE ARCHITECTURE DOCUMENT (SAD)**

**Document ID:** ATP-SAD-001

## **7. Architectural approach**

ATHEER will use a modular, service-oriented architecture with clearly separated business domains.

The initial deployment should be a **modular monolith for the core transactional platform**, supported by independently scalable workers for market-data ingestion, quantitative computation, and AI processing where justified.

This avoids premature microservice complexity while preserving boundaries that allow future extraction.

The system must not begin as an uncontrolled collection of independent services.

### **7.1 Architectural principles**

1. Domain separation.
2. Explicit dependency direction.
3. Contract-driven integration.
4. Event-driven internal communication.
5. Centralized risk authorization.
6. Broker abstraction.
7. Immutable financial audit events.
8. Strict environment isolation.
9. Deterministic trading execution.
10. AI separation from execution authority.
11. Continuous verification.
12. Incremental architectural evolution.

## **8. High-level system architecture**

```

flowchart TB
    OWNER["Project Owner"]
    UI["ATHEER Web Application"]

    subgraph APP["Application and Access Layer"]
        AUTH["Authentication and Authorization"]
        API["Backend API / BFF"]
        WS["Realtime WebSocket Gateway"]
    end

    subgraph CORE["Core Trading Domain"]
        MD["Market Data Service"]
        QUANT["Quantitative Analysis"]
        STRAT["Strategy Engine"]
        RISK["Central Risk Engine"]
        OMS["Order Management System"]
        EXEC["Execution Gateway"]
        POS["Position Management"]
        REC["Execution Reconciliation"]
    end

    subgraph INTEL["Intelligence Domain"]
        AI["AI Orchestrator"]
        ML["ML Inference"]
        RESEARCH["Quant Research and Backtesting"]
    end

    subgraph INFRA["Infrastructure"]
        DB[("PostgreSQL")]
        CACHE[("Redis")]
        BUS["Event Bus"]
        TS[("Time-Series Storage")]
        OBS["Observability"]
        VAULT["Secrets Management"]
    end

    BROKER["Capital.com REST / WebSocket API"]

    OWNER --> UI
    UI --> AUTH
    UI --> API
    UI <--> WS

    API --> MD
    API --> STRAT
    API --> RISK
    API --> OMS

    MD --> QUANT
    QUANT --> STRAT
    STRAT --> AI
    AI --> STRAT
    STRAT --> RISK
    RISK --> EXEC
    OMS <--> EXEC
    EXEC --> BROKER
    BROKER --> REC
    REC --> POS
    POS --> RISK

    RESEARCH --> DB
    ML --> AI

    CORE --> BUS
    CORE --> DB
    MD --> TS
    CORE --> CACHE
    CORE --> OBS
    EXEC --> VAULT

```

The diagram describes logical responsibilities, not necessarily separate deployable processes.

## **9. Recommended technology stack**

Technology selection must consider maintainability, execution safety, developer productivity, financial data integrity, and ecosystem maturity.

The following is the recommended initial stack. It remains subject to explicit architecture approval and a documented technology validation spike.

| Layer                   | Recommended technology                                               | Purpose                                   |
| ----------------------- | -------------------------------------------------------------------- | ----------------------------------------- |
| Frontend                | TypeScript                                                           | Strong typing across UI and API contracts |
| Web framework           | Next.js / React                                                      | Professional web application              |
| UI styling              | Tailwind CSS                                                         | Consistent design system                  |
| Component library       | shadcn/ui                                                            | Accessible application components         |
| Charting                | TradingView Lightweight Charts or a suitable native charting library | Market visualization                      |
| Backend                 | TypeScript with NestJS                                               | Modular transactional application         |
| Quantitative engine     | Python                                                               | Research, statistical analysis and ML     |
| API documentation       | OpenAPI                                                              | Contract publication                      |
| Real-time communication | WebSocket                                                            | Live market and account updates           |
| Primary database        | PostgreSQL                                                           | Transactional financial records           |
| Time-series storage     | PostgreSQL with TimescaleDB where justified                          | Historical market observations            |
| Cache                   | Redis                                                                | Short-lived state and caching             |
| Event infrastructure    | NATS JetStream initially, subject to evaluation                      | Durable event delivery                    |
| ORM                     | Prisma or a validated SQL-first alternative                          | Database access                           |
| Validation              | Zod and backend schema validation                                    | Contract enforcement                      |
| Authentication          | OIDC-compatible identity provider                                    | Secure user authentication                |
| Secrets                 | Managed secrets service or encrypted deployment secrets              | Credential protection                     |
| Containers              | Docker                                                               | Reproducible deployment                   |
| Infrastructure          | Terraform                                                            | Infrastructure as code                    |
| Testing                 | Vitest, Pytest, Playwright                                           | Automated verification                    |
| Observability           | OpenTelemetry, Prometheus and Grafana                                | Monitoring and diagnostics                |
| CI/CD                   | GitHub Actions                                                       | Continuous integration and deployment     |

### **9.1 Why TypeScript?**

TypeScript provides a shared language for the web application, API contracts, and the primary transactional backend.

This reduces integration friction and helps maintain consistent types across application boundaries.

### **9.2 Why Python?**

Python is appropriate for quantitative research, statistical modeling, data analysis, backtesting, feature engineering, and machine learning.

It should not initially own the authoritative order lifecycle or broker execution state.

### **9.3 Why PostgreSQL?**

PostgreSQL provides:

- ACID transactions.
- Referential integrity.
- Reliable relational modeling.
- Unique constraints.
- Row-level locking.
- Transactional updates.
- Mature backup and recovery mechanisms.

These characteristics are essential for financial records and order lifecycle management.

### **9.4 Why not start with microservices?**

The initial product does not require the operational burden of dozens of distributed services.

A modular monolith allows:

- Simpler transactional boundaries.
- Easier debugging.
- Lower deployment complexity.
- Faster foundational implementation.
- Clear domain separation.
- Controlled future service extraction.

A service should become independent only when operational or scaling evidence justifies it.

## **10. Backend module boundaries**

| Module              | Responsibility                                 |
| ------------------- | ---------------------------------------------- |
| Identity            | Users, sessions and permissions                |
| Broker Integration  | Capital.com communication                      |
| Account Management  | Demo and Live account contexts                 |
| Instrument Catalog  | Broker instrument metadata                     |
| Market Data         | Prices, candles and market events              |
| Analytics           | Indicators and derived market features         |
| Strategy Management | Strategy definitions and configurations        |
| Strategy Runtime    | Signal and trading-intent generation           |
| Risk Management     | Centralized risk evaluation                    |
| Order Management    | Internal order state and lifecycle             |
| Execution           | Broker order submission                        |
| Position Management | Open and closed positions                      |
| Reconciliation      | Internal versus broker state                   |
| Portfolio           | Balance, equity and exposure views             |
| AI Intelligence     | Models, inference and analytical orchestration |
| Notifications       | In-app, audio and external notifications       |
| Audit               | Immutable record of critical actions           |
| Settings            | User-controlled platform configuration         |

Each module must expose explicit interfaces. Direct database manipulation across module boundaries is prohibited except through documented infrastructure-level mechanisms.

# **PART IV — CAPITAL.COM BROKER INTEGRATION**

**Document ID:** ATP-API-001 — External Broker Interface

## **11. Integration overview**

ATHEER will integrate with Capital.com through its official Public API.

The official API provides REST and WebSocket interfaces for market data and trading functionality. It supports market discovery, historical prices, position creation, working orders, position management, and account-related operations.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://open-api.capital.com\&sz=32)

open-api.capital.com+1



Official reference:

[Capital.com Public API Documentation](https://open-api.capital.com/?utm_source=chatgpt.com)

### **11.1 Environments**

| Environment | Base URL                                                  | ATHEER policy                               |
| ----------- | --------------------------------------------------------- | ------------------------------------------- |
| Demo        | `https://demo-api-capital.backend-capital.com`            | Default integration and testing environment |
| Live        | `https://api-capital.backend-capital.com`                 | Disabled until owner approval               |
| Streaming   | `wss://api-streaming-capital.backend-capital.com/connect` | Broker market-data connection               |

Demo and Live must have separate:

- Credential records.
- Broker sessions.
- Account identifiers.
- Configuration.
- Execution permissions.
- Internal trading contexts.
- Operational monitoring.
- Audit classifications.

**A Demo account selection must never be implemented as a simple frontend toggle that changes a URL while retaining shared execution state.**

It must be an explicit backend-controlled environment context.

## **12. Authentication and session management**

Capital.com requires API key authentication and session initialization through `POST /session`.

The API documentation describes two session tokens:

- `CST`
- `X-SECURITY-TOKEN`

Sessions have an inactivity duration of approximately ten minutes, requiring appropriate session maintenance. The API also requires 2FA to be enabled before API-key generation.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://open-api.capital.com\&sz=32)

open-api.capital.com+1



### **12.1 Authentication flow**

```

sequenceDiagram
    participant A as ATHEER
    participant V as Secrets Vault
    participant C as Capital.com

    A->>V: Retrieve authorized API credentials
    V-->>A: API key and encrypted secret material
    A->>C: Request session initialization
    C-->>A: CST and X-SECURITY-TOKEN
    A->>A: Store tokens in protected server memory
    A->>C: Authenticated account request
    C-->>A: Account information
    A->>C: Session ping when required
    C-->>A: Session status

    Note over A,C: Never expose broker credentials or session tokens to browser code.

```

The implementation must follow the broker's currently documented password-encryption requirements.

Tokens must not be written to ordinary application logs, frontend storage, or audit payloads.

### **12.2 Session failure handling**

The Broker Adapter must handle:

- Expired sessions.
- Authentication failures.
- Network interruptions.
- Rate limiting.
- Temporary broker unavailability.
- Invalid credentials.
- Account switching.
- WebSocket disconnections.

Session recovery must not automatically repeat an order-submission request whose execution outcome is unknown.

Such orders must first be reconciled against broker records.

## **13. Market-data integration**

Capital.com supports REST market-data requests and WebSocket price streaming.

Its published documentation specifies a maximum of 40 instruments subscribed simultaneously through the WebSocket API.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://open-api.capital.com\&sz=32)

open-api.capital.com+1



### **13.1 Market-data pipeline**

```

flowchart LR
    C["Capital.com WebSocket"]
    ING["Market Data Ingestion"]
    VAL["Validation and Normalization"]
    TIME["Timestamp and Freshness Check"]
    STORE[("Market Data Store")]
    BUS["Market Event Stream"]
    FEAT["Feature Engineering"]
    STRAT["Strategy Runtime"]

    C --> ING
    ING --> VAL
    VAL --> TIME
    TIME --> STORE
    TIME --> BUS
    BUS --> FEAT
    FEAT --> STRAT

```

### **13.2 Market-data requirements**

Each market event should include:

- Broker identifier.
- Internal instrument identifier.
- Bid price.
- Offer price.
- Broker timestamp, when supplied.
- Local reception timestamp.
- Normalized event timestamp.
- Sequence or event identifier, where available.
- Data source.
- Data-quality status.

The system must distinguish:

- Market price.
- Last traded price, where available.
- Bid.
- Ask.
- Mid-price.
- Spread.
- Historical candle close.

These values are not interchangeable.

### **13.3 Data integrity**

The Market Data Service must:

1. Validate numerical values.
2. Reject malformed events.
3. Track connection health.
4. Detect stale prices.
5. Monitor missing updates.
6. Preserve timestamps.
7. Handle duplicate events.
8. Avoid generating decisions from stale data.
9. Reconnect after disconnection.
10. Rebuild subscriptions after recovery.

## **14. Broker order operations**

The official API exposes position creation through `POST /positions`, working-order creation through `POST /workingorders`, and position closure through `DELETE /positions/{dealId}`.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://open-api.capital.com\&sz=32)

open-api.capital.com+1



The broker adapter must also implement the documented order confirmation and deal-status retrieval workflows.

### **14.1 Supported initial operations**

| Operation                  | API capability                                 |
| -------------------------- | ---------------------------------------------- |
| Retrieve markets           | Market endpoints                               |
| Retrieve historical prices | Historical price endpoints                     |
| Retrieve account details   | Account endpoints                              |
| Retrieve open positions    | Position endpoints                             |
| Create position            | `POST /positions`                              |
| Retrieve position          | `GET /positions/{dealId}`                      |
| Close position             | `DELETE /positions/{dealId}`                   |
| Retrieve working orders    | `GET /workingorders`                           |
| Create working order       | `POST /workingorders`                          |
| Modify working order       | Documented working-order modification endpoint |
| Cancel working order       | Documented working-order cancellation endpoint |
| Review transaction history | Activity/history endpoints                     |

Exact request schemas, response schemas, and supported parameters must be captured from the official API specification during implementation.

### **14.2 Order confirmation**

An HTTP success response must not automatically be treated as proof that a position has been successfully opened.

The adapter must:

1. Submit the request.
2. Record the returned broker deal reference.
3. Retrieve the deal confirmation status.
4. Determine whether the broker accepted, rejected, or executed the request.
5. Retrieve the resulting position when applicable.
6. Update internal order and position records.
7. Trigger reconciliation.

### **14.3 Rate limiting**

The published API documentation currently describes a maximum general request rate of 10 requests per second per user, a more restrictive order-submission rate, and a Demo limit of 1,000 position/working-order creation requests per hour. These limits must be treated as broker-specific constraints and revalidated before implementation.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://open-api.capital.com\&sz=32)

open-api.capital.com+1



ATHEER must implement:

- Centralized rate-limit tracking.
- Request prioritization.
- Exponential backoff where appropriate.
- Bounded retry policies.
- Broker request metrics.
- Protection against retry storms.

Order submissions must not be blindly retried.

# **PART V — DATABASE DESIGN SPECIFICATION**

**Document ID:** ATP-DBD-001

## **15. Database architecture**

PostgreSQL will be the authoritative persistence layer for financial and operational state.

Redis may support transient caching, distributed coordination, and short-lived runtime state. It must not become the authoritative record of orders, positions, executions, or financial balances.

### **15.1 Core entity model**

```

erDiagram
    USER ||--o{ BROKER_CONNECTION : owns
    BROKER_CONNECTION ||--o{ TRADING_ACCOUNT : provides
    TRADING_ACCOUNT ||--o{ ORDER : contains
    TRADING_ACCOUNT ||--o{ POSITION : contains
    INSTRUMENT ||--o{ ORDER : identifies
    INSTRUMENT ||--o{ POSITION : identifies
    STRATEGY ||--o{ STRATEGY_RUN : executes
    STRATEGY_RUN ||--o{ TRADING_INTENT : generates
    TRADING_INTENT ||--o| ORDER : may_create
    ORDER ||--o{ EXECUTION : receives
    POSITION ||--o{ POSITION_EVENT : generates
    ORDER ||--o{ RISK_ASSESSMENT : evaluated_by
    TRADING_INTENT ||--o{ RISK_ASSESSMENT : evaluated_by
    TRADING_ACCOUNT ||--o{ ACCOUNT_SNAPSHOT : records
    ORDER ||--o{ AUDIT_EVENT : audited_by
    POSITION ||--o{ AUDIT_EVENT : audited_by

```

## **16. Database schemas**

The initial database should be organized into logical schemas.

| Schema          | Purpose                                           |
| --------------- | ------------------------------------------------- |
| `identity`      | Users, roles, authentication                      |
| `broker`        | Connections, accounts and sessions metadata       |
| `market`        | Instruments, prices and candles                   |
| `strategy`      | Strategy definitions, versions and configurations |
| `trading`       | Intents, orders, executions and positions         |
| `risk`          | Risk policies, assessments and limits             |
| `portfolio`     | Account snapshots and exposure                    |
| `intelligence`  | Models, inference records and features            |
| `notifications` | Notification preferences and delivery             |
| `audit`         | Security and trading audit records                |
| `operations`    | System health and operational events              |

## **17. Core entities**

### **17.1&#x20;**`broker_connections`

| Field                | Type        | Description       |
| -------------------- | ----------- | ----------------- |
| id                   | UUID        | Primary key       |
| user_id              | UUID        | Owner             |
| broker_code          | VARCHAR     | Broker identifier |
| environment          | ENUM        | DEMO / LIVE       |
| credential_reference | VARCHAR     | Vault reference   |
| status               | ENUM        | Connection status |
| created_at           | TIMESTAMPTZ | Creation time     |
| updated_at           | TIMESTAMPTZ | Last update       |

### **17.2&#x20;**`trading_accounts`

| Field             | Type        | Description                 |
| ----------------- | ----------- | --------------------------- |
| id                | UUID        | Internal account identifier |
| connection_id     | UUID        | Broker connection           |
| broker_account_id | VARCHAR     | Broker account identifier   |
| environment       | ENUM        | DEMO / LIVE                 |
| currency          | VARCHAR     | Account currency            |
| account_status    | VARCHAR     | Broker status               |
| last_synced_at    | TIMESTAMPTZ | Synchronization time        |

### **17.3&#x20;**`instruments`

| Field             | Type    | Description                    |
| ----------------- | ------- | ------------------------------ |
| id                | UUID    | Internal identifier            |
| broker_code       | VARCHAR | Broker                         |
| broker_epic       | VARCHAR | Broker instrument identifier   |
| symbol            | VARCHAR | Internal symbol                |
| name              | VARCHAR | Display name                   |
| asset_class       | VARCHAR | Asset class                    |
| quote_currency    | VARCHAR | Quote currency                 |
| minimum_size      | NUMERIC | Minimum deal size              |
| size_increment    | NUMERIC | Deal-size increment            |
| contract_metadata | JSONB   | Broker contract specifications |
| active            | BOOLEAN | Availability flag              |

A unique constraint must exist on the appropriate broker and instrument identifier combination.

### **17.4&#x20;**`orders`

| Field                 | Type        | Description                 |
| --------------------- | ----------- | --------------------------- |
| id                    | UUID        | Internal order ID           |
| account_id            | UUID        | Trading account             |
| instrument_id         | UUID        | Instrument                  |
| client_order_id       | UUID        | Idempotency identifier      |
| broker_deal_reference | VARCHAR     | Broker reference            |
| broker_deal_id        | VARCHAR     | Confirmed broker identifier |
| side                  | ENUM        | BUY / SELL                  |
| order_type            | ENUM        | MARKET / LIMIT / STOP       |
| quantity              | NUMERIC     | Requested quantity          |
| requested_price       | NUMERIC     | Optional price              |
| status                | ENUM        | Order lifecycle state       |
| strategy_run_id       | UUID        | Optional strategy source    |
| risk_assessment_id    | UUID        | Risk authorization          |
| submitted_at          | TIMESTAMPTZ | Submission time             |
| confirmed_at          | TIMESTAMPTZ | Confirmation time           |

A unique constraint on `client_order_id` is mandatory.

### **17.5&#x20;**`positions`

| Field          | Type        | Description                 |
| -------------- | ----------- | --------------------------- |
| id             | UUID        | Internal position ID        |
| account_id     | UUID        | Account                     |
| instrument_id  | UUID        | Instrument                  |
| broker_deal_id | VARCHAR     | Broker position ID          |
| direction      | ENUM        | BUY / SELL                  |
| quantity       | NUMERIC     | Current size                |
| entry_price    | NUMERIC     | Average entry               |
| stop_loss      | NUMERIC     | Current stop                |
| take_profit    | NUMERIC     | Current target              |
| unrealized_pnl | NUMERIC     | Latest known unrealized P&L |
| status         | ENUM        | OPEN / CLOSING / CLOSED     |
| opened_at      | TIMESTAMPTZ | Opening time                |
| closed_at      | TIMESTAMPTZ | Closing time                |

### **17.6&#x20;**`risk_assessments`

This table records the outcome of every material risk evaluation.

It should include:

- Assessment identifier.
- Trading intent identifier.
- Account identifier.
- Applicable policy version.
- Requested exposure.
- Calculated risk.
- Relevant account equity.
- Exposure before and after the proposed trade.
- Validation results.
- Decision.
- Rejection reasons.
- Timestamp.

### **17.7&#x20;**`audit_events`

Audit events must be append-only under application policy.

Every critical action must include:

- Actor.
- Action.
- Entity type.
- Entity identifier.
- Timestamp.
- Environment.
- Correlation identifier.
- Result.
- Relevant non-secret metadata.

Passwords, API keys, authentication tokens, and other secrets must never be included.

## **18. Database integrity rules**

1. Use `NUMERIC` rather than floating-point types for persisted monetary and quantity values.
2. Use UTC timestamps.
3. Enforce foreign-key constraints.
4. Enforce unique broker identifiers within their proper scope.
5. Use database transactions for state transitions.
6. Use optimistic or pessimistic concurrency controls where needed.
7. Maintain versioned migrations.
8. Preserve historical order and position events.
9. Avoid deleting financially consequential records.
10. Design recovery procedures around broker reconciliation.

# **PART VI — API CONTRACT SPECIFICATION**

**Document ID:** ATP-API-001

## **19. Internal API architecture**

The frontend must communicate with the backend through versioned APIs.

Suggested base path:

`/api/v1`

The frontend must never call Capital.com trading endpoints directly.

### **19.1 Main API domains**

| Domain             | Endpoint group          |
| ------------------ | ----------------------- |
| Authentication     | `/auth/*`               |
| Broker connections | `/broker-connections/*` |
| Accounts           | `/accounts/*`           |
| Instruments        | `/instruments/*`        |
| Market data        | `/market-data/*`        |
| Strategies         | `/strategies/*`         |
| Backtesting        | `/backtests/*`          |
| Trading intents    | `/trading-intents/*`    |
| Risk               | `/risk/*`               |
| Orders             | `/orders/*`             |
| Positions          | `/positions/*`          |
| Portfolio          | `/portfolio/*`          |
| Notifications      | `/notifications/*`      |
| Settings           | `/settings/*`           |
| Audit              | `/audit/*`              |
| System health      | `/system/health`        |

## **20. Example trading API contracts**

### **20.1 Create a trading intent**

`POST /api/v1/trading-intents`

```

{
  "accountId": "uuid",
  "instrumentId": "uuid",
  "strategyId": "uuid",
  "direction": "BUY",
  "orderType": "MARKET",
  "requestedSize": "0.5",
  "stopLoss": "0",
  "takeProfit": "0",
  "source": "STRATEGY"
}

```

The values above are illustrative, not a valid broker order. Actual levels and quantity must be derived from instrument specifications and validated risk policies.

### **20.2 Risk evaluation**

`POST /api/v1/risk/evaluate`

```

{
  "tradingIntentId": "uuid",
  "accountId": "uuid",
  "instrumentId": "uuid",
  "direction": "BUY",
  "requestedSize": "0.5"
}

```

Illustrative response:

```

{
  "assessmentId": "uuid",
  "decision": "APPROVED",
  "policyVersion": "1.0.0",
  "reasons": [],
  "expiresAt": "2026-11-30T14:30:00Z"
}

```

Risk authorization must be bound to the specific intent, account, instrument, quantity, and applicable policy version.

It must expire after a short configurable period and be invalidated if material trading conditions change.

### **20.3 Submit an order**

`POST /api/v1/orders`

```

{
  "tradingIntentId": "uuid",
  "riskAssessmentId": "uuid",
  "idempotencyKey": "uuid"
}

```

The backend must verify that:

- The account is authorized.
- The account environment matches the request.
- The risk assessment is valid.
- The order parameters have not changed.
- The instrument is tradable.
- The broker connection is healthy.
- The trading mode permits submission.
- No conflicting order is already being processed.

### **20.4 Retrieve positions**

`GET /api/v1/positions?accountId={id}`

### **20.5 Close a position**

`POST /api/v1/positions/{id}/close`

The backend must independently validate closing authorization and ensure that the request is not duplicated.

## **21. API event contracts**

The platform should publish versioned domain events.

Examples:

- `market.price.updated`
- `market.data.stale`
- `strategy.signal.generated`
- `trading.intent.created`
- `risk.assessment.approved`
- `risk.assessment.rejected`
- `order.submission.requested`
- `order.submission.unknown`
- `order.accepted`
- `order.rejected`
- `order.filled`
- `position.opened`
- `position.updated`
- `position.closed`
- `reconciliation.mismatch.detected`
- `trading.emergency_stop.activated`

Every event should carry:

- Event ID.
- Event type.
- Schema version.
- Event timestamp.
- Correlation ID.
- Causation ID, when applicable.
- Environment.
- Aggregate identifier.
- Payload.

Events must be idempotently processed. Durable delivery and replay must be supported for critical trading events.

# **PART VII — TRADING FLOW AND EXECUTION LIFECYCLE**

**Document ID:** ATP-TFD-001

## **22. End-to-end trading architecture**

The most important engineering requirement is that all trading activity follows one controlled execution pathway.

Manual trading, algorithmic strategies, and AI-assisted strategies must ultimately converge on the same trading-intent and execution infrastructure.

### **22.1 Complete trading workflow**

```

flowchart TD
    A["Receive Real-Time Market Data"]
    B["Validate Market Data"]
    C{"Data Fresh and Valid?"}
    D["Calculate Indicators and Features"]
    E["Evaluate Market Conditions"]
    F["Strategy Evaluation"]
    G["Generate Trading Intent"]
    H["Central Risk Assessment"]
    I{"Risk Approved?"}
    J["Reject and Record Reason"]
    K["Create Internal Order"]
    L["Execution Gateway"]
    M["Submit to Capital.com"]
    N["Retrieve Deal Confirmation"]
    O{"Broker Confirmed?"}
    P["Mark Outcome Unknown and Reconcile"]
    Q["Record Execution"]
    R["Register Position"]
    S["Continuous Position Monitoring"]
    T{"Management Condition Triggered?"}
    U["Update Stop / Target"]
    V["Close Position"]
    W["Broker Reconciliation"]
    X["Finalize Position and Audit"]

    A --> B --> C
    C -- No --> A
    C -- Yes --> D --> E --> F --> G --> H
    H --> I
    I -- No --> J
    I -- Yes --> K --> L --> M --> N --> O
    O -- No or Unknown --> P
    P --> W
    O -- Yes --> Q --> R --> S --> T
    T -- No --> S
    T -- Adjust --> U --> S
    T -- Close --> V --> W --> X

```

## **23. Order lifecycle**

An order must have a formally defined state machine.

```

stateDiagram-v2
    [*] --> CREATED
    CREATED --> RISK_PENDING
    RISK_PENDING --> RISK_REJECTED
    RISK_PENDING --> RISK_APPROVED
    RISK_APPROVED --> SUBMISSION_PENDING
    SUBMISSION_PENDING --> SUBMITTED
    SUBMISSION_PENDING --> SUBMISSION_UNKNOWN
    SUBMITTED --> ACCEPTED
    SUBMITTED --> REJECTED
    ACCEPTED --> PARTIALLY_FILLED
    ACCEPTED --> FILLED
    ACCEPTED --> CANCELLED
    PARTIALLY_FILLED --> FILLED
    PARTIALLY_FILLED --> CANCELLED
    SUBMISSION_UNKNOWN --> RECONCILING
    RECONCILING --> ACCEPTED
    RECONCILING --> FILLED
    RECONCILING --> REJECTED
    RECONCILING --> MANUAL_REVIEW
    FILLED --> [*]
    REJECTED --> [*]
    CANCELLED --> [*]
    RISK_REJECTED --> [*]

```

The exact transition set must be validated against the broker's actual order and deal semantics.

### **23.1 Critical rule: Unknown execution outcomes**

Suppose ATHEER submits a BUY order and the network connection fails before receiving the response.

The platform cannot safely assume that the order failed.

The broker may have received and executed it.

Therefore:

1. Mark the order `SUBMISSION_UNKNOWN`.
2. Do not automatically resubmit.
3. Query the broker using the available deal-reference and account-history mechanisms.
4. Retrieve open positions and relevant transactions.
5. Match broker records to the internal order.
6. Resolve the state only after sufficient evidence is obtained.
7. Escalate unresolved ambiguity for owner intervention.

This rule is fundamental to preventing accidental duplicate exposure.

## **24. Position lifecycle**

```

stateDiagram-v2
    [*] --> OPENING
    OPENING --> OPEN
    OPENING --> OPENING_UNKNOWN
    OPENING_UNKNOWN --> OPEN
    OPENING_UNKNOWN --> MANUAL_REVIEW
    OPEN --> MODIFYING
    MODIFYING --> OPEN
    MODIFYING --> MODIFY_UNKNOWN
    MODIFY_UNKNOWN --> OPEN
    OPEN --> CLOSING
    CLOSING --> CLOSED
    CLOSING --> CLOSE_UNKNOWN
    CLOSE_UNKNOWN --> CLOSED
    CLOSE_UNKNOWN --> OPEN
    OPEN --> MANUAL_REVIEW
    CLOSED --> [*]

```

A position is not considered closed solely because a close request was sent.

The broker's resulting position state must be verified.

## **25. Execution Gateway design**

The Execution Gateway is the only component authorized to communicate with broker trading endpoints.

Its responsibilities include:

- Receiving approved execution commands.
- Verifying risk authorization.
- Enforcing environment isolation.
- Enforcing idempotency.
- Validating order parameters.
- Applying broker-specific constraints.
- Managing request rate limits.
- Submitting requests.
- Recording broker references.
- Processing confirmation responses.
- Handling uncertain outcomes.
- Publishing execution events.

No Strategy Engine, AI service, frontend component, or notification service may submit broker orders independently.

# **PART VIII — CENTRALIZED RISK ENGINE**

**Document ID:** ATP-RSK-001

## **26. Risk Engine mandate**

The Risk Engine is a mandatory safety boundary.

Its purpose is to prevent unauthorized, invalid, excessive, or unsafe trading activity.

It must be independent of strategy preferences and AI recommendations.

**A strategy may propose a trade. It cannot authorize itself to execute that trade.**

The Risk Engine must be deterministic, testable, versioned, and auditable.

### **26.1 Risk architecture**

```

flowchart TD
    I["Trading Intent"]
    A["Account State"]
    P["Risk Policy"]
    M["Market Conditions"]
    X["Existing Positions and Exposure"]
    V["Input Validation"]
    C["Capital and Exposure Calculation"]
    L["Risk Limit Validation"]
    Q["Portfolio Concentration Check"]
    D["Final Risk Decision"]
    AP["Approved Authorization"]
    RJ["Rejected Intent"]
    E["Execution Gateway"]

    I --> V
    A --> V
    P --> V
    M --> V
    X --> V
    V --> C --> L --> Q --> D
    D --> AP
    D --> RJ
    AP --> E

```

## **27. Risk controls**

### **27.1 Account-level controls**

- Maximum percentage of equity at risk.
- Maximum daily realized loss.
- Maximum total drawdown.
- Maximum account exposure.
- Maximum margin utilization.
- Maximum concurrent positions.
- Maximum number of orders per period.
- Maximum concentration in a single instrument.
- Maximum aggregate exposure by asset class.

### **27.2 Trade-level controls**

- Maximum position size.
- Minimum and maximum stop distance.
- Maximum acceptable spread.
- Minimum expected reward-to-risk ratio.
- Maximum risk per trade.
- Maximum deviation from the analyzed entry price.
- Instrument trading-status validation.
- Broker minimum-size and increment validation.

### **27.3 Market-condition controls**

Trading may be blocked or restricted when:

- Market prices are stale.
- The broker connection is unhealthy.
- Market spreads exceed approved limits.
- Volatility exceeds defined thresholds.
- Trading sessions are closed.
- Instrument specifications are unavailable.
- Execution conditions cannot be validated.
- Relevant account information is inconsistent.

### **27.4 Operational controls**

- Emergency stop.
- Strategy-specific suspension.
- Instrument-specific suspension.
- Account-specific suspension.
- Demo/Live permission enforcement.
- Manual owner approval requirements.
- Reconciliation failure restrictions.

## **28. Position-sizing mathematics**

Position sizing must be calculated from the account's risk budget and the instrument's actual contract specifications.

For a simple linear instrument where price movement and deal size map directly into the account's profit-and-loss currency:

\\[ R = E \times r \\]

Where:

- \\(R\\) = Maximum monetary risk.
- \\(E\\) = Account equity.
- \\(r\\) = Approved risk fraction.

If \\(D\\) represents the monetary loss per unit of position size for the proposed stop distance:

\\[ Q\_{\text{raw}} = \frac{R}{D} \\]

The permitted quantity must then be rounded down to the broker's supported size increment:

\\[ Q\_{\text{allowed}} = \left\lfloor \frac{Q\_{\text{raw}}}{\Delta Q} \right\rfloor \Delta Q \\]

Where \\(\Delta Q\\) is the broker's minimum quantity increment.

This is a conceptual sizing model. The production calculation must incorporate:

- Contract size.
- Tick or point value.
- Quote currency.
- Account currency conversion.
- Direction.
- Applicable leverage and margin.
- Broker-specific CFD calculation rules.
- Guaranteed-stop costs, where applicable.
- Spread and execution assumptions.
- Financing and other applicable charges.

### **28.1 Risk/reward calculation**

For a BUY position:

\\[ RR = \frac{TP - Entry}{Entry - SL} \\]

For a SELL position:

\\[ RR = \frac{Entry - TP}{SL - Entry} \\]

The Risk Engine must reject invalid configurations, including a stop-loss on the wrong side of the entry price.

## **29. Emergency stop architecture**

The emergency stop must be independent of the Strategy Engine.

It must support multiple operational levels:

| Level   | Function                                                |
| ------- | ------------------------------------------------------- |
| Level 1 | Stop new strategy-generated trading intents             |
| Level 2 | Disable new broker order submissions                    |
| Level 3 | Cancel eligible pending working orders                  |
| Level 4 | Request controlled closure of selected or all positions |
| Level 5 | Full trading suspension and manual intervention         |

The owner must be able to select the desired emergency action.

**Activating an emergency stop must not automatically assume that closing all open positions is always the safest action.** Market conditions, liquidity, spreads, and execution risks must be considered.

The system must preserve existing broker protections and report the actual outcome of every attempted action.

## **30. Risk policy governance**

Risk policies must be versioned.

Every order must reference the exact policy version used during authorization.

The AI system must not have permission to:

- Increase account risk limits.
- Disable risk restrictions.
- Modify emergency-stop policies.
- Change Live permissions.
- Bypass position-size validation.
- Authorize its own orders.

These controls remain under owner-governed system administration.

# **PART IX — AI AND QUANTITATIVE INTELLIGENCE ARCHITECTURE**

**Document ID:** ATP-AI-001

## **31. Intelligence philosophy**

AI should be a major analytical capability within ATHEER, but it should not become an uncontrolled replacement for the trading infrastructure.

The platform should combine:

1. Deterministic algorithmic trading.
2. Quantitative analysis.
3. Statistical modeling.
4. Machine learning.
5. Contextual AI reasoning.
6. Portfolio and risk analytics.

Each technique must have a defined responsibility.

## **32. AI architecture**

```

flowchart TB
    MD["Market Data"]
    HIST["Historical Data"]
    IND["Technical Indicators"]
    FE["Feature Engineering"]

    subgraph QUANT["Quantitative Intelligence"]
        REG["Market Regime Detection"]
        VOL["Volatility Models"]
        TREND["Trend Analysis"]
        STAT["Statistical Models"]
    end

    subgraph AI["AI Intelligence Layer"]
        ORCH["AI Orchestrator"]
        LLM["LLM Analysis"]
        ML["ML Inference"]
        SENT["Sentiment and Event Analysis"]
        EVAL["Scenario Evaluation"]
    end

    STRAT["Strategy Engine"]
    RISK["Central Risk Engine"]
    EXEC["Execution Gateway"]
    AUDIT["Decision and Model Audit"]

    MD --> FE
    HIST --> FE
    IND --> FE
    FE --> REG
    FE --> VOL
    FE --> TREND
    FE --> STAT
    REG --> ORCH
    VOL --> ORCH
    TREND --> ORCH
    STAT --> ORCH
    ORCH --> LLM
    ORCH --> ML
    ORCH --> SENT
    LLM --> EVAL
    ML --> EVAL
    SENT --> EVAL
    EVAL --> STRAT
    STRAT --> RISK --> EXEC
    EVAL --> AUDIT
    STRAT --> AUDIT

```

## **33. AI functional components**

### **33.1 Market Regime Detection**

The system should classify current conditions into regimes such as:

- Trending upward.
- Trending downward.
- Range-bound.
- High volatility.
- Low volatility.
- Breakout.
- Volatility expansion.
- Volatility contraction.

Regime classifications must include confidence, supporting features, and timestamps.

### **33.2 Quantitative indicator engine**

The initial indicator library should include:

| Category         | Indicators                                  |
| ---------------- | ------------------------------------------- |
| Trend            | SMA, EMA, WMA                               |
| Momentum         | RSI, MACD, Stochastic                       |
| Volatility       | ATR, Bollinger Bands, historical volatility |
| Volume           | Volume moving averages, volume anomalies    |
| Trend strength   | ADX                                         |
| Price structure  | Support, resistance, swing highs and lows   |
| Statistical      | Z-score, rolling mean, standard deviation   |
| Market structure | Breakout and range detection                |

Indicator implementations must be independently tested against reference calculations.

### **33.3 Machine Learning**

Potential models include:

- Gradient boosting.
- Random forests.
- Time-series forecasting models.
- Regime classifiers.
- Anomaly detection.
- Probability calibration models.

Models must be trained using time-aware validation.

Random train/test splits are insufficient for most financial time-series applications because they can introduce look-ahead bias.

### **33.4 Large Language Models**

LLMs can be used for:

- Structured market-context summaries.
- News and event interpretation.
- Strategy explanation.
- Scenario generation.
- Trade rationale summarization.
- Research assistance.
- Operational diagnostics.
- Natural-language configuration assistance.

LLMs must not be trusted as numerical authorities for order sizing, account balances, margin calculations, or broker execution state.

Those calculations belong to deterministic software.

## **34. Strategy selection and adaptive behavior**

The AI and Strategy Engine may evaluate multiple strategies and select among them according to:

- Market regime.
- Historical performance.
- Current volatility.
- Execution quality.
- Spread.
- Strategy drawdown.
- Risk budget.
- Model confidence.
- Market-event restrictions.

However, adaptive selection must operate within predefined constraints.

A strategy must not increase its permitted risk simply because its model predicts a high-probability opportunity.

## **35. Model governance**

Every model must have:

- Model identifier.
- Version.
- Training dataset reference.
- Feature specification.
- Training period.
- Validation results.
- Performance metrics.
- Deployment status.
- Approval status.
- Rollback version.

Production inference must be observable and reproducible to the extent possible.

A model update must not automatically become an active trading policy.

It must pass validation and an explicit promotion process.

## **36. Initial strategy research**

Gold and oil CFDs are the initial quantitative research priorities.

Potential strategy families:

| Strategy            | Core methodology                                   |
| ------------------- | -------------------------------------------------- |
| Trend Following     | EMA alignment, ADX and momentum                    |
| Mean Reversion      | Statistical deviation and volatility bands         |
| Breakout            | Price structure and volatility expansion           |
| Momentum            | RSI, MACD and price acceleration                   |
| Volatility Adaptive | ATR-based stops and position sizing                |
| Multi-Timeframe     | Higher-timeframe trend with lower-timeframe entry  |
| Event-Aware         | Trading restrictions around material market events |

Strategies must be evaluated through:

- Historical backtesting.
- Out-of-sample validation.
- Walk-forward analysis.
- Transaction-cost modeling.
- Spread and slippage simulation.
- Drawdown analysis.
- Profit-factor analysis.
- Risk-adjusted performance.
- Demo forward testing.

No strategy should be promoted merely because it has a high historical win rate.

# **PART X — PROFESSIONAL WEB USER INTERFACE**

**Document ID:** ATP-UI-001

## **37. Interface design philosophy**

ATHEER must look and operate like a professional trading workstation.

The interface should prioritize:

- Information density without unnecessary complexity.
- Clear financial information hierarchy.
- Real-time responsiveness.
- Consistent navigation.
- Fast access to trading operations.
- Visibility of account and execution state.
- Prominent risk information.
- Clear Demo/Live identification.
- Customizable layouts.
- Accessibility and usability.

The interface must not conceal important risk or execution information behind decorative elements.

## **38. Main application structure**

```

flowchart TB
    APP["ATHEER Trading Pro"]

    APP --> DASH["Trading Dashboard"]
    APP --> MARKETS["Markets"]
    APP --> CHARTS["Advanced Charts"]
    APP --> STRATEGIES["Strategies"]
    APP --> PORTFOLIO["Portfolio"]
    APP --> ORDERS["Orders"]
    APP --> POSITIONS["Positions"]
    APP --> AI["AI Intelligence"]
    APP --> RISK["Risk Center"]
    APP --> ANALYTICS["Analytics"]
    APP --> NOTIFY["Notifications"]
    APP --> SETTINGS["Settings"]
    APP --> ADMIN["System Administration"]

```

## **39. Required screens**

### **39.1 Main Trading Dashboard**

The primary screen should display:

- Total account equity.
- Available balance.
- Used margin.
- Available margin.
- Unrealized P&L.
- Realized P&L.
- Daily performance.
- Open positions.
- Active orders.
- Current exposure.
- Active strategies.
- Broker connectivity.
- Market-data health.
- Risk status.
- Recent trading activity.

### **39.2 Advanced Charting Workspace**

Required features:

- Candlestick charts.
- Multiple timeframes.
- Bid/ask display.
- Technical indicators.
- Drawing tools.
- Trend lines.
- Support and resistance.
- Volume visualization where available.
- Position entry and exit markers.
- Stop-loss and take-profit visualization.
- Strategy signals.
- Historical replay where supported.
- Multiple chart panels.
- Instrument comparison.

Charting should use an owned and maintainable implementation rather than depending on an embedded external trading application as the platform's core.

### **39.3 Markets Workspace**

The markets screen should provide:

- Instrument watchlists.
- Search and filtering.
- Bid/ask prices.
- Spread.
- Daily movement.
- Market status.
- Volatility.
- Trading-session status.
- Favorites.

### **39.4 Order Management Screen**

Required information:

- Internal order ID.
- Broker reference.
- Instrument.
- Direction.
- Order type.
- Requested size.
- Requested price.
- Execution price.
- Order status.
- Submission time.
- Confirmation time.
- Rejection reason.

### **39.5 Positions Workspace**

Required information:

- Instrument.
- Direction.
- Position size.
- Average entry price.
- Current price.
- Stop-loss.
- Take-profit.
- Unrealized P&L.
- Margin.
- Holding duration.
- Strategy origin.
- Position status.

Available actions must depend on authorization and risk policy.

### **39.6 AI Intelligence Center**

The AI workspace should show:

- Current market regime.
- Instrument analysis.
- Market scenarios.
- Strategy evaluations.
- Model confidence.
- Supporting indicators.
- News and event context.
- Risk implications.
- Generated analytical explanations.
- Model version and status.

The interface must distinguish facts, model predictions, and generated explanations.

### **39.7 Strategy Management**

Each strategy must have:

- Name and description.
- Version.
- Instrument eligibility.
- Timeframes.
- Entry rules.
- Exit rules.
- Indicator configuration.
- Risk configuration references.
- Operating status.
- Backtesting results.
- Demo performance.
- Live authorization status.

### **39.8 Risk Center**

This is a protected administrative area.

It should display:

- Maximum risk per trade.
- Daily loss limits.
- Drawdown.
- Total exposure.
- Instrument exposure.
- Margin utilization.
- Open risk.
- Risk policy version.
- Emergency stop status.
- Rejected trade attempts.
- Risk violations.

### **39.9 Settings**

Settings must be organized by feature.

| Settings category | Configuration                         |
| ----------------- | ------------------------------------- |
| General           | Locale, timezone, layout              |
| Broker            | Connections and account selection     |
| Trading           | Execution preferences                 |
| Risk              | Owner-controlled risk limits          |
| Strategies        | Strategy-specific parameters          |
| AI                | Models and inference policies         |
| Markets           | Watchlists and instrument preferences |
| Charts            | Indicators and layouts                |
| Notifications     | Alert preferences                     |
| Audio             | Sound configuration                   |
| Security          | Sessions and authentication           |
| Operations        | System health and diagnostics         |

Default configurations must be provided.

Sensitive settings must require appropriate authorization.

## **40. Notifications and audio alerts**

The platform must support:

- New strategy signal.
- Risk rejection.
- Order submitted.
- Order accepted.
- Order rejected.
- Position opened.
- Stop-loss triggered.
- Take-profit triggered.
- Position closed.
- Profit/loss threshold reached.
- Broker disconnection.
- Stale market data.
- Reconciliation mismatch.
- Emergency stop activated.

Notification delivery must not be allowed to block or delay order execution.

# **PART XI — SECURITY AND ACCESS CONTROL**

**Document ID:** ATP-SEC-001

## **41. Security architecture**

The security model must protect:

1. User identity.
2. Broker credentials.
3. Account information.
4. Trading permissions.
5. Financial records.
6. AI and model infrastructure.
7. Operational controls.
8. Audit records.

### **41.1 Security requirements**

- Strong authentication.
- Multi-factor authentication.
- Server-side secret storage.
- Encrypted network transport.
- Strict authorization checks.
- Session expiration.
- Rate limiting.
- Input validation.
- Secure dependency management.
- Database access restrictions.
- Audit logging.
- Backup encryption.
- Security monitoring.

### **41.2 Broker credential security**

Broker credentials must never be stored in:

- Frontend source code.
- Browser local storage.
- Browser session storage.
- Unencrypted database fields.
- Application logs.
- Error messages.
- AI prompts.

The browser should communicate with the ATHEER backend. The backend alone manages broker credentials and authenticated broker sessions.

### **41.3 Trading permission model**

Suggested permissions:

| Permission                | Description                                   |
| ------------------------- | --------------------------------------------- |
| `trading.view`            | View trading data                             |
| `trading.manual.request`  | Request manual trading                        |
| `trading.strategy.manage` | Configure strategies                          |
| `trading.demo.execute`    | Execute Demo orders                           |
| `trading.live.execute`    | Execute Live orders                           |
| `risk.view`               | View risk information                         |
| `risk.configure`          | Modify approved risk policies                 |
| `system.admin`            | Manage platform settings                      |
| `live.enable`             | Enable Live trading under owner authorization |

The Project Owner must retain final control over Live trading authorization.

## **42. Threat model**

| Threat                        | Primary mitigation                        |
| ----------------------------- | ----------------------------------------- |
| Stolen broker credentials     | Vault, MFA and credential rotation        |
| Unauthorized order submission | Centralized authorization                 |
| Duplicate orders              | Idempotency and reconciliation            |
| Malicious frontend input      | Backend validation                        |
| Compromised AI output         | Deterministic risk boundary               |
| Stale market prices           | Data freshness validation                 |
| Broker outage                 | Circuit breakers and recovery             |
| Database corruption           | Backups and integrity verification        |
| Insider misuse                | Audit trail and access restrictions       |
| Environment confusion         | Strict Demo/Live isolation                |
| Model drift                   | Monitoring and controlled model promotion |

# **PART XII — TESTING AND VERIFICATION STRATEGY**

**Document ID:** ATP-TST-001

## **43. Testing philosophy**

Testing must establish that the system behaves correctly under normal, abnormal, and uncertain conditions.

Testing is not limited to verifying that individual methods return expected values.

The entire trading lifecycle must be tested.

## **44. Testing layers**

| Testing layer        | Purpose                                           |
| -------------------- | ------------------------------------------------- |
| Unit tests           | Verify individual calculations and business rules |
| Component tests      | Verify module behavior                            |
| Integration tests    | Verify interactions between modules               |
| Contract tests       | Verify API and broker adapter contracts           |
| Database tests       | Verify transactions and persistence               |
| Market-data tests    | Verify streaming, timestamps and data integrity   |
| Strategy tests       | Verify entry and exit rules                       |
| Risk tests           | Verify all safety restrictions                    |
| Execution tests      | Verify order lifecycle handling                   |
| Reconciliation tests | Verify broker/internal state consistency          |
| End-to-end tests     | Verify complete user workflows                    |
| Security tests       | Verify permissions and secret protection          |
| Resilience tests     | Verify recovery from failures                     |
| Performance tests    | Verify throughput and latency                     |
| Acceptance tests     | Verify owner-defined outcomes                     |

## **45. Critical risk and execution test scenarios**

The following scenarios must be tested before considering the trading engine ready for Demo operation.

| Test ID | Scenario                         | Expected result                        |
| ------- | -------------------------------- | -------------------------------------- |
| T-001   | Valid trading intent             | Accepted for risk evaluation           |
| T-002   | Insufficient account margin      | Rejected                               |
| T-003   | Position exceeds risk budget     | Rejected                               |
| T-004   | Invalid instrument               | Rejected                               |
| T-005   | Stale market price               | Trading blocked                        |
| T-006   | Spread exceeds limit             | Trading blocked                        |
| T-007   | Duplicate order request          | No duplicate broker order              |
| T-008   | Broker authentication expires    | Controlled session recovery            |
| T-009   | Network failure after submission | Mark outcome unknown and reconcile     |
| T-010   | Broker rejects an order          | Internal order marked rejected         |
| T-011   | Position is externally closed    | Reconciliation detects closure         |
| T-012   | Position modification fails      | State remains consistent with broker   |
| T-013   | Emergency stop activated         | New trading blocked                    |
| T-014   | AI proposes excessive exposure   | Risk Engine rejects                    |
| T-015   | Demo account selected            | No Live order submission               |
| T-016   | Live permission absent           | Live execution denied                  |
| T-017   | Partial execution, if supported  | Correctly represent remaining quantity |
| T-018   | Broker and database mismatch     | Alert and reconciliation workflow      |

## **46. Financial calculation verification**

Every critical calculation must have:

- Documented formula.
- Defined units.
- Defined rounding policy.
- Defined currency-conversion assumptions.
- Independent test cases.
- Boundary tests.
- Reference calculations.
- Regression tests.

This includes:

- P&L.
- Margin.
- Position size.
- Exposure.
- Drawdown.
- Stop-loss distance.
- Take-profit distance.
- Risk/reward.
- Currency conversion.

## **47. Definition of Done**

An engineering task is complete only when:

1. Requirements are identified.
2. Design and dependencies are documented.
3. Implementation matches approved contracts.
4. Tests pass.
5. Security implications are reviewed.
6. Failure behavior is verified.
7. Documentation is updated.
8. Acceptance evidence is recorded.
9. Changes are traceable to a commit.
10. Outstanding limitations are explicitly documented.

No task may be declared complete based solely on an implementation claim.

# **PART XIII — DEPLOYMENT AND OPERATIONS**

**Document ID:** ATP-OPS-001

## **48. Deployment architecture**

ATHEER is fully Web-Based.

The recommended production architecture is:

```

flowchart TB
    USER["Owner's Browser"]
    CDN["CDN / Web Delivery"]
    WAF["WAF and Reverse Proxy"]
    WEB["Web Application"]
    API["Backend Application"]
    WORK["Background Workers"]
    MD["Market Data Worker"]
    QUANT["Quantitative Worker"]
    AI["AI Inference Service"]
    DB[("PostgreSQL")]
    REDIS[("Redis")]
    BUS["Event Infrastructure"]
    VAULT["Secrets Manager"]
    BROKER["Capital.com"]

    USER --> CDN --> WAF
    WAF --> WEB
    WAF --> API
    API --> DB
    API --> REDIS
    API --> BUS
    WORK --> BUS
    MD --> BROKER
    MD --> BUS
    QUANT --> BUS
    AI --> BUS
    API --> VAULT
    WORK --> DB
    MD --> DB

```

### **48.1 Infrastructure environments**

Three environments are recommended:

| Environment | Purpose                            | Broker access                              |
| ----------- | ---------------------------------- | ------------------------------------------ |
| Development | Local engineering and unit tests   | Mock/sandbox adapters                      |
| Staging     | Integration and end-to-end testing | Capital.com Demo                           |
| Production  | Owner-operated platform            | Demo by default; Live only when authorized |

The application must not automatically inherit Live permissions from staging or development.

## **49. Monitoring**

The platform must monitor:

**Application health**

- API availability.
- Error rates.
- Request latency.
- Worker health.
- Database health.

**Market-data health**

- WebSocket connection state.
- Price freshness.
- Missing updates.
- Subscription health.

**Broker health**

- Session status.
- Authentication failures.
- Rate-limit events.
- Order rejections.
- Response latency.

**Trading health**

- Orders pending.
- Orders with unknown outcomes.
- Open positions.
- Risk rejections.
- Reconciliation mismatches.

**AI health**

- Model availability.
- Inference latency.
- Failed predictions.
- Model version.
- Drift indicators.

## **50. Backup and recovery**

Critical database records must be protected by:

- Scheduled backups.
- Point-in-time recovery where supported.
- Migration verification.
- Backup encryption.
- Recovery testing.
- Retention policies.

The recovery procedure must reconstruct the internal trading state using both persistent records and current broker account information.

The broker is authoritative for actual broker-side orders and positions. ATHEER's database is authoritative for its own intent, authorization, decision, and audit history.

These two sources must be reconciled rather than treating either as a substitute for the other.

# **PART XIV — IMPLEMENTATION ROADMAP**

**Document ID:** ATP-ROADMAP-001

## **51. Development strategy**

The project should be delivered through integrated engineering phases.

The aim is not to produce a large amount of code quickly. The aim is to establish a reliable operational foundation and extend it without rebuilding the platform.

The following roadmap assumes a focused engineering effort. The durations are planning estimates, not commitments or guarantees.

## **52. Proposed development phases**

| Phase | Name                          | Estimated duration | Main outcome                                  |
| ----- | ----------------------------- | ------------------ | --------------------------------------------- |
| 0     | Engineering Foundation        | 1–2 weeks          | Approved specifications and architecture      |
| 1     | Platform Foundation           | 2–3 weeks          | Working Web-Based platform foundation         |
| 2     | Broker Connectivity           | 2–3 weeks          | Verified Capital.com Demo connection          |
| 3     | Market Data and Analytics     | 2–3 weeks          | Live prices, historical data and indicators   |
| 4     | Trading Infrastructure        | 3–4 weeks          | Orders, positions and execution gateway       |
| 5     | Central Risk Engine           | 2–3 weeks          | Enforced risk policies                        |
| 6     | First Complete Trading Cycle  | 2–3 weeks          | End-to-end Demo trade                         |
| 7     | Strategy and Backtesting      | 3–4 weeks          | Research and validated strategies             |
| 8     | AI Intelligence               | 3–5 weeks          | AI-assisted analysis and model integration    |
| 9     | Professional Workstation      | 2–4 weeks          | Full dashboard and operational interface      |
| 10    | Reliability and Qualification | 2–4 weeks          | Recovery, security and operational acceptance |
| 11    | Controlled Live Readiness     | Owner-gated        | Separately approved Live qualification        |

Some phases can overlap after their dependencies are established.

A reasonable planning range for an initial functional Demo trading system is approximately 12–18 weeks, depending on engineering capacity, API integration findings, and testing results. A mature production platform will require additional iterative development.

## **53. Phase details and exit criteria**

### **Phase 0 — Engineering Foundation**

**Objectives**

- Approve product scope.
- Approve architectural direction.
- Establish repository.
- Establish documentation structure.
- Define technology decisions.
- Define coding and testing standards.
- Establish CI pipeline.
- Establish decision register.

**Deliverables**

- Approved PRD.
- Approved SRS.
- Approved SAD.
- Initial database model.
- API contracts.
- Risk architecture.
- Testing strategy.
- Architecture decision records.

**Exit criteria**

All critical architectural dependencies are documented and approved.

### **Phase 1 — Platform Foundation**

**Objectives**

Build the operational Web-Based application.

**Deliverables**

- Frontend application.
- Backend application.
- Authentication.
- Database migrations.
- Settings framework.
- Audit infrastructure.
- Health endpoints.
- CI pipeline.
- Deployment foundation.

**Exit criteria**

The owner can authenticate and use the basic platform without broker integration.

### **Phase 2 — Broker Connectivity**

**Objectives**

Establish genuine Capital.com Demo connectivity.

**Deliverables**

- Broker adapter.
- Credential management.
- Session management.
- Account discovery.
- Instrument discovery.
- Connection diagnostics.
- Broker error handling.

**Exit criteria**

Successful authenticated Demo connection, verified through actual broker responses.

### **Phase 3 — Market Data and Analytics**

**Objectives**

Receive and process genuine market data.

**Deliverables**

- WebSocket client.
- Market-data ingestion.
- Price normalization.
- Historical data retrieval.
- Instrument catalog.
- Candlestick generation.
- Indicator engine.
- Data-quality monitoring.

**Exit criteria**

ATHEER receives, validates, stores, and displays real broker market prices.

### **Phase 4 — Trading Infrastructure**

**Objectives**

Build the complete internal order and position infrastructure.

**Deliverables**

- Trading intent model.
- Order state machine.
- Execution Gateway.
- Broker order submission.
- Confirmation processing.
- Position management.
- Order history.
- Execution event storage.

**Exit criteria**

A controlled Demo execution workflow can be demonstrated with verified broker confirmation.

### **Phase 5 — Risk Engine**

**Objectives**

Enforce centralized trading safety.

**Deliverables**

- Risk policy model.
- Position-sizing calculations.
- Exposure calculations.
- Pre-trade validation.
- Post-trade monitoring.
- Emergency stop.
- Risk audit history.

**Exit criteria**

All trading requests are subject to the Risk Engine, and all critical rejection scenarios pass.

### **Phase 6 — First Complete Trading Cycle**

This is the first major project milestone.

The system must complete one real Demo trading lifecycle:

\#chatgpt-mermaid-\_r_224\_{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;fill:rgb(237, 237, 237);}@keyframes edge-animation-frame{from{stroke-dashoffset:0;}}@keyframes dash{to{stroke-dashoffset:0;}}#chatgpt-mermaid-\_r_224\_ .edge-animation-slow{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 50s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_224\_ .edge-animation-fast{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 20s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_224\_ .error-icon{fill:rgb(48, 48, 48);}#chatgpt-mermaid-\_r_224\_ .error-text{fill:rgb(237, 237, 237);stroke:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_224\_ .edge-thickness-normal{stroke-width:1px;}#chatgpt-mermaid-\_r_224\_ .edge-thickness-thick{stroke-width:3.5px;}#chatgpt-mermaid-\_r_224\_ .edge-pattern-solid{stroke-dasharray:0;}#chatgpt-mermaid-\_r_224\_ .edge-thickness-invisible{stroke-width:0;fill:none;}#chatgpt-mermaid-\_r_224\_ .edge-pattern-dashed{stroke-dasharray:3;}#chatgpt-mermaid-\_r_224\_ .edge-pattern-dotted{stroke-dasharray:2;}#chatgpt-mermaid-\_r_224\_ .marker{fill:rgb(175, 175, 175);stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_224\_ .marker.cross{stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_224\_ svg{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;}#chatgpt-mermaid-\_r_224\_ p{margin:0;}#chatgpt-mermaid-\_r_224\_ .label{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_224\_ .cluster-label text{fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_224\_ .cluster-label span{color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_224\_ .cluster-label span p{background-color:transparent;}#chatgpt-mermaid-\_r_224\_ .label text,#chatgpt-mermaid-\_r_224\_ span{fill:rgb(237, 237, 237);color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_224\_ .node rect,#chatgpt-mermaid-\_r_224\_ .node circle,#chatgpt-mermaid-\_r_224\_ .node ellipse,#chatgpt-mermaid-\_r_224\_ .node polygon,#chatgpt-mermaid-\_r_224\_ .node path{fill:rgb(9, 23, 44);stroke:rgb(31, 78, 148);stroke-width:1px;}#chatgpt-mermaid-\_r_224\_ .rough-node .label text,#chatgpt-mermaid-\_r_224\_ .node .label text,#chatgpt-mermaid-\_r_224\_ .image-shape .label,#chatgpt-mermaid-\_r_224\_ .icon-shape .label{text-anchor:middle;}#chatgpt-mermaid-\_r_224\_ .node .katex path{fill:#000;stroke:#000;stroke-width:1px;}#chatgpt-mermaid-\_r_224\_ .rough-node .label,#chatgpt-mermaid-\_r_224\_ .node .label,#chatgpt-mermaid-\_r_224\_ .image-shape .label,#chatgpt-mermaid-\_r_224\_ .icon-shape .label{text-align:center;}#chatgpt-mermaid-\_r_224\_ .node.clickable{cursor:pointer;}#chatgpt-mermaid-\_r_224\_ .root .anchor path{fill:rgb(175, 175, 175)!important;stroke-width:0;stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_224\_ .arrowheadPath{fill:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_224\_ .edgePath .path{stroke:rgb(175, 175, 175);stroke-width:1px;}#chatgpt-mermaid-\_r_224\_ .flowchart-link{stroke:rgb(175, 175, 175);fill:none;}#chatgpt-mermaid-\_r_224\_ .edgeLabel{background-color:rgb(0, 0, 0);text-align:center;}#chatgpt-mermaid-\_r_224\_ .edgeLabel p{background-color:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_224\_ .edgeLabel rect{opacity:0.5;background-color:rgb(0, 0, 0);fill:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_224\_ .labelBkg{background-color:rgba(0, 0, 0, 0.5);}#chatgpt-mermaid-\_r_224\_ .cluster rect{fill:rgb(48, 48, 48);stroke:rgba(255, 255, 255, 0.15);stroke-width:1px;}#chatgpt-mermaid-\_r_224\_ .cluster text{fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_224\_ .cluster span{color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_224\_ div.mermaidTooltip{position:absolute;text-align:center;max-width:200px;padding:2px;font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:12px;background:rgb(48, 48, 48);border:1px solid rgba(255, 255, 255, 0.15);border-radius:2px;pointer-events:none;z-index:100;}#chatgpt-mermaid-\_r_224\_ .flowchartTitleText{text-anchor:middle;font-size:18px;fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_224\_ rect.text{fill:none;stroke-width:0;}#chatgpt-mermaid-\_r_224\_ .icon-shape,#chatgpt-mermaid-\_r_224\_ .image-shape{background-color:rgb(0, 0, 0);text-align:center;}#chatgpt-mermaid-\_r_224\_ .icon-shape p,#chatgpt-mermaid-\_r_224\_ .image-shape p{background-color:rgb(0, 0, 0);padding:2px;}#chatgpt-mermaid-\_r_224\_ .icon-shape .label rect,#chatgpt-mermaid-\_r_224\_ .image-shape .label rect{opacity:0.5;background-color:rgb(0, 0, 0);fill:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_224\_ .label-icon{display:inline-block;height:1em;overflow:visible;vertical-align:-0.125em;}#chatgpt-mermaid-\_r_224\_ .node .label-icon path{fill:currentColor;stroke:revert;stroke-width:revert;}#chatgpt-mermaid-\_r_224\_ .node .neo-node{stroke:rgb(31, 78, 148);}#chatgpt-mermaid-\_r_224\_ [data-look="neo"].node rect,#chatgpt-mermaid-\_r_224\_ [data-look="neo"].cluster rect,#chatgpt-mermaid-\_r_224\_ [data-look="neo"].node polygon{stroke:url(#chatgpt-mermaid-\_r_224\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_224\_ [data-look="neo"].swimlane.cluster rect{filter:none;}#chatgpt-mermaid-\_r_224\_ [data-look="neo"].node path{stroke:url(#chatgpt-mermaid-\_r_224\_-gradient);stroke-width:1px;}#chatgpt-mermaid-\_r_224\_ [data-look="neo"].node .outer-path{filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_224\_ [data-look="neo"].node .neo-line path{stroke:rgb(31, 78, 148);filter:none;}#chatgpt-mermaid-\_r_224\_ [data-look="neo"].node circle{stroke:url(#chatgpt-mermaid-\_r_224\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_224\_ [data-look="neo"].node circle .state-start{fill:#000000;}#chatgpt-mermaid-\_r_224\_ [data-look="neo"].icon-shape .icon{fill:url(#chatgpt-mermaid-\_r_224\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_224\_ [data-look="neo"].icon-shape .icon-neo path{stroke:url(#chatgpt-mermaid-\_r_224\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_224\_ .node text{font-size:14px;font-weight:600;letter-spacing:normal;fill:rgb(153, 206, 255);}#chatgpt-mermaid-\_r_224\_ .edgeLabels text{font-size:13px;font-weight:600;letter-spacing:-0.08px;fill:rgb(153, 206, 255);}#chatgpt-mermaid-\_r_224\_ .node tspan[font-weight="normal"],#chatgpt-mermaid-\_r_224\_ .edgeLabels tspan[font-weight="normal"]{font-weight:600;}#chatgpt-mermaid-\_r_224\_ .edgeLabel .label rect{opacity:1;rx:13px;ry:13px;fill:rgb(0, 14, 26);stroke:rgb(26, 62, 95);stroke-width:1px;}#chatgpt-mermaid-\_r_224\_ .node rect,#chatgpt-mermaid-\_r_224\_ .node circle,#chatgpt-mermaid-\_r_224\_ .node ellipse,#chatgpt-mermaid-\_r_224\_ .node polygon,#chatgpt-mermaid-\_r_224\_ .node path{fill:rgb(0, 40, 77);stroke:rgba(255, 255, 255, 0.1);stroke-width:1px;}#chatgpt-mermaid-\_r_224\_ .node rect{rx:16px;ry:16px;}#chatgpt-mermaid-\_r_224\_ .mermaid-decision .label-container{fill:rgb(0, 14, 26);stroke:rgb(26, 62, 95);stroke-dasharray:2,2;}#chatgpt-mermaid-\_r_224\_ .edgePaths .flowchart-link{stroke:rgb(175, 175, 175);stroke-width:1px;stroke-linecap:round;stroke-linejoin:round;}#chatgpt-mermaid-\_r_224\_ .marker{fill:rgb(175, 175, 175);stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_224\_ :root{--mermaid-font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";}Capital.com DemoMarket Data ReceivedStrategy DecisionRisk ApprovedDemo Order SubmittedBroker ConfirmsPosition RegisteredPosition MonitoredPosition ClosedBroker State ReconciledFinal Audit and P&L

**Exit criteria**

A complete, reproducible, evidence-backed Demo trade from market-data receipt to final reconciliation.

This milestone must be achieved before extensive AI development becomes the primary engineering focus.

### **Phase 7 — Strategy and Backtesting**

**Objectives**

Establish a quantitative research framework.

**Deliverables**

- Strategy registry.
- Versioned strategy definitions.
- Historical backtesting.
- Walk-forward validation.
- Performance analytics.
- Transaction-cost simulation.
- Demo forward-testing framework.

**Exit criteria**

At least one strategy has passed documented historical and Demo evaluation criteria.

### **Phase 8 — AI Intelligence**

**Objectives**

Integrate AI as a structured analytical capability.

**Deliverables**

- AI orchestration.
- Model registry.
- Regime classification.
- Market-context analysis.
- Scenario evaluation.
- Strategy-assistance capabilities.
- Model monitoring.

**Exit criteria**

AI outputs are validated, traceable, and safely integrated without direct execution authority.

### **Phase 9 — Professional Trading Workstation**

**Objectives**

Complete the main trading interface.

**Deliverables**

- Dashboard.
- Charting.
- Markets.
- Strategy management.
- Portfolio.
- Orders and positions.
- Risk Center.
- AI Intelligence Center.
- Notifications.
- Settings.

**Exit criteria**

The owner can operate and monitor the Demo platform through the complete interface.

### **Phase 10 — Reliability and Qualification**

**Objectives**

Establish operational reliability.

**Deliverables**

- Security review.
- Resilience tests.
- Recovery tests.
- Load tests.
- Reconciliation verification.
- Backup and restore tests.
- Operational documentation.

**Exit criteria**

All defined qualification requirements are met, with unresolved risks documented.

### **Phase 11 — Controlled Live Readiness**

Live trading is a separate owner-authorized milestone.

Before enabling it, the system must demonstrate:

1. Verified broker account configuration.
2. Successful Demo operation.
3. Correct financial calculations.
4. Verified execution lifecycle.
5. Reconciliation reliability.
6. Security qualification.
7. Emergency-stop verification.
8. Owner-approved risk policies.
9. Explicit Live authorization.
10. Documented operational recovery procedures.

No development phase automatically grants permission to trade real capital.

# **PART XV — ARCHITECTURE DECISION REGISTER**

**Document ID:** ATP-ADR-001

## **54. Foundational architectural decisions**

The following decisions constitute the proposed baseline. They become binding only after the Project Owner approves them.

| ADR     | Decision                | Proposed resolution                                   |
| ------- | ----------------------- | ----------------------------------------------------- |
| ADR-001 | Platform architecture   | Fully Web-Based                                       |
| ADR-002 | Frontend language       | TypeScript                                            |
| ADR-003 | Frontend framework      | Next.js / React                                       |
| ADR-004 | Backend language        | TypeScript                                            |
| ADR-005 | Backend framework       | NestJS                                                |
| ADR-006 | Quantitative language   | Python                                                |
| ADR-007 | Primary database        | PostgreSQL                                            |
| ADR-008 | Market-data persistence | PostgreSQL / TimescaleDB where justified              |
| ADR-009 | Cache                   | Redis                                                 |
| ADR-010 | Event infrastructure    | NATS JetStream                                        |
| ADR-011 | Broker integration      | Capital.com official REST and WebSocket APIs          |
| ADR-012 | Initial deployment      | Modular monolith with specialized workers             |
| ADR-013 | API design              | Versioned REST and WebSocket                          |
| ADR-014 | Trading execution       | Centralized Execution Gateway                         |
| ADR-015 | Risk architecture       | Independent deterministic Risk Engine                 |
| ADR-016 | AI architecture         | Separate analytical and inference services            |
| ADR-017 | Testing                 | Automated unit, integration, contract and E2E testing |
| ADR-018 | Deployment              | Docker-based infrastructure                           |
| ADR-019 | CI/CD                   | GitHub Actions                                        |
| ADR-020 | Live trading            | Explicit owner authorization required                 |

### **54.1 Decisions requiring further technical investigation**

The following must not be treated as finalized without validation:

- Exact hosting provider and deployment region.
- Whether TimescaleDB is required from the first release.
- Whether NATS JetStream or another durable event system is preferable.
- The identity provider.
- The secrets-management provider.
- The exact charting library and licensing implications.
- The final AI model providers.
- The historical market-data retention policy.
- Backup retention and disaster-recovery targets.
- Whether any component needs independent service deployment.

Each decision must have an ADR recording:

1. Context.
2. Problem.
3. Alternatives considered.
4. Evaluation criteria.
5. Decision.
6. Consequences.
7. Risks.
8. Approval status.

# **PART XVI — ENGINEERING GOVERNANCE AND PROJECT CONTINUITY**

**Document ID:** ATP-GOV-001

## **55. The permanent engineering principle**

**Build Once. Develop Continuously.**

This principle governs all future ATHEER development.

The project must not be repeatedly reconstructed because a new conversation begins, an implementation session changes, or a new feature is introduced.

The authoritative project state must exist independently of conversational context.

## **56. Repository structure**

The following is the proposed initial repository organization:

```

atheer-trading-pro/
│
├── apps/
│   ├── web/
│   │   ├── src/
│   │   ├── public/
│   │   └── tests/
│   │
│   └── api/
│       ├── src/
│       │   ├── modules/
│       │   ├── common/
│       │   ├── infrastructure/
│       │   └── main.ts
│       └── tests/
│
├── workers/
│   ├── market-data/
│   ├── quantitative/
│   ├── execution/
│   └── notifications/
│
├── packages/
│   ├── contracts/
│   ├── domain/
│   ├── shared-types/
│   ├── validation/
│   └── configuration/
│
├── quant/
│   ├── research/
│   ├── indicators/
│   ├── strategies/
│   ├── backtesting/
│   ├── models/
│   └── tests/
│
├── database/
│   ├── migrations/
│   ├── seeds/
│   └── schemas/
│
├── infrastructure/
│   ├── docker/
│   ├── terraform/
│   ├── monitoring/
│   └── deployment/
│
├── docs/
│   ├── 00-foundation/
│   ├── 01-product/
│   ├── 02-requirements/
│   ├── 03-architecture/
│   ├── 04-database/
│   ├── 05-api/
│   ├── 06-trading-engine/
│   ├── 07-risk/
│   ├── 08-ai/
│   ├── 09-security/
│   ├── 10-testing/
│   ├── 11-operations/
│   ├── 12-decisions/
│   └── 13-acceptance/
│
├── scripts/
├── .github/
│   └── workflows/
│
├── docker-compose.yml
├── README.md
├── AGENTS.md
└── package.json

```

This is a proposed logical structure. The actual repository layout should be adjusted after technology and tooling decisions are approved.

## **57. Required engineering records**

The repository must preserve:

| Record                     | Purpose                                       |
| -------------------------- | --------------------------------------------- |
| `README.md`                | Project identity and setup                    |
| `AGENTS.md`                | Engineering instructions and repository rules |
| `ARCHITECTURE.md`          | Current architectural overview                |
| `CHANGELOG.md`             | Verified implementation changes               |
| `DECISIONS.md`             | Architectural decision index                  |
| `IMPLEMENTATION_STATUS.md` | Actual implementation status                  |
| `ACCEPTANCE_REPORT.md`     | Verified acceptance results                   |
| `KNOWN_ISSUES.md`          | Outstanding issues                            |
| `HANDOVER.md`              | Continuity between engineering sessions       |
| `TESTING.md`               | Reproducible verification instructions        |

## **58. Engineering change-control process**

Every significant engineering task follows this lifecycle:

\#chatgpt-mermaid-\_r_229\_{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;fill:rgb(237, 237, 237);}@keyframes edge-animation-frame{from{stroke-dashoffset:0;}}@keyframes dash{to{stroke-dashoffset:0;}}#chatgpt-mermaid-\_r_229\_ .edge-animation-slow{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 50s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_229\_ .edge-animation-fast{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 20s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_229\_ .error-icon{fill:rgb(48, 48, 48);}#chatgpt-mermaid-\_r_229\_ .error-text{fill:rgb(237, 237, 237);stroke:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_229\_ .edge-thickness-normal{stroke-width:1px;}#chatgpt-mermaid-\_r_229\_ .edge-thickness-thick{stroke-width:3.5px;}#chatgpt-mermaid-\_r_229\_ .edge-pattern-solid{stroke-dasharray:0;}#chatgpt-mermaid-\_r_229\_ .edge-thickness-invisible{stroke-width:0;fill:none;}#chatgpt-mermaid-\_r_229\_ .edge-pattern-dashed{stroke-dasharray:3;}#chatgpt-mermaid-\_r_229\_ .edge-pattern-dotted{stroke-dasharray:2;}#chatgpt-mermaid-\_r_229\_ .marker{fill:rgb(175, 175, 175);stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_229\_ .marker.cross{stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_229\_ svg{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;}#chatgpt-mermaid-\_r_229\_ p{margin:0;}#chatgpt-mermaid-\_r_229\_ .label{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_229\_ .cluster-label text{fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_229\_ .cluster-label span{color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_229\_ .cluster-label span p{background-color:transparent;}#chatgpt-mermaid-\_r_229\_ .label text,#chatgpt-mermaid-\_r_229\_ span{fill:rgb(237, 237, 237);color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_229\_ .node rect,#chatgpt-mermaid-\_r_229\_ .node circle,#chatgpt-mermaid-\_r_229\_ .node ellipse,#chatgpt-mermaid-\_r_229\_ .node polygon,#chatgpt-mermaid-\_r_229\_ .node path{fill:rgb(9, 23, 44);stroke:rgb(31, 78, 148);stroke-width:1px;}#chatgpt-mermaid-\_r_229\_ .rough-node .label text,#chatgpt-mermaid-\_r_229\_ .node .label text,#chatgpt-mermaid-\_r_229\_ .image-shape .label,#chatgpt-mermaid-\_r_229\_ .icon-shape .label{text-anchor:middle;}#chatgpt-mermaid-\_r_229\_ .node .katex path{fill:#000;stroke:#000;stroke-width:1px;}#chatgpt-mermaid-\_r_229\_ .rough-node .label,#chatgpt-mermaid-\_r_229\_ .node .label,#chatgpt-mermaid-\_r_229\_ .image-shape .label,#chatgpt-mermaid-\_r_229\_ .icon-shape .label{text-align:center;}#chatgpt-mermaid-\_r_229\_ .node.clickable{cursor:pointer;}#chatgpt-mermaid-\_r_229\_ .root .anchor path{fill:rgb(175, 175, 175)!important;stroke-width:0;stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_229\_ .arrowheadPath{fill:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_229\_ .edgePath .path{stroke:rgb(175, 175, 175);stroke-width:1px;}#chatgpt-mermaid-\_r_229\_ .flowchart-link{stroke:rgb(175, 175, 175);fill:none;}#chatgpt-mermaid-\_r_229\_ .edgeLabel{background-color:rgb(0, 0, 0);text-align:center;}#chatgpt-mermaid-\_r_229\_ .edgeLabel p{background-color:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_229\_ .edgeLabel rect{opacity:0.5;background-color:rgb(0, 0, 0);fill:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_229\_ .labelBkg{background-color:rgba(0, 0, 0, 0.5);}#chatgpt-mermaid-\_r_229\_ .cluster rect{fill:rgb(48, 48, 48);stroke:rgba(255, 255, 255, 0.15);stroke-width:1px;}#chatgpt-mermaid-\_r_229\_ .cluster text{fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_229\_ .cluster span{color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_229\_ div.mermaidTooltip{position:absolute;text-align:center;max-width:200px;padding:2px;font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:12px;background:rgb(48, 48, 48);border:1px solid rgba(255, 255, 255, 0.15);border-radius:2px;pointer-events:none;z-index:100;}#chatgpt-mermaid-\_r_229\_ .flowchartTitleText{text-anchor:middle;font-size:18px;fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_229\_ rect.text{fill:none;stroke-width:0;}#chatgpt-mermaid-\_r_229\_ .icon-shape,#chatgpt-mermaid-\_r_229\_ .image-shape{background-color:rgb(0, 0, 0);text-align:center;}#chatgpt-mermaid-\_r_229\_ .icon-shape p,#chatgpt-mermaid-\_r_229\_ .image-shape p{background-color:rgb(0, 0, 0);padding:2px;}#chatgpt-mermaid-\_r_229\_ .icon-shape .label rect,#chatgpt-mermaid-\_r_229\_ .image-shape .label rect{opacity:0.5;background-color:rgb(0, 0, 0);fill:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_229\_ .label-icon{display:inline-block;height:1em;overflow:visible;vertical-align:-0.125em;}#chatgpt-mermaid-\_r_229\_ .node .label-icon path{fill:currentColor;stroke:revert;stroke-width:revert;}#chatgpt-mermaid-\_r_229\_ .node .neo-node{stroke:rgb(31, 78, 148);}#chatgpt-mermaid-\_r_229\_ [data-look="neo"].node rect,#chatgpt-mermaid-\_r_229\_ [data-look="neo"].cluster rect,#chatgpt-mermaid-\_r_229\_ [data-look="neo"].node polygon{stroke:url(#chatgpt-mermaid-\_r_229\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_229\_ [data-look="neo"].swimlane.cluster rect{filter:none;}#chatgpt-mermaid-\_r_229\_ [data-look="neo"].node path{stroke:url(#chatgpt-mermaid-\_r_229\_-gradient);stroke-width:1px;}#chatgpt-mermaid-\_r_229\_ [data-look="neo"].node .outer-path{filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_229\_ [data-look="neo"].node .neo-line path{stroke:rgb(31, 78, 148);filter:none;}#chatgpt-mermaid-\_r_229\_ [data-look="neo"].node circle{stroke:url(#chatgpt-mermaid-\_r_229\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_229\_ [data-look="neo"].node circle .state-start{fill:#000000;}#chatgpt-mermaid-\_r_229\_ [data-look="neo"].icon-shape .icon{fill:url(#chatgpt-mermaid-\_r_229\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_229\_ [data-look="neo"].icon-shape .icon-neo path{stroke:url(#chatgpt-mermaid-\_r_229\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_229\_ .node text{font-size:14px;font-weight:600;letter-spacing:normal;fill:rgb(153, 206, 255);}#chatgpt-mermaid-\_r_229\_ .edgeLabels text{font-size:13px;font-weight:600;letter-spacing:-0.08px;fill:rgb(153, 206, 255);}#chatgpt-mermaid-\_r_229\_ .node tspan[font-weight="normal"],#chatgpt-mermaid-\_r_229\_ .edgeLabels tspan[font-weight="normal"]{font-weight:600;}#chatgpt-mermaid-\_r_229\_ .edgeLabel .label rect{opacity:1;rx:13px;ry:13px;fill:rgb(0, 14, 26);stroke:rgb(26, 62, 95);stroke-width:1px;}#chatgpt-mermaid-\_r_229\_ .node rect,#chatgpt-mermaid-\_r_229\_ .node circle,#chatgpt-mermaid-\_r_229\_ .node ellipse,#chatgpt-mermaid-\_r_229\_ .node polygon,#chatgpt-mermaid-\_r_229\_ .node path{fill:rgb(0, 40, 77);stroke:rgba(255, 255, 255, 0.1);stroke-width:1px;}#chatgpt-mermaid-\_r_229\_ .node rect{rx:16px;ry:16px;}#chatgpt-mermaid-\_r_229\_ .mermaid-decision .label-container{fill:rgb(0, 14, 26);stroke:rgb(26, 62, 95);stroke-dasharray:2,2;}#chatgpt-mermaid-\_r_229\_ .edgePaths .flowchart-link{stroke:rgb(175, 175, 175);stroke-width:1px;stroke-linecap:round;stroke-linejoin:round;}#chatgpt-mermaid-\_r_229\_ .marker{fill:rgb(175, 175, 175);stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_229\_ :root{--mermaid-font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";}Approved RequirementInspect Current RepositoryReview Existing ArchitectureDefine Implementation PlanOwner Approval WhereRequiredImplement Controlled ChangeRun Automated TestsReview Security and RisksRecord EvidenceUpdate DocumentationCommit Verified ChangeUpdate Engineering Handover

### **58.1 Rules against unnecessary rework**

1. Never replace an existing implementation without inspecting it.
2. Never repeat completed engineering work without a documented reason.
3. Never claim a component exists without source-code evidence.
4. Never claim a test passed without actual test results.
5. Never modify unrelated modules as part of a narrowly scoped task.
6. Never change approved architecture without an ADR.
7. Never treat a proposed document as an implemented feature.
8. Never treat a successful build as proof of trading readiness.
9. Never remove previous acceptance evidence.
10. Never proceed into an owner-reserved decision without authorization.

### **58.2 Implementation status vocabulary**

All components must use one of the following statuses:

| Status      | Meaning                                            |
| ----------- | -------------------------------------------------- |
| NOT STARTED | No implementation exists                           |
| PROPOSED    | Design or specification exists                     |
| APPROVED    | Owner-approved for implementation                  |
| IN PROGRESS | Implementation is underway                         |
| IMPLEMENTED | Source implementation exists                       |
| TESTED      | Defined tests have passed                          |
| VERIFIED    | Independent or reproducible verification completed |
| ACCEPTED    | Explicit acceptance criteria satisfied             |
| BLOCKED     | Work cannot proceed due to a documented blocker    |
| DEPRECATED  | Replaced through an approved decision              |

These statuses must never be used interchangeably.

# **PART XVII — REQUIREMENTS TRACEABILITY**

## **59. Cross-document traceability**

All critical requirements must be traceable across the entire engineering package.

The following matrix establishes the initial traceability structure.

| Requirement           | PRD    | SRS     | Architecture      | Database       | API                | Risk              | Testing        |
| --------------------- | ------ | ------- | ----------------- | -------------- | ------------------ | ----------------- | -------------- |
| Broker connectivity   | PO-001 | FR-002  | Broker Adapter    | Broker         | Broker API         | —                 | Integration    |
| Market data           | PO-002 | FR-007  | Market Data       | Market         | Market API         | Freshness         | Data tests     |
| Quantitative analysis | PO-003 | FR-009  | Quant Engine      | Features       | Analytics          | —                 | Calculation    |
| Strategies            | PO-004 | FR-010  | Strategy Engine   | Strategy       | Strategy API       | Risk validation   | Strategy tests |
| Manual trading        | PO-006 | FR-013  | Execution Gateway | Orders         | Order API          | Mandatory         | E2E            |
| Automated execution   | PO-005 | FR-014  | Execution Gateway | Orders         | Order API          | Mandatory         | Execution      |
| Position management   | PO-008 | FR-016  | Position Service  | Positions      | Position API       | Ongoing           | Lifecycle      |
| AI intelligence       | PO-009 | FR-022  | AI Services       | Model Registry | AI API             | Restricted        | Model tests    |
| Reconciliation        | PO-011 | FR-018  | Reconciliation    | Executions     | Reconciliation API | Mandatory         | Recovery       |
| Security              | —      | NFR-002 | Security Layer    | Identity       | Authentication     | Permission checks | Security       |
| Emergency stop        | PO-005 | FR-024  | Risk / Execution  | Audit          | Risk API           | Mandatory         | Safety         |

This matrix must be expanded as the requirements become more detailed.

# **PART XVIII — INITIAL SYSTEM ACCEPTANCE GATES**

## **60. Foundational acceptance gates**

The project must advance through explicit gates rather than relying on subjective impressions of progress.

| Gate | Acceptance requirement                           |
| ---- | ------------------------------------------------ |
| G0   | Foundational documentation approved              |
| G1   | Architecture and technology baseline approved    |
| G2   | Web platform operational                         |
| G3   | Capital.com Demo connection verified             |
| G4   | Genuine market data received and validated       |
| G5   | Trading and risk infrastructure verified         |
| G6   | Complete Demo trade executed and reconciled      |
| G7   | Strategy research and backtesting qualified      |
| G8   | AI integration verified                          |
| G9   | Professional workstation accepted                |
| G10  | Operational and security qualification completed |
| G11  | Live trading separately authorized               |

**G6 is the first major functional proof of ATHEER.**

Before G6, the project is primarily establishing infrastructure.

After G6, the project has demonstrated that its fundamental trading lifecycle works end to end.

This is an important distinction because a platform with a sophisticated dashboard, advanced AI models, and dozens of strategies is still not a functioning trading system if it cannot reliably execute and reconcile a broker transaction.

# **PART XIX — INITIAL ENGINEERING ASSUMPTIONS AND OPEN QUESTIONS**

## **61. Assumptions**

This specification is based on the following working assumptions:

1. ATHEER is a private platform operated under the Project Owner's authority.
2. The platform is fully Web-Based.
3. Capital.com is the initial broker integration.
4. Both Demo and Live environments are required.
5. Gold and oil CFDs are the initial quantitative priorities.
6. Both manual and algorithmic trading are required.
7. AI is an analytical and decision-support capability.
8. The Risk Engine has independent authority to reject trading requests.
9. All trading operations must be auditable.
10. The system must support continuous development without architectural resets.

## **62. Open decisions requiring Project Owner approval**

These decisions are important, but they should not block the initial documentation baseline.

| ID     | Decision                    | Proposed default                                                       |
| ------ | --------------------------- | ---------------------------------------------------------------------- |
| OD-001 | Hosting model               | Managed cloud infrastructure                                           |
| OD-002 | Initial deployment region   | Selected according to latency, data protection and broker requirements |
| OD-003 | Frontend/backend stack      | TypeScript, Next.js and NestJS                                         |
| OD-004 | Quantitative engine         | Python                                                                 |
| OD-005 | Initial database            | PostgreSQL                                                             |
| OD-006 | Event infrastructure        | NATS JetStream                                                         |
| OD-007 | Initial trading instruments | Gold and oil CFDs                                                      |
| OD-008 | Initial account environment | Capital.com Demo                                                       |
| OD-009 | Default trading mode        | Manual and Demo; automated execution separately configurable           |
| OD-010 | Initial risk profile        | Conservative owner-configured limits                                   |
| OD-011 | AI provider                 | Provider-independent integration                                       |
| OD-012 | Charting                    | Maintainable charting library                                          |
| OD-013 | Backup and recovery         | Defined RPO/RTO targets after deployment selection                     |
| OD-014 | Live activation             | Explicit Project Owner approval                                        |

# **PART XX — ENGINEERING CONCLUSION**

## **63. What ATHEER must become**

ATHEER should ultimately consist of five interconnected engineering capabilities.

**1. Market Intelligence**

The ability to receive, validate, interpret, and continuously process market information.

**2. Quantitative Intelligence**

The ability to evaluate opportunities through mathematical models, indicators, statistical methods, and adaptive strategies.

**3. Trading Execution**

The ability to transform approved trading decisions into actual broker operations, with reliable order and position lifecycle management.

**4. Capital and Risk Protection**

The ability to enforce risk constraints independently of strategies and AI recommendations.

**5. Owner Control and Operational Governance**

The ability to supervise, configure, authorize, audit, and manage the complete system.

These capabilities must operate as one integrated platform.

## **64. The correct order of engineering work**

The most important recommendation is to resist building all the attractive features at once.

A disciplined implementation sequence is:

1. Establish the architecture.
2. Establish the database and contracts.
3. Build the Web-Based platform foundation.
4. Integrate Capital.com Demo.
5. Receive genuine market data.
6. Implement the deterministic trading infrastructure.
7. Establish the Risk Engine.
8. Execute and reconcile the first Demo transaction.
9. Expand strategy research and backtesting.
10. Integrate AI intelligence.
11. Complete the professional workstation.
12. Qualify reliability and operational readiness.
13. Consider Live trading only through a separate authorization process.

The first complete trading cycle is more valuable than a large collection of disconnected features.

# **PART XXI — OFFICIAL TECHNICAL REFERENCES**

The following references should be maintained as external technical dependencies and reviewed whenever their interfaces or policies change.

| Reference                                                                                                                                                 | Purpose                                              |
| --------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| [Capital.com Public API Documentation](https://open-api.capital.com/?utm_source=chatgpt.com)                                                              | Official REST and WebSocket specifications           |
| [Capital.com API FAQ and Limitations](https://open-api.capital.com//?utm_source=chatgpt.com)                                                              | API rate limits, sessions and streaming restrictions |
| [Capital.com API Types](https://help.capitalccuk.com/hc/en-us/articles/6631504633490-Which-kind-of-APIs-do-you-have?utm_source=chatgpt.com)               | REST and WebSocket API information                   |
| [Capital.com API Setup Guide](https://help.capital.com/hc/en-us/articles/6630772720402-How-to-start-using-Capital-com-API?utm_source=chatgpt.com)         | API access and authentication setup                  |
| [Capital.com Official Postman Collection](https://github.com/capital-com-sv/capital-api-postman/blob/main/capital.collection.json?utm_source=chatgpt.com) | Request and response examples                        |

Other technology selections must be validated against their respective official documentation before implementation.

# **FINAL DOCUMENT STATUS**

| Attribute               | Status                                  |
| ----------------------- | --------------------------------------- |
| Product vision          | Defined                                 |
| Product requirements    | Initial baseline defined                |
| Software requirements   | Initial baseline defined                |
| System architecture     | Proposed                                |
| Technology stack        | Proposed                                |
| Broker integration      | Initial interface specification defined |
| Database design         | Logical model defined                   |
| API contracts           | Initial contracts defined               |
| Trading lifecycle       | Defined                                 |
| Risk architecture       | Initial specification defined           |
| AI architecture         | Defined at logical level                |
| User interface          | Functional scope defined                |
| Security                | Initial controls defined                |
| Testing strategy        | Defined                                 |
| Deployment architecture | Proposed                                |
| Development roadmap     | Defined                                 |
| Engineering governance  | Defined                                 |
| Owner approvals         | Pending                                 |

**Overall status: FOUNDATIONAL SPECIFICATION — PROPOSED, NOT YET OWNER-APPROVED.**

## **Engineering recommendation: What happens next?**

I recommend treating this document as the parent specification, not attempting to turn it directly into code.

There are three important activities before implementation.

**First: Resolve the foundational decisions.**

Approve the platform architecture, technology stack, database direction, broker integration boundaries, and security model. Any unresolved decision should have an explicit owner and an ADR.

**Second: Complete the detailed engineering contracts.**

The logical database design, API examples, and requirements in this document are starting specifications. They still require implementation-level detail, including:

- Complete PostgreSQL DDL and constraints.
- Complete OpenAPI schemas.
- Broker request/response mappings.
- Exact order and position state-transition rules.
- Risk calculation specifications for each supported CFD instrument.
- Event schemas and delivery guarantees.
- Detailed test cases and acceptance evidence.

**Third: Implement one complete vertical trading capability.**

Start with Capital.com Demo, real market data, one instrument, one deterministic strategy, centralized risk validation, order execution, position monitoring, and reconciliation.

Do not expand into dozens of strategies or advanced autonomous AI trading before this workflow is verified.

The result will be a working foundation that subsequent features can extend without replacing it.

**My central engineering recommendation is to make the first milestone a working, verified Demo trading cycle—not a visually impressive but operationally incomplete trading application.**

That is the point at which ATHEER stops being an architectural proposal and becomes a demonstrable trading system.
