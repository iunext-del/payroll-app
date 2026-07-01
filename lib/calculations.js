// 기본 요율 설정 (2025/2026년 근로자 본인 부담분 기준)
export const DEFAULT_RATES = {
  nationalPension: 0.045,      // 국민연금: 4.5%
  healthInsurance: 0.03545,    // 건강보험: 3.545%
  longTermCare: 0.1295,        // 장기요양보험: 건강보험료의 12.95%
  employmentInsurance: 0.009,  // 고용보험: 0.9%
  
  // 국민연금 상하한선
  pensionLimit: {
    floor: 390000,
    ceiling: 6170000
  },
  // 건강보험 상하한선
  healthLimit: {
    floor: 308300,
    ceiling: 119625100
  }
};

/**
 * 급여 과세 소득과 부양가족 수를 기준으로 4대보험 및 세금을 계산합니다.
 * @param {number} taxableAmount 과세 대상 급여 총액
 * @param {number} nonTaxableAmount 비과세 대상 급여 총액
 * @param {number} dependentsCount 부양가족 수 (소득세 계산용)
 * @param {boolean} excludeInsurance 4대보험 제외 여부 (true인 경우 4대보험료 0원)
 * @param {Object} ratesOverride 사용자 재정의 요율 정보
 * @returns {Object} 계산된 세부 공제액 및 실지급액
 */
export function calculatePayroll(
  taxableAmount,
  nonTaxableAmount,
  dependentsCount = 1,
  excludeInsurance = false,
  ratesOverride = null
) {
  const rates = ratesOverride || DEFAULT_RATES;
  
  let nationalPension = 0;
  let healthInsurance = 0;
  let longTermCare = 0;
  let employmentInsurance = 0;
  
  const targetTaxable = Math.max(0, Number(taxableAmount) || 0);
  const targetNonTaxable = Math.max(0, Number(nonTaxableAmount) || 0);
  const dependents = Math.max(1, Number(dependentsCount) || 1);

  if (!excludeInsurance && targetTaxable > 0) {
    // 1. 국민연금 계산 (상하한선 적용 및 10원 미만 절사)
    const pensionBase = Math.max(
      rates.pensionLimit.floor, 
      Math.min(targetTaxable, rates.pensionLimit.ceiling)
    );
    nationalPension = Math.floor(Math.round(pensionBase * rates.nationalPension) / 10) * 10;
    
    // 2. 건강보험 계산 (상하한선 적용 및 10원 미만 절사)
    const healthBase = Math.max(
      rates.healthLimit.floor,
      Math.min(targetTaxable, rates.healthLimit.ceiling)
    );
    healthInsurance = Math.floor(Math.round(healthBase * rates.healthInsurance) / 10) * 10;
    
    // 3. 장기요양보험 계산 (건강보험료 기준 적용 및 10원 미만 절사)
    longTermCare = Math.floor(Math.round(healthInsurance * rates.longTermCare) / 10) * 10;
    
    // 4. 고용보험 계산 (과세 대상 급여 기준 및 10원 미만 절사)
    employmentInsurance = Math.floor(Math.round(targetTaxable * rates.employmentInsurance) / 10) * 10;
  }
  
  // 5. 소득세 계산 (근소한 세액 조정 로직 및 10원 미만 절사)
  const incomeTax = calculateIncomeTax(targetTaxable, dependents);
  
  // 6. 지방소득세 계산 (소득세의 10% 및 10원 미만 절사)
  const localIncomeTax = Math.floor((incomeTax * 0.1) / 10) * 10;
  
  const totalDeductions = nationalPension + healthInsurance + longTermCare + employmentInsurance + incomeTax + localIncomeTax;
  const netPay = (targetTaxable + targetNonTaxable) - totalDeductions;
  
  return {
    totalTaxable: targetTaxable,
    totalNonTaxable: targetNonTaxable,
    nationalPension,
    healthInsurance,
    longTermCare,
    employmentInsurance,
    incomeTax,
    localIncomeTax,
    totalDeductions,
    netPay
  };
}

/**
 * 근로소득 간이세액 구간 공제 계산 헬퍼
 * 국세청 간이세액표 과세표준 구간별 세율 및 누진공제를 기반으로 월 원천징수 세액을 역산합니다.
 */
function calculateIncomeTax(taxableAmount, dependents) {
  // 월 급여가 106만원 미만인 경우 근로소득세가 발생하지 않음
  if (taxableAmount < 1060000) return 0;
  
  // 연간 과세표준 환산 (12개월)
  const annualIncome = taxableAmount * 12;
  
  // 근로소득공제 계산 (세법상 구간별 공제율 적용)
  let incomeDeduction = 0;
  if (annualIncome <= 5000000) {
    incomeDeduction = annualIncome * 0.70;
  } else if (annualIncome <= 15000000) {
    incomeDeduction = 3500000 + (annualIncome - 5000000) * 0.40;
  } else if (annualIncome <= 45000000) {
    incomeDeduction = 7500000 + (annualIncome - 15000000) * 0.15;
  } else if (annualIncome <= 100000000) {
    incomeDeduction = 12000000 + (annualIncome - 45000000) * 0.05;
  } else {
    incomeDeduction = 14750000 + (annualIncome - 100000000) * 0.02;
  }
  
  // 종합소득금액
  let globalIncome = Math.max(0, annualIncome - incomeDeduction);
  
  // 인적공제 (본인 및 부양가족 공제 1인당 연 150만원)
  const familyDeduction = dependents * 1500000;
  
  // 과세표준 (인적공제 차감)
  let taxBase = Math.max(0, globalIncome - familyDeduction);
  
  // 2026년 기준 종합소득세 기본세율 적용
  let annualTax = 0;
  if (taxBase <= 14000000) {
    annualTax = taxBase * 0.06;
  } else if (taxBase <= 50000000) {
    annualTax = 840000 + (taxBase - 14000000) * 0.15;
  } else if (taxBase <= 88000000) {
    annualTax = 6240000 + (taxBase - 50000000) * 0.24;
  } else if (taxBase <= 150000000) {
    annualTax = 15360000 + (taxBase - 88000000) * 0.35;
  } else if (taxBase <= 300000000) {
    annualTax = 37060000 + (taxBase - 150000000) * 0.38;
  } else if (taxBase <= 500000000) {
    annualTax = 94060000 + (taxBase - 300000000) * 0.40;
  } else if (taxBase <= 1000000000) {
    annualTax = 174060000 + (taxBase - 500000000) * 0.42;
  } else {
    annualTax = 384060000 + (taxBase - 1000000000) * 0.45;
  }
  
  // 월 환산 및 10원 미만 절사
  const monthlyTax = Math.floor((annualTax / 12) / 10) * 10;
  return monthlyTax;
}
