# Agentic Office (Modular 3D Project)

A walkable 3D virtual office simulation featuring multi-organisation templates, custom agents with `/commands`, A* pathfinding, 1st/3rd person and orbit cameras, and a realistic work-day simulation, and optional live AI execution (Claude host, Anthropic API, GitHub Copilot/Models, Gemini, or any OpenAI-compatible / local endpoint).

## How to Run

**Option 1 — Direct open (Zero setup):**
Double-click `index.html` to open it directly in any modern browser. (Classic script loading is used so it works over both `file://` and `http://` with zero CORS errors.)

**Option 2 — Local server:**
```bash
# Using Python
python3 -m http.server 8000

# Or using Node
npm start
```
Then open `http://localhost:8000` in your browser.

## Project Structure

```text
agentic-office/
├── index.html             # HTML shell and ordered script tags
├── package.json           # Optional local server scripts
├── README.md              # Project documentation
├── styles/
│   └── main.css           # Theme variables, layout, HUD, modals, responsive CSS
└── js/
    ├── config.js          # Helpers, department colours, rosters, org templates
    ├── scene.js           # Three.js renderer, lighting, procedural textures, mesh helpers
    ├── office-layout.js   # Floor, walls, reception, roof/LEDs, rooms, desks, outdoor trees
    ├── navigation.js      # Inflated A* pathfinding grid, collision checks, room slots
    ├── player.js          # Walkable avatar, 1st/3rd person camera, WASD & D-pad controls
    ├── agents.js          # 3D agent meshes (1/2 eye system), spawning, custom /commands
    ├── providers.js       # LLM provider registry (retries, timeouts): Claude host, Anthropic, Copilot, Gemini, OpenAI-compatible/Ollama
    ├── tasks-ai.js        # Task creation + live-AI workflow (plan -> helpers -> draft -> AI review -> revision)
    ├── realism.js         # Office clock, shifts, skills/energy/morale, delegation, review/rework, blockers, stand-ups, feed
    ├── ui-realism.js      # Clock widget, activity feed, meters
    ├── orgs.js            # Multi-organisation switching, templates, localStorage persistence
    ├── simulation.js      # Simulation loop, anti-overlap physics, orbit/pointer controls
    ├── ui-modals.js       # Agent profile panel, task viewer, add/edit agent & command modals
    ├── ui-views.js        # Agents, Tasks, Meetings, Reports, and Settings tabs
    └── main.js            # Top search/command bar, theme toggle, polling, boot sequence
```

## v18 - Realism engine

* **Office clock** (header): simulated Mon-Fri work-day, speeds 1/3/10/30x, auto fast-forward through nights/weekends.
* **People**: skills per role, seniority, energy, morale, shifts (staggered arrival/leave at reception), staggered lunch, fatigue breaks, overtime on Critical work.
* **Tasks (simulation engine)**: type + complexity estimate -> lead plans -> delegation to best-fit owner (or hires a contractor) -> dependency-aware work items -> consolidation -> review by a different person -> rework loops -> your acceptance. Capacity limits queue work; priority orders it; blockers stall it; SLA and first-pass metrics are tracked. Deliverables are structured drafts (a wireframe SVG for design tasks).
* **Meetings**: recurring daily/weekly meetings start automatically; stand-up minutes are generated from real task data and clear blockers.
* **Activity** tab: live feed of handoffs, reviews, blockers, meetings, hires.
* **Live AI engines**: new Anthropic API and OpenAI-compatible/local providers; retry/backoff/timeouts; AI review + one automatic revision.
* Commands: `/standup [dept]`, `/speed N`, `/create-agent`.
See `docs/ANALYSIS.md` for the analysis and the bug fixes.
