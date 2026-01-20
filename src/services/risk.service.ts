import { Injectable } from '@angular/core';
import { CnaeRule, getCnaeRule } from '../data/cnae-db';

export type RiskLevel = 'BAIXO' | 'MÉDIO' | 'ALTO' | 'CONDICIONADO' | 'INDEFINIDO' | 'PENDENTE DE ANÁLISE';

export interface RiskAnalysisResult {
  riskLevel: RiskLevel;
  competence: 'MUNICÍPIO' | 'ESTADO' | 'ANÁLISE MANUAL';
  requiresPba: boolean;
  cnaeDetails: { code: string; risk: string; sourceRule?: CnaeRule }[];
  conditionedRule?: CnaeRule;
  resolvedCondition?: { question: string; answer: boolean };
  override?: {
    originalRisk: RiskLevel;
    manualRisk: RiskLevel;
    reason: string;
  };
}

@Injectable({
  providedIn: 'root'
})
export class RiskService {

  /**
   * Analyzes a list of CNAEs to determine the overall risk, competence, and requirements.
   */
  analyze(cnaes: string[]): RiskAnalysisResult {
    let highestRisk: RiskLevel = 'BAIXO';
    let competence: 'MUNICÍPIO' | 'ESTADO' | 'ANÁLISE MANUAL' = 'MUNICÍPIO';
    let requiresPba = false;
    let conditionedRule: CnaeRule | undefined;
    let hasUndefinedCnae = false;
    let hasStateCompetence = false;

    // 1. Map details and check for undefined/unknown CNAEs
    const details = cnaes.map(code => {
      const rule = getCnaeRule(code);
      const risk = rule ? rule.risk : 'INDEFINIDO'; 
      
      if (risk === 'INDEFINIDO') {
        hasUndefinedCnae = true;
      }

      return { code, risk, sourceRule: rule };
    });

    // 2. Safety Block: If any CNAE is unknown, force manual analysis.
    if (hasUndefinedCnae) {
      return {
        riskLevel: 'PENDENTE DE ANÁLISE',
        competence: 'ANÁLISE MANUAL',
        requiresPba: false,
        cnaeDetails: details,
        conditionedRule: undefined
      };
    }

    // 3. Evaluate Risk Hierarchy and Competence Rules
    for (const item of details) {
      if (!item.sourceRule) continue;

      const r = item.sourceRule;

      // Competence Check: If ANY activity belongs to the State, the process belongs to the State.
      if (r.competencePorte1 === 'ESTADO') {
        hasStateCompetence = true;
      }

      // PBA Check: Cumulative requirement
      if (r.requiresPba) {
        requiresPba = true;
      }

      // Risk Hierarchy: ALTO > CONDICIONADO > MÉDIO > BAIXO
      if (r.risk === 'ALTO') {
        highestRisk = 'ALTO';
      } 
      else if (r.risk === 'CONDICIONADO') {
        // Only set as conditioned if we haven't already found an ALTO risk
        if (highestRisk !== 'ALTO') {
          highestRisk = 'CONDICIONADO';
          // We capture the first conditioned rule found to ask the user
          if (!conditionedRule) {
            conditionedRule = r; 
          }
        }
      } 
      else if (r.risk === 'MÉDIO') {
        if (highestRisk !== 'ALTO' && highestRisk !== 'CONDICIONADO') {
          highestRisk = 'MÉDIO';
        }
      }
    }

    // Final Competence Assignment
    if (hasStateCompetence) {
      competence = 'ESTADO';
    }

    return {
      riskLevel: highestRisk,
      competence,
      requiresPba,
      cnaeDetails: details,
      conditionedRule
    };
  }

  /**
   * Updates the analysis based on the user's answer to a conditioned risk question.
   */
  resolveCondition(currentAnalysis: RiskAnalysisResult, answerYes: boolean): RiskAnalysisResult {
    if (!currentAnalysis.conditionedRule) return currentAnalysis;

    const rule = currentAnalysis.conditionedRule;
    
    // Determine the specific risk for this rule based on the answer
    // If answer is NO and riskIfNo is undefined, we default to BAIXO (Safest assumption for conditioned)
    // unless the rule specifically says otherwise.
    const resolvedRiskForThisRule = answerYes 
      ? (rule.riskIfYes || 'ALTO') 
      : (rule.riskIfNo || 'BAIXO');

    // Create a new analysis object to avoid mutating the original
    const newAnalysis: RiskAnalysisResult = {
      ...currentAnalysis,
      conditionedRule: undefined, // The condition is now resolved
      cnaeDetails: [...currentAnalysis.cnaeDetails], // Shallow copy
      resolvedCondition: {
        question: rule.question || 'Condição resolvida.',
        answer: answerYes
      }
    };

    // Update the specific item in cnaeDetails to reflect the resolved risk
    const detailIndex = newAnalysis.cnaeDetails.findIndex(d => d.code === rule.cnae);
    if (detailIndex !== -1) {
      newAnalysis.cnaeDetails[detailIndex] = {
        ...newAnalysis.cnaeDetails[detailIndex],
        risk: resolvedRiskForThisRule // Update from 'CONDICIONADO' to the actual result
      };
    }

    // Re-evaluate the ENTIRE process based on the new state of all CNAEs.
    let highestRisk: RiskLevel = 'BAIXO';
    let hasStateCompetence = false;
    let requiresPba = false;

    for (const item of newAnalysis.cnaeDetails) {
      const r = item.sourceRule;
      const currentRisk = item.risk; // Use the dynamic risk we just updated, or the static one

      if (!r) continue;

      // Re-eval Competence
      const isItemStateCompetence = r.competencePorte1 === 'ESTADO';
      
      // Special Case: If State competence was conditional on High Risk (common in Anexo IV logic)
      // but strictly speaking, in SESA 1034, if a CNAE is listed as State competence, it usually remains so.
      // However, for Conditioned items, if it drops to Low Risk, it usually becomes Municipal.
      // We assume: If the resolved risk is BAIXO or MÉDIO, it falls to Municipal UNLESS explicitly stated otherwise in a static rule that wasn't conditioned.
      if (isItemStateCompetence) {
         if (currentRisk === 'ALTO' || currentRisk === 'CONDICIONADO') {
           hasStateCompetence = true;
         }
      }

      // Re-eval PBA
      if (r.requiresPba) {
         requiresPba = true; 
      }

      // Re-eval Hierarchy
      if (currentRisk === 'ALTO') highestRisk = 'ALTO';
      else if (currentRisk === 'CONDICIONADO' && highestRisk !== 'ALTO') highestRisk = 'CONDICIONADO';
      else if (currentRisk === 'MÉDIO' && highestRisk !== 'ALTO' && highestRisk !== 'CONDICIONADO') highestRisk = 'MÉDIO';
    }

    newAnalysis.riskLevel = highestRisk;
    newAnalysis.competence = hasStateCompetence ? 'ESTADO' : 'MUNICÍPIO';
    newAnalysis.requiresPba = requiresPba;

    return newAnalysis;
  }
}