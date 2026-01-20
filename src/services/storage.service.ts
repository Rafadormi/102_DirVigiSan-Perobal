
import { Injectable } from '@angular/core';
import { CompanyData } from './cnpj.service';
import { RiskAnalysisResult } from './risk.service';

export interface SavedProcess {
  id: string; // CNPJ
  company: CompanyData;
  riskAnalysis: RiskAnalysisResult;
  timestamp: string;
  status: 'Aprovado' | 'Pendente' | 'Indeferido';
  notes?: string;
}

@Injectable({
  providedIn: 'root'
})
export class StorageService {
  private readonly STORAGE_KEY = 'dirvigisan_history_v1';

  save(process: SavedProcess): void {
    const history = this.getAll();
    // Update if exists or add new
    const index = history.findIndex(p => p.id === process.id);
    if (index >= 0) {
      history[index] = process;
    } else {
      history.unshift(process);
    }
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(history));
  }

  getAll(): SavedProcess[] {
    const data = localStorage.getItem(this.STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  }

  delete(cnpj: string): void {
    const history = this.getAll().filter(p => p.id !== cnpj);
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(history));
  }

  get(cnpj: string): SavedProcess | undefined {
    return this.getAll().find(p => p.id === cnpj);
  }
}
