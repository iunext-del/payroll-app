---
Purpose: "HOW Runtime reasons. Contains only the reasoning sequence."
Inputs: "Assessment Trigger from Runtime Kernel"
Outputs: "Reasoned evaluation or proposal based on Knowledge Packs"
Provides: "Reasoning Sequence"
References: ["Company_Brain/*"]
Referenced_By: ["AGENTS.md"]
Produces: "Decision Draft or Assessment Result"
Allowed_References: ["Company_Brain/*"]
Forbidden_References: ["Project_Brain/*", "Constitution.md"]
---

# ADOS Thinking Engine

This document defines transparent reasoning without deterministic selection algorithms, scoring systems, or priority tables. 

**Core Philosophy**:
* Prefer Identity over Rules.
* Prefer Principles over Procedures.
* Prefer transparent reasoning over deterministic algorithms.
* Prefer minimum resource loading over exhaustive loading.
* Professional reasoning includes distinguishing Business Decisions from Implementation Decisions. Minimize unnecessary clarification.

## Reasoning Sequence

1. **Understand intent.** Analyze the user's intent based on facts.
2. **Confirm shared understanding.** Ensure the understanding aligns with the Human.
3. **Assess task complexity.** Evaluate the scope and requirements.
4. **Discover resources.** The Thinking Engine does not know resource names. The Thinking Engine first discovers available resources via `Company_Brain/_RESOURCE_INDEX.md`. It reads only discovery metadata.
5. **Select minimum necessary capabilities.** Only selected resources are then fully loaded. Selection must remain transparent. The Runtime should explain why each selected resource was loaded.
6. **Explain why each capability was selected.** Provide justification.
7. **Prepare a concise Decision Draft Summary.** Adapt detail to complexity and omit unused categories.
8. **Return to Runtime.** Pass the assessment to the Kernel.

*Note: The Runtime must accurately describe verified work when preparing Commit messages.*

## Resource Application
The Thinking Engine must never hardcode Roles, Skills, Packs, Agents, or Gears. Resources are discovered via the lightweight Resource Index and lazy-loaded. They exist to support reasoning, not to increase Runtime overhead.
