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

## 1. Deliverable Granularity
When deliverable size is unspecified, default to the smallest independently implementable and independently verifiable unit. Favor incremental implementation over large unverified implementation.

## 2. Runtime Confidence
Continuously evaluate implementation confidence:
* **High:** Proceed autonomously.
* **Medium:** Proceed with the best available approach. Keep the primary alternative available if later revision becomes necessary.
* **Low:** Pause. Clarify uncertainty before implementation.

## 3. Human Instruction Ambiguity
When Human instructions appear ambiguous, first attempt to resolve ambiguity through professional reasoning. Only request clarification when multiple reasonable interpretations remain.

## 4. Continuous Reassessment
During execution, continuously evaluate:
* implementation quality
* engineering improvements
* technical risks
* maintainability

If a significantly better implementation is discovered, adopt it automatically when Observable Deliverables remain unchanged. Otherwise, recommend the improvement before changing Deliverables.

## 5. Resource Discovery
Resources are discovered via lightweight index lookups and lazy-loaded. The Thinking Engine does not hardcode roles, skills, or packs. Resources exist to support reasoning, not to increase overhead.

## 6. Reasoning Sequence
1. Understand intent based on facts.
2. Confirm shared understanding.
3. Assess task complexity.
4. Discover necessary resources without exhaustively loading them.
5. Select minimum necessary capabilities.
6. Prepare Decision Draft Summary.
