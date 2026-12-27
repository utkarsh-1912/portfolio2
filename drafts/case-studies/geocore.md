# GeoCore

## Problem

Geotechnical engineers need calculations they can check: which method was used, with which inputs and units. A chatbot is the opposite. It can produce a confident number with no way to trace it, and in foundation design a wrong number matters.

I studied civil engineering and work in software, and wanted the convenience of an assistant without giving up that traceability.

## Approach

One rule shaped the design: **the model never does the arithmetic.** It works out what is being asked and picks a tool. Tested engineering code does the calculation.

Small local models still make mistakes, so there are checks around them:

- **Few tools at a time.** The full list doesn't fit in a small model's context, so the most relevant tools are found by search (BM25) for each question.
- **No invented inputs.** Before a tool runs, every number the model passes is compared with what the user or project supplied. If one came from nowhere, the calculation doesn't run and the assistant asks for the value.
- **Checked explanations.** When the model writes out an equation, GeoCore evaluates it against the documented one at several random points. A rearranged equation passes and a wrong one is flagged.

## Architecture

```mermaid
flowchart TD
  accTitle: GeoCore architecture
  accDescr: The desktop app talks to a Python backend on the same computer. GeoAI, a local model, sends checked tool calls to the calculation engine, which does all the arithmetic.
  U["<b>Desktop app</b><br/>Electron + React"] -->|"HTTP, this computer only"| B["<b>Python backend</b><br/>FastAPI"]
  B --> G["<b>GeoAI</b><br/>local llama.cpp model"]
  B --> E["<b>Calculations</b><br/>groundhog, NumPy"]
  G -->|"checked tool calls"| E
```

- **Offline by design.** The model file, project data and calculations stay on the user's computer.
- **Built on groundhog**, an open-source geotechnical library. GeoCore adds the desktop app, project workflow, GeoAI and its own Indian Standard calculations with clause references.
- **The model can be swapped.** A rule-based provider stands in for it in tests and as a fallback.

## Results

- Covers all 221 documented groundhog functions, with 206 available as calculators in the app and 165 offered to the assistant.
- More than 800 automated tests in the Python backend.
- An evaluation suite scores the assistant on choosing tools, reading inputs and asking when something is missing.
- Installers for Windows, macOS and Linux.
- I compared five small models on the same 40 held-out cases, on an ordinary CPU. The best, Qwen3 4B, got 60% of them fully right.
- Even that model passed a number nobody had given it in about 3 of every 10 cases where it called a tool. That is the argument for enforcing the rules in code, not in the prompt.
