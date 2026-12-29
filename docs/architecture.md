# Architecture and workflow

![System architecture](architecture.svg)

![Critical response workflow](workflow.svg)

## Architecture

```mermaid
flowchart LR
  S[Factory simulator] --> M[Monitoring Agent]
  M --> P[Predictive Intelligence Agent]
  K[Maintenance knowledge] --> P
  P --> D[Decision-Making Agent]
  D --> O[Execution and Orchestration Agent]
  O --> A[Recommendations]
  O --> H[Human approval]
  H --> O
  O --> T[Simulation state]
  T --> U[Dashboard and isometric preview]
  T --> USD[OpenUSD export]
  T -. optional .-> N[NVIDIA NIM advisory]
  N -. summary .-> U
```

The server owns the simulation state. The UI calls the API to run scenarios and approve or reject pending actions. The orchestration agent owns action status. The NIM adapter passes predictive findings to a decision review and is read-only and receives findings only when the user requests a summary.

## Workflow

```mermaid
sequenceDiagram
  actor User
  participant S as Simulator
  participant M as Monitoring
  participant P as Predictive
  participant D as Decision
  participant O as Orchestration
  User->>S: Run scenario
  S->>M: Sensor readings
  M->>P: Abnormal signals
  P->>D: Risk evidence and knowledge references
  D->>O: Recommended action and approval flag
  alt Critical condition
    O-->>User: Pending controlled stop
    User->>O: Approve or reject
    O-->>User: Simulated outcome
  else Warning or normal
    O-->>User: Recommendation or healthy status
  end
```

## Example

M-02 reaches 98 °C. Monitoring flags temperature above 80 °C. Predictive intelligence associates the signal with cooling stress and references KB-01. Decision-making selects a cooling inspection. Orchestration publishes the recommendation. At 119 °C, the critical scenario instead requests a controlled stop and waits for human approval.

## Boundaries

The thresholds are illustrative. Real deployments need equipment-specific limits, validated models, authenticated users, durable event storage and a separate safety-rated control system. The prototype never sends commands to physical equipment.
