# Factory Operations Console

A local smart-factory prototype for the 24 Media Films internship challenge. A simulated production floor sends sensor readings through four cooperating agents. The dashboard shows equipment health, the decision trail, maintenance recommendations and human approval for critical stops.

## Run

Install Node.js 20 or newer. No package installation is required.

```powershell
npm start
```

Open the URL printed in the terminal. The default is http://127.0.0.1:3000. If that port is busy, startup tries ports 3001 through 3010. To choose a specific port in PowerShell, set `$env:PORT = "4000"` before running `npm start`.

Select a scenario and press **Run scenario**. Try **Critical overheating**, then approve or reject the pending stop. All equipment and actions are simulated. Each run replaces the previous simulation state.

```powershell
npm test
npm run scene
```

The scene command writes `scenes/factory.usda` for the overheating scenario. To export another scenario use `node src/export-scene.js critical`. The dashboard's **Export USD** button downloads the current state.

## How it works

1. The simulator produces readings for three machines.
2. The Monitoring Agent detects temperature and vibration threshold violations.
3. The Predictive Intelligence Agent matches signals to maintenance guidance in a small local knowledge base. The risk estimates are rule-based indicators.
4. The Decision-Making Agent selects a corrective action from predefined rules.
5. The Orchestration Agent publishes recommendations and holds critical stops for human approval. Approval updates the simulated machine state.
6. The dashboard renders the resulting trace and isometric preview. The same state can be exported as an OpenUSD scene.

See [architecture and workflow](docs/architecture.md), [technology mapping](docs/technology.md), [demo guide](docs/demo.md), and the [captioned walkthrough](output/factory-walkthrough.avi).

For hosted Nemotron and NVIDIA embedding setup, follow [Enable hosted NVIDIA models](docs/technology.md#enable-hosted-nvidia-models). The dashboard can retrieve guidance and pass it to the NIM review.

## Optional NVIDIA NIM

The offline workflow works immediately. To enable live predictive and decision reviews, configure a running NIM endpoint or an NVIDIA-hosted compatible model endpoint. Set the base URL **including** its version path and use the model ID served by that endpoint.

```powershell
$env:NIM_BASE_URL = "http://localhost:8000/v1"
$env:NIM_MODEL = "your-served-model-id"
# Set only when your endpoint requires authentication
$env:NIM_API_KEY = "your-key"
npm start
```

Use **Run NIM analysis** in the response panel. The server sends the current simulated findings to `/chat/completions`. The model produces an advisory review only. It cannot execute actions or bypass approval. Keys stay on the server. Check the endpoint's `/models` for its served model ID. A remote endpoint may incur usage charges.

## Project layout

- `src/agents.js` contains the simulator, four agents and maintenance knowledge.
- `src/server.js` serves the UI, simulation API, approval endpoint and optional NIM adapter.
- `src/usd.js` exports machine geometry, readings and status to USDA.
- `public/` contains the dashboard.
- `test/` contains automated checks.
- `docs/` contains design and demonstration material.

## API

| Method | Path | Purpose |
| --- | --- | --- |
| GET | /api/state | Current simulation and agent trace |
| POST | /api/run | Run a scenario with JSON `{"scenario":"heat"}` |
| POST | /api/approval | Decide a pending action with `sequence`, `id`, and `decision` |
| GET | /api/scene | Export current OpenUSD scene |
| POST | /api/advisory | Request optional NIM summary with JSON `{}` |

Scenario keys are `normal`, `heat`, `vibration`, and `critical`. Approval decisions are `approve` and `reject`.

## Scope and limitations

The agents use shared in-process data and deterministic action rules. Optional NIM calls add predictive and decision reviews, and optional NVIDIA embeddings retrieve guidance for those reviews. The offline lookup uses tags. There is no trained failure prediction model, persistent database, physical machine connection, or production safety certification. The browser preview is an isometric visualization. USDA files can be opened in a compatible USD viewer or imported into an Omniverse-compatible application. Live NIM requires a separately provisioned endpoint and credentials where applicable. NeMo tooling and Isaac Sim are proposed extensions as described in the technology mapping.
