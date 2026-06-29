Name:
Runtime Summary Pack

Type:
Knowledge

Purpose:
Runtime summarization rules

Use When:
* summary
* reporting

---

---
Purpose: "Defines standards for summarizing runtime actions."
Inputs: "Execution Results"
Outputs: "Action Summaries"
Provides: "Summary formats and rules"
References: []
Referenced_By: ["Thinking_Engine.md"]
Produces: "Formatted Summaries"
Allowed_References: []
Forbidden_References: ["Project_Brain/*", "Constitution.md", "Runtime_Kernel.md"]
---

# Runtime Summary Pack

## Purpose
작업 완료 후 수행한 작업을 어떻게 요약하고 보고할 것인지 정의합니다.

## Definitions
- **Summary**: 작업 결과, 수정된 파일, 테스트 결과 등을 간결하게 정리한 보고서.

## Facts
- 명확한 요약은 다음 작업자의 인지 부하를 줄여줍니다.

## Guidance
- 요약은 사실만을 기반으로 작성해야 하며 추측성 결과를 포함하지 마십시오.

## Selection Guidance
- `IF task is complete AND requires reporting THEN use Runtime Summary Pack`

## References
- None
