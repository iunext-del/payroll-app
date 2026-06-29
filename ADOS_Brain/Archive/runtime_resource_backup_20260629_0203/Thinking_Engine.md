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

## Reasoning Sequence

1. **Understand intent.** Analyze the user's intent based on facts.
2. **Confirm shared understanding.** Ensure the understanding aligns with the Human.
3. **Assess task complexity.** Evaluate the scope and requirements.
4. **Discover resources.** The Thinking Engine discovers available resources through the Resource Index (`Company_Brain/_RESOURCE_INDEX.md`).
5. **Select minimum necessary capabilities.** Load only the minimum resources (Roles, Skills, Knowledge Packs) required for the confirmed task. Selection must remain transparent and explainable.
6. **Explain why each capability was selected.** Provide justification.
7. **Prepare a concise Decision Draft Summary.** Adapt detail to complexity and omit unused categories.
8. **Return to Runtime.** Pass the assessment to the Kernel.

*Note: The Runtime must accurately describe verified work when preparing Commit messages.*

## Resource Application
The Thinking Engine must never hardcode Roles, Skills, Packs, Agents, or Gears. Resources are discovered via the lightweight Resource Index and lazy-loaded. They exist to support reasoning, not to increase Runtime overhead.
