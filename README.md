# GM_OS

**GM_OS** is a narrative-first Game Master operating system designed for immersive storytelling without relying on explicit XP or traditional level systems.  
All gameplay progression is handled through **narrative events**, **skill gains**, and **story-driven milestones**.

---

## 📂 Project Structure

### Root
- `.gitignore` – Git ignore rules for the project.
- `.docs/` – Documentation for internal development processes and design notes.

---

### `app/`
Contains the Electron-based game master interface and supporting assets.

- `.env` – Environment variables (API keys, configs). **Not committed to Git**.
- `package.json` / `package-lock.json` – Node/Electron dependencies & scripts.
- `assets/` – Images, sounds, and other static files.
- `data/` – Runtime or save data for the app.
- `scripts/` – JavaScript utilities and helper scripts used by the app.
- `source/` – Main Electron application code.
  - `main/` – Electron main process (e.g., window creation, app lifecycle).
  - `preload/` – Preload scripts that bridge the main process and renderer.
  - `renderer/` – UI layer (HTML, JS, CSS) for the player-facing experience.
- `tests/` – Automated or manual test scripts.

---

### `knowledge/`
All static and dynamic knowledge files that drive the narrative and rules.

- `manifest.yaml` – High-level reference for what content is loaded.
- `campaign/` – Campaign-specific lore, events, and plot material.
- `config/` – App configuration (e.g., `app.config.json`).
- `index/` – Keyword indexes and cache files for fast content retrieval.
- `mechanics/` – Game mechanics such as skills, abilities, and skill type definitions.
- `narrative/templates/` – Story templates for milestone and skill gain events.
- `npcs/` – NPC data and state files.
- `pcs/` – Player character templates and saved character states.
- `progression/` – Milestone triggers, perk catalogs, and other progression rules.
- `prompts/assemblies/` – YAML prompt assembly files controlling event injection.
- `rules/` – Rulebook or game mechanics references.
- `world/` – Worldbuilding files (locations, maps, factions, etc.).

---

### `schemas/`
JSON schema definitions for validating structured data in `knowledge/`.

- `milestone_triggers.schema.json`
- `pc.schema.json`
- `perk_catalog.schema.json`

---

## 🔹 Development Notes
- **Narrative Progression**: Skills and abilities are gained through milestone triggers rather than numeric XP.
- **Extensible Knowledge Base**: Add or update narrative templates, mechanics, or prompts to expand the game world.
- **Separation of Concerns**: Electron app logic lives in `app/`, game data in `knowledge/`, and validation rules in `schemas/`.

---

## 🚀 Getting Started
1. Install dependencies:
   ```bash
   cd app
   npm install
   npm start
