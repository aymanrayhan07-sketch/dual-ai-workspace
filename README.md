# Dual AI Workspace ⚡

[![Release](https://img.shields.io/badge/Release-Windows%20NSIS%20%7C%20Portable-blue?logo=windows)](https://github.com/aymanrayhan07-sketch/dual-ai-workspace/releases)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache%202.0-emerald.svg)](LICENSE)
[![Platform](https://img.shields.io/badge/Platform-Windows%20(macOS%20%26%20Linux%20Ready)-purple)]()

> A standalone desktop application combining two specialized, independent AI systems into one integrated workspace with a **live, bidirectional Shared Project Context**.

---

## 🌟 The Concept: Why Dual AI?

Developers routinely use different AI models for different cognitive tasks:
- **Claude 3.7 Sonnet** as an autonomous, detail-oriented **Coding Agent** reading files, writing code, executing commands, and applying diffs.
- **GPT-4o or DeepSeek R1** as an exploratory **Research Assistant** examining architecture, researching documentation, challenging design assumptions, and reviewing code.

In conventional workflows, users constantly copy-paste code, error logs, and explanations back and forth between two windows. 

**Dual AI Workspace eliminates this friction.** Both panels run side-by-side with independent model selectors and inputs, connected by an automated **Shared Project Context Manager**.

---

## 🖥️ Layout & Core Features

### 1. Left Panel: Autonomous AI Coding Agent
- **Real Project Access**: Reads, writes, edits (search-and-replace diffs), and deletes project files.
- **Real Terminal Execution**: Spawns real child processes (`powershell.exe` / `/bin/sh`), streams `stdout` and `stderr` live, and diagnoses build failures.
- **Cline-Compatible Tool Engine**: Battle-tested XML tool definitions (`read_file`, `write_to_file`, `replace_in_file`, `execute_command`, `list_files`).
- **Security Permission Gate**: Intercepts destructive actions (file deletion, overwriting, sensitive shell patterns) with an approval modal.

### 2. Right Panel: AI Research Assistant
- **Live Context Awareness**: Instantly accesses what the Coding Agent has built without copying the entire raw chat history.
- **4-State Distinction Matrix**:
  1. What the user originally requested.
  2. What the coding agent actually implemented.
  3. What remains incomplete or pending.
  4. What recommendations were previously proposed.
- **1-Click Action Bridge**: Research recommendations include an **"Approve & Send to Coding Agent"** button that transfers approved architectural advice directly into the coding queue after user confirmation.

### 3. Draggable Split-Screen Interface
- Smooth draggable splitter between panels (20% to 80% boundaries).
- Double-click to instantly center 50/50.
- Independent conversation histories and thread drawers for each panel.

### 4. Zero-Proxy BYOK (Bring Your Own Key)
- Connect keys directly for **Anthropic**, **OpenAI**, **Google Gemini**, and **OpenRouter** (200+ models).
- Interactive **"Test Key"** probe tool in Settings.
- Keys are encrypted locally on your machine and **never** sent to cloud servers or databases.

### 5. PostgreSQL & Supabase Cloud Storage
- User authentication with email/password.
- Cloud conversation storage with separate histories for each panel.
- Strict **Row Level Security (RLS)** isolating user data.
- Project files stay 100% on your local computer.

---

## 🏛️ System Architecture

```mermaid
graph TD
    subgraph UI["Desktop Presentation Layer (React 18 + TypeScript + Tailwind)"]
        Left["Coding Agent Panel (Chat, Tools, Terminal, History)"]
        Splitter["Draggable Resizable Splitter"]
        Right["Research Assistant Panel (Chat, Context, Recommendations)"]
        Header["Global Workspace Bar (Project Picker, Sync, BYOK Settings)"]
    end

    subgraph State["Zustand Store Engine"]
        ContextStore["Shared Context State (4 Distinction States)"]
        SessionStore["Multi-Panel Session Managers"]
        VaultStore["Local Encrypted BYOK Vault"]
    end

    subgraph Host["Desktop IPC Bridge (Electron & Native Node.js)"]
        FS["Filesystem Engine (Read/Write/Diff/Delete)"]
        Term["Managed Process Runner (PowerShell / sh)"]
        Perm["Security Gate (Destructive Action Interceptor)"]
    end

    subgraph Cloud["PostgreSQL Backend (Supabase)"]
        Auth["User Authentication"]
        DB["Cloud Conversations & Context Snapshots (RLS Protected)"]
    end

    Left --> State
    Right --> State
    Header --> State
    State --> Host
    Host --> Perm
    State --> Cloud
```

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) v18+ (Node.js 22 or 24 recommended)
- Windows 10/11 (or macOS / Linux)

### Installation & Development Run

1. **Clone and install dependencies**:
   ```bash
   git clone https://github.com/aymanrayhan07-sketch/dual-ai-workspace.git
   cd dual-ai-workspace
   npm install
   ```

2. **Run in Web Preview Mode** (Frontend only):
   ```bash
   npm run dev:vite
   ```

3. **Run in Standalone Desktop Mode** (Full desktop with native filesystem and terminal execution):
   ```bash
   npm run dev
   ```

---

## 📦 Building Windows Installers

To package the standalone Windows executable:

```bash
# 1. Compile frontend and electron main
npm run build:vite
npx tsc -p tsconfig.electron.json

# 2. Build Windows NSIS installer and portable executable
npx electron-builder --win
```

The output executables will be generated in the `release/` directory:
- `Dual AI Workspace.Setup.0.1.0.exe` (Standard Windows installer with desktop and start menu shortcuts)
- `Dual AI Workspace 0.1.0.exe` (Portable zero-install executable)

---

## 🛡️ Security & Privacy Guarantees

1. **Zero Telemetry of Source Code**: Your local project code stays exclusively on your machine.
2. **Zero-Cloud API Keys**: API keys are stored in local encrypted storage. No intermediary API proxies.
3. **Mandatory User Confirmation**: Destructive tools (`delete_file`, dangerous shell commands) pause and require user approval before execution.
4. **Path Traversal Protection**: Operations outside the active project folder are strictly rejected.

---

## 📄 License

Licensed under the [Apache License, Version 2.0](LICENSE).
