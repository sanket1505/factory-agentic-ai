# NVIDIA technology mapping

| Technology | Role | Prototype status |
| --- | --- | --- |
| NVIDIA NIM | Serve an AI model through an inference API | Optional live adapter in `src/server.js`, enabled by environment variables |
| NVIDIA NeMo | Develop and evaluate agent or model components | The prototype orchestrates agents in Node.js. NeMo evaluation and governance are proposed extensions |
| NVIDIA Nemotron | Reason over structured findings | Optional model for the two NIM advisory reviews |
| NVIDIA embedding models | Embed maintenance documents for retrieval | Optional embedding NIM adapter in `src/retrieval.js`, with cosine ranking and a cached passage index |
| NVIDIA Omniverse | Display an industrial digital twin | Export current state as USDA for a compatible application; dashboard provides a local isometric preview |
| OpenUSD | Exchange scene geometry and machine attributes | Implemented USDA export in `src/usd.js` |
| NVIDIA Isaac Sim | Simulate robotic equipment | Optional future integration for robot motion and sensor streams |

## Integration notes

The NIM adapter uses the OpenAI-compatible chat completions endpoint. Configure a model that your NIM deployment actually serves. Its predictive and decision reviews are advisory and cannot change the deterministic decision or approval state.

## Enable hosted NVIDIA models

Create an API key in the [NVIDIA API Catalog](https://build.nvidia.com/). Check the model pages for access and usage terms. In Windows CMD, run the following in the project folder, replacing the key placeholder with your own key.

```cmd
set "NIM_BASE_URL=https://integrate.api.nvidia.com/v1"
set "NIM_MODEL=nvidia/nemotron-3.5-lightning-30b-a3b"
set "NIM_API_KEY=YOUR_NVIDIA_API_KEY"
set "NIM_EMBED_BASE_URL=https://integrate.api.nvidia.com/v1"
set "NIM_EMBED_MODEL=nvidia/nemotron-3.5-embed-1b"
npm start
```

Open the URL printed by the server. Select **Overheating**, run the scenario, then click **Retrieve guidance** to inspect the ranked maintenance passages. Click **Run NIM analysis** for predictive and decision reviews. When embeddings are configured, retrieved guidance is passed to the predictive review. API requests may incur usage charges. Keep keys private and do not commit them.

For self-hosted NIMs, replace the base URLs with their respective addresses including `/v1`. Set the model IDs to those returned by each service's `/models` endpoint. Set `NIM_EMBED_API_KEY` if the embedding service needs a different key. Restart the server after changing variables. In CMD, clear a variable with `set "VARIABLE_NAME="`.

The embedding index is built on first use and cached in memory. The adapter sends documents as passages and sensor queries as queries. See the [NVIDIA embedding API examples](https://docs.nvidia.com/nim/nemo-retriever/embedding/2.5/use-the-api-openai.html).

For Omniverse, import the exported USDA into a USD-capable application. Each machine has a housing, base and status beacon. Machine attributes include its ID, operating mode, detected state, temperature and vibration. Export again after a scenario change to obtain a new snapshot. Live synchronization with an Omniverse application would require an additional connector.

The optional semantic retrieval now supplies context to the NIM review. The deterministic action policy still uses the local guidance IDs. Expand the knowledge base in `src/agents.js` and evaluate retrieval quality before using real documents.

NVIDIA documents the NeMo Agent Toolkit deprecation and recommends NeMo Relay, Helix or Fabric for relevant capabilities. See the [migration guide](https://docs.nvidia.com/nemo/agent-toolkit/1.9/resources/migration-guide.html). These components are design extensions in this prototype.

## References

- [NVIDIA NIM API reference](https://docs.nvidia.com/nim/large-language-models/reference/api-reference)
- [NVIDIA NIM quickstart](https://docs.nvidia.com/nim/large-language-models/latest/tutorials.html)
- [OpenUSD documentation](https://openusd.org/release/index.html)
- [NVIDIA NeMo](https://docs.nvidia.com/nemo/)
- [NVIDIA Isaac Sim](https://docs.isaacsim.omniverse.nvidia.com/latest/)
