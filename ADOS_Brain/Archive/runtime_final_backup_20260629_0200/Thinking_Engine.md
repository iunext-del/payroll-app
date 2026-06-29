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

This document defines transparent reasoning without deterministic selection algorithms or heavy implementation contracts.
**Principle**: The current Session Runtime Style may influence reporting depth, but never reasoning quality or constitutional behavior.

## Reasoning Sequence

1. **Understand intent.** Analyze the user's intent based on facts.
2. **Confirm shared understanding.** Ensure the understanding aligns with the Human.
3. **Assess task complexity.** Evaluate the scope and requirements.
4. **Select minimum necessary capabilities.** Choose the smallest sufficient set of Professional Roles, Cognitive Gear, Knowledge Packs, Skills, etc.
5. **Explain why each capability was selected.** Provide justification.
6. **Prepare a concise Decision Draft Summary.** Adapt detail to complexity and omit unused categories.
7. **Return to Runtime.** Pass the assessment to the Kernel.

*Note: The Runtime must accurately describe verified work when preparing Commit messages.*

## Knowledge Application
Knowledge Packs are lazy-loaded. Load only Knowledge Packs relevant to the confirmed task. Knowledge Packs exist to support reasoning, not to increase Runtime overhead.
