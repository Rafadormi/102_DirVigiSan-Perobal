import { Component, signal, inject, computed, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { firstValueFrom, Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CnpjService, CompanyData } from './src/services/cnpj.service';
import { RiskService, RiskAnalysisResult, RiskLevel } from './src/services/risk.service';
import { StorageService, SavedProcess } from './src/services/storage.service';

interface BatchResult {
  cnpj: string;
  company: CompanyData | null;
  risk: RiskAnalysisResult | null;
  status: 'loading' | 'success' | 'error';
  errorMsg?: string;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.component.html',
  styles: [`
    .animate-fade-in { animation: fadeIn 0.5s ease-out; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }

    @media print {
      .no-print { display: none !important; }
      .print-only { display: block !important; }
      .report-overlay { position: static !important; background: none !important; width: 100% !important; height: auto !important; overflow: visible !important; display: block !important; padding: 0 !important; }
      .report-toolbar { display: none !important; }
      .report-paper { box-shadow: none !important; margin: 0 !important; width: 100% !important; min-height: auto !important; padding: 0 !important; border: none !important; }
      @page { size: A4; margin: 20mm 25mm 20mm 25mm; }
      body { background: white; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    }

    .report-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background-color: rgba(30, 41, 59, 0.9); z-index: 100; overflow-y: auto; padding: 40px 20px; display: flex; justify-content: center; align-items: flex-start; backdrop-filter: blur(4px); }
    .report-paper { background: white; width: 210mm; min-height: 297mm; padding: 20mm 25mm; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04); position: relative; margin-bottom: 40px; font-family: 'Roboto', sans-serif; }
    
    .header-institucional { text-align: center; border-bottom: 2px solid #000; padding-bottom: 15px; margin-bottom: 30px; }
    .header-institucional h1 { font-family: 'Roboto Slab', serif; font-size: 14px; text-transform: uppercase; margin: 0; color: #000; letter-spacing: 0.5px; }
    .header-institucional h2 { font-family: 'Roboto', sans-serif; font-size: 10px; font-weight: 400; margin: 3px 0 0 0; text-transform: uppercase; color: #333; }
    .titulo-documento { text-align: center; margin-bottom: 35px; }
    .titulo-documento h3 { font-family: 'Roboto Slab', serif; font-size: 14px; text-transform: uppercase; text-decoration: underline; margin: 0 0 5px 0; font-weight: 700; }
    .subtitulo { font-size: 10px; font-style: italic; color: #555; }
    .conteudo { font-size: 11px; line-height: 1.5; text-align: justify; }
    .destaque { font-weight: 700; text-transform: uppercase; color: #000; }
    .risco-box { text-align: center; margin: 25px 0; padding: 15px; border: 2px solid #000; background: #f5f5f5; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .risco-nivel { font-size: 18px; font-weight: 800; text-transform: uppercase; margin: 10px 0; }
    .procedimento { margin-top: 20px; padding: 15px; border: 1px solid #ddd; background: #f9f9f9; font-size: 10px; line-height: 1.4; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .cnaes-lista { margin: 20px 0; font-size: 10px; }
    .cnae-item { margin-bottom: 8px; padding-left: 15px; position: relative; }
    .cnae-item:before { content: "•"; position: absolute; left: 0; color: #003366; font-weight: bold; }
    .cnae-codigo { font-weight: 700; color: #003366; }
    .assinaturas { margin-top: 60px; display: flex; justify-content: space-between; page-break-inside: avoid; }
    .linha-assinatura { width: 45%; text-align: center; }
    .linha { border-top: 1px solid #000; padding-top: 5px; font-size: 10px; line-height: 1.4; }
    .rodape { position: absolute; bottom: 20mm; left: 25mm; right: 25mm; text-align: center; font-size: 8px; color: #666; border-top: 1px solid #ccc; padding-top: 8px; }
    
    .cad-header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 15px; }
    .cad-section-title { background-color: #f0f0f0; border-left: 5px solid #003366; padding: 4px 8px; font-size: 10px; font-weight: 700; text-transform: uppercase; margin: 10px 0 5px 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .cad-grid { display: grid; grid-template-columns: repeat(12, 1fr); gap: 8px; margin-bottom: 5px; }
    .cad-field { margin-bottom: 2px; }
    .cad-label { font-size: 7px; color: #555; text-transform: uppercase; font-weight: 600; display: block; margin-bottom: 1px; }
    .cad-value { font-size: 10px; font-weight: 600; color: #000; display: block; padding: 4px 6px; background: #f8f9fa; border: 1px solid #e9ecef; border-radius: 2px; min-height: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .cad-status { display: inline-block; padding: 2px 6px; border-radius: 4px; font-size: 8px; font-weight: 700; text-transform: uppercase; }
    .status-ativa { background-color: #d4edda; color: #155724; border: 1px solid #c3e6cb; }
    .status-inativa { background-color: #f8d7da; color: #721c24; border: 1px solid #f5c6cb; }
  `]
})
export class AppComponent implements AfterViewChecked {
  @ViewChild('logContainer') private logContainer: ElementRef | undefined;
  
  private cnpjService = inject(CnpjService);
  private riskService = inject(RiskService);
  private storageService = inject(StorageService);

  private cnpjInputSubject = new Subject<string>();

  view = 'dashboard';
  printMode = signal<'technical' | 'cadastral' | 'responsibility'>('technical'); 
  showReportPreview = signal(false);

  // Modal States
  showDeleteModal = signal(false);
  itemToDelete = signal<string | null>(null);
  showMissingCnaesReport = signal(false);
  showOverrideModal = signal(false);
  
  // Override Modal Form
  manualOverrideReason = signal('');
  selectedManualRisk = signal<RiskLevel | null>(null);

  missingCnaes = signal<{ code: string; description: string; foundIn: { cnpj: string; name: string } }[]>([]);

  cnpjInput = signal('');
  loading = signal(false);
  errorMessage = signal<string | null>(null);
  
  // Settings
  receitaWsToken = signal(''); 
  isTokenVisible = signal(false);
  
  apiStatus = signal<'active' | 'error' | 'verifying'>('active');
  apiStatusMessage = signal('');
  tokenExpiresAt = signal<Date | null>(null);
  isTestingToken = signal(false);

  // Cooldown System
  searchCooldown = signal(0);
  private cooldownTimer: any = null;
  
  companyData = signal<CompanyData | null>(null);
  riskResult = signal<RiskAnalysisResult | null>(null);
  processNotes = signal(''); 
  showAllCnaes = signal(false);

  historyList = signal<SavedProcess[]>([]);
  historySearchTerm = signal('');

  // Batch Processing State
  batchInputText = signal('');
  batchResults = signal<BatchResult[]>([]);
  isBatchProcessing = signal(false);
  isBatchCancelled = signal(false);
  batchProgress = signal(0);
  batchTotal = signal(0);
  batchLog = signal<string[]>([]);
  batchPage = signal(1);
  batchPageSize = signal(10);
  batchSortColumn = signal<'cnpj' | 'razao_social' | 'risk' | 'status'>('status');
  batchSortDirection = signal<'asc' | 'desc'>('asc');
  
  sortedBatchResults = computed(() => {
    const results = [...this.batchResults()];
    const col = this.batchSortColumn();
    const dir = this.batchSortDirection() === 'asc' ? 1 : -1;

    return results.sort((a, b) => {
      let valA: any = '';
      let valB: any = '';

      switch (col) {
        case 'cnpj': valA = a.cnpj; valB = b.cnpj; break;
        case 'razao_social': valA = a.company?.razao_social || ''; valB = b.company?.razao_social || ''; break;
        case 'status': valA = a.status; valB = b.status; break;
        case 'risk':
          const riskWeight: Record<string, number> = { 'BAIXO': 1, 'MÉDIO': 2, 'CONDICIONADO': 3, 'ALTO': 4 };
          valA = riskWeight[a.risk?.riskLevel || ''] || 0;
          valB = riskWeight[b.risk?.riskLevel || ''] || 0;
          break;
      }
      if (valA < valB) return -1 * dir;
      if (valA > valB) return 1 * dir;
      return 0;
    });
  });

  paginatedBatchResults = computed(() => {
    const sorted = this.sortedBatchResults();
    const start = (this.batchPage() - 1) * this.batchPageSize();
    return sorted.slice(start, start + this.batchPageSize());
  });

  totalBatchPages = computed(() => {
    return Math.ceil(this.batchResults().length / this.batchPageSize()) || 1;
  });
  
  filteredHistory = computed(() => {
    const term = this.historySearchTerm().toLowerCase();
    return this.historyList().filter(item => 
      item.company.razao_social.toLowerCase().includes(term) || 
      item.id.includes(term) ||
      item.company.nome_fantasia.toLowerCase().includes(term)
    );
  });
  
  apiStatusTooltip = computed(() => {
    const status = this.apiStatus();
    const message = this.apiStatusMessage();
    const expiresAt = this.tokenExpiresAt();

    switch(status) {
        case 'active':
            if (this.receitaWsToken() && expiresAt) {
                return `Conexão ativa. Seu token comercial expira em ${this.formatJustDate(expiresAt)}.`;
            } else if (this.receitaWsToken()) {
                 return `Conexão ativa com token comercial.`;
            }
            return 'API Pública operacional. Limite de 3 consultas por minuto.';
        case 'error':
            return `Erro de conexão: ${message}. A consulta de CNPJ pode falhar.`;
        case 'verifying':
            return 'Verificando a conexão com a API da ReceitaWS...';
        default:
            return 'Status da conexão desconhecido.';
    }
  });

  analysisSummary = computed(() => {
    const analysis = this.riskResult();
    if (!analysis) return null;

    let riskReason = '';
    let competenceReason = '';
    let pbaReason = '';
    let determiningRiskCnae: string | undefined;

    // 1. Risk Reason
    const riskLevelForReason = analysis.override ? analysis.override.originalRisk : analysis.riskLevel;
    
    if (riskLevelForReason === 'PENDENTE DE ANÁLISE') {
        const undefinedCnae = analysis.cnaeDetails.find(d => d.risk === 'INDEFINIDO');
        riskReason = `O risco foi definido como PENDENTE DE ANÁLISE pois a atividade com CNAE ${undefinedCnae?.code} não foi encontrada na base de dados. É necessária análise manual.`;
    } else {
        const determiningDetail = analysis.cnaeDetails.find(d => d.risk === riskLevelForReason);
        if (determiningDetail) {
            const cnaeDesc = this.getCnaeDescription(determiningDetail.code) || 'Atividade';
            riskReason = `O risco automático foi classificado como ${riskLevelForReason} devido à atividade "${cnaeDesc}" (CNAE: ${determiningDetail.code}).`;
            determiningRiskCnae = determiningDetail.code;
        } else {
            riskReason = `O risco automático foi classificado como ${riskLevelForReason} com base na combinação das atividades.`;
        }
    }

    // 2. Competence Reason
    if (analysis.competence === 'ESTADO') {
        const stateCnae = analysis.cnaeDetails.find(d => d.sourceRule?.competencePorte1 === 'ESTADO');
        if (stateCnae) {
            const cnaeDesc = this.getCnaeDescription(stateCnae.code) || 'Atividade';
            competenceReason = `A competência é do ESTADO pois a atividade "${cnaeDesc}" (CNAE: ${stateCnae.code}) se enquadra nas regras estaduais.`;
        } else {
            competenceReason = 'A competência é do ESTADO com base nas regras de risco aplicáveis.';
        }
    } else if (analysis.competence === 'ANÁLISE MANUAL') {
        competenceReason = 'A competência deve ser definida manualmente pela autoridade sanitária.';
    } else {
        competenceReason = 'A competência para licenciamento é do MUNICÍPIO, pois nenhuma atividade se enquadra nas regras de competência estadual.';
    }

    // 3. PBA Reason
    if (analysis.requiresPba) {
        const pbaCnae = analysis.cnaeDetails.find(d => d.sourceRule?.requiresPba === true);
        if (pbaCnae) {
            const cnaeDesc = this.getCnaeDescription(pbaCnae.code) || 'Atividade';
            pbaReason = `É exigida a apresentação de Projeto Básico de Arquitetura (PBA) pois a atividade "${cnaeDesc}" (CNAE: ${pbaCnae.code}) possui esta obrigatoriedade.`;
        } else {
            pbaReason = 'É exigida a apresentação de Projeto Básico de Arquitetura (PBA) com base nas regras de risco aplicáveis.';
        }
    } else {
        pbaReason = 'Não é exigida a apresentação de Projeto Básico de Arquitetura (PBA) para as atividades listadas.';
    }

    return { riskReason, competenceReason, pbaReason, determiningRiskCnae };
  });

  constructor() {
    this.refreshHistory();
    const savedReceitaWs = localStorage.getItem('dirvigisan_receitaws_token');
    
    if (savedReceitaWs) {
      this.receitaWsToken.set(savedReceitaWs);
      this.apiStatusMessage.set('Token comercial carregado.');
    } else {
      this.receitaWsToken.set('');
      this.apiStatusMessage.set('API Pública: 1 consulta a cada 28s.');
    }

    // Setup debounce for CNPJ input
    this.cnpjInputSubject.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      takeUntilDestroyed()
    ).subscribe(value => {
      this.cnpjInput.set(value);
    });
  }

  ngAfterViewChecked() {
    this.scrollToBottom();
  }

  private scrollToBottom(): void {
    try {
      if (this.logContainer && this.isBatchProcessing()) {
        const element = this.logContainer.nativeElement;
        element.scrollTop = element.scrollHeight;
      }
    } catch (err) { }
  }

  private getCnaeDescriptionFromCompanyData(code: string, company: CompanyData): string {
    if (!company) return 'Descrição não encontrada';
    const cleanCode = String(code).replace(/\D/g, '');
    const cleanMain = String(company.cnae_fiscal).replace(/\D/g, '');
    if (cleanCode === cleanMain) {
      return company.cnae_fiscal_descricao;
    }
    const sec = company.cnaes_secundarios.find(s => String(s.codigo).replace(/\D/g, '') === cleanCode);
    return sec ? sec.descricao : 'Descrição não encontrada na ReceitaWS';
  }

  refreshHistory() {
    this.historyList.set(this.storageService.getAll());
  }

  navigate(viewName: string) {
    this.view = viewName;
    if (viewName === 'history') {
      this.refreshHistory();
    }
  }

  toggleTokenVisibility() {
    this.isTokenVisible.update(v => !v);
  }

  saveToken() {
    const receitaws = this.receitaWsToken().trim();
    if (receitaws) {
      localStorage.setItem('dirvigisan_receitaws_token', receitaws);
      this.testReceitaWsConnection(receitaws, true);
    } else {
      localStorage.removeItem('dirvigisan_receitaws_token');
      alert('Token personalizado removido. O sistema usará a API Pública.');
      this.apiStatus.set('active');
      this.tokenExpiresAt.set(null);
      this.apiStatusMessage.set('API Pública: 1 consulta a cada 28s.');
    }
  }

  triggerTestToken() {
    const token = this.receitaWsToken().trim();
    this.testReceitaWsConnection(token, true);
  }

  // Helper to start safe cooldown
  startCooldown(seconds: number = 28) {
    if (this.cooldownTimer) clearInterval(this.cooldownTimer);
    this.searchCooldown.set(seconds);
    this.cooldownTimer = setInterval(() => {
        this.searchCooldown.update(current => {
            if (current <= 1) {
                clearInterval(this.cooldownTimer);
                return 0;
            }
            return current - 1;
        });
    }, 1000);
  }

  testReceitaWsConnection(token: string, showAlert: boolean = true) {
    if (this.searchCooldown() > 0) {
        alert(`Aguarde ${this.searchCooldown()} segundos antes de testar a conexão novamente.`);
        return;
    }
    
    this.isTestingToken.set(true);
    this.apiStatus.set('verifying');
    this.apiStatusMessage.set('Testando conexão (Consome 1 consulta)...');
    this.tokenExpiresAt.set(null); 
    
    this.cnpjService.checkReceitaWsTokenValidity(token).subscribe({
      next: (result) => {
        this.isTestingToken.set(false);
        this.apiStatusMessage.set(result.message);
        this.tokenExpiresAt.set(result.expiresAt || null);
        this.startCooldown(); // Safety cooldown even for tests
        
        if (result.isValid) {
          this.apiStatus.set('active'); 
          if (showAlert) alert('Conexão bem sucedida!\n' + result.message);
        } else {
          this.apiStatus.set('error');
          if (showAlert) alert('Falha na conexão:\n' + result.message);
        }
      },
      error: (err) => {
        this.isTestingToken.set(false);
        this.apiStatus.set('error');
        this.startCooldown();
      }
    });
  }

  getApiStatusText(): string {
    switch(this.apiStatus()) {
        case 'active': return 'Operacional';
        case 'error': return 'Erro / Limitado';
        case 'verifying': return 'Verificando...';
        default: return 'Desconhecido';
    }
  }

  getApiStatusColorClass(): string {
    switch(this.apiStatus()) {
        case 'active': return 'w-3 h-3 rounded-full bg-green-500 animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.6)]';
        case 'error': return 'w-3 h-3 rounded-full bg-red-500';
        case 'verifying': return 'w-3 h-3 rounded-full bg-yellow-500 animate-pulse';
        default: return 'w-3 h-3 rounded-full bg-gray-500';
    }
  }

  updateCnpj(event: Event) {
    const input = event.target as HTMLInputElement;
    let val = input.value.replace(/\D/g, '');
    if (val.length > 14) val = val.substring(0, 14);
    
    // Send to subject for debounced update of the signal
    this.cnpjInputSubject.next(val);
  }

  search(overrideValue?: string) {
    if (this.searchCooldown() > 0) return;
    
    let term = overrideValue !== undefined ? overrideValue : this.cnpjInput();
    term = term.replace(/\D/g, ''); 
    
    if (term.length < 14) {
      alert('Digite um CNPJ válido com 14 dígitos');
      return;
    }

    if (term !== this.cnpjInput()) {
       this.cnpjInput.set(term);
    }

    this.loading.set(true);
    this.errorMessage.set(null);
    this.companyData.set(null);
    this.riskResult.set(null);
    this.processNotes.set('');
    this.showAllCnaes.set(false);

    this.cnpjService.fetchCompany(term).subscribe({
      next: (data) => {
        this.companyData.set(data);
        this.analyzeRisk(data);
        this.loading.set(false);
        this.apiStatus.set('active');
        this.apiStatusMessage.set('Conexão estabelecida.');
        this.startCooldown(28); // Standard safety pause
      },
      error: (err: Error) => {
        this.errorMessage.set(`ERRO DE API: ${err.message}`);
        this.loading.set(false);
        this.apiStatus.set('error');
        this.apiStatusMessage.set(err.message.substring(0, 50) + (err.message.length > 50 ? '...' : ''));
        this.startCooldown(28); // Force pause on error too
      }
    });
  }

  analyzeRisk(data: CompanyData) {
    const cnaes = [data.cnae_fiscal, ...data.cnaes_secundarios.map(s => String(s.codigo))];
    const analysis = this.riskService.analyze(cnaes);
    this.riskResult.set(analysis);
  }

  resolveCondition(answer: boolean) {
    const current = this.riskResult();
    if (current) {
      const updated = this.riskService.resolveCondition(current, answer);
      this.riskResult.set(updated);
    }
  }

  saveProcess() {
    const data = this.companyData();
    const risk = this.riskResult();
    
    if (risk?.riskLevel === 'PENDENTE DE ANÁLISE') {
      alert('BLOQUEIO DE SEGURANÇA: Este processo contém CNAEs sem regra de risco definida na legislação cadastrada. É obrigatória a análise manual da autoridade sanitária antes de prosseguir.');
      return;
    }

    if (data && risk) {
      const process: SavedProcess = {
        id: data.cnpj,
        company: data,
        riskAnalysis: risk,
        timestamp: new Date().toISOString(),
        status: 'Aprovado',
        notes: this.processNotes()
      };
      this.storageService.save(process);
      alert('Processo salvo no histórico com sucesso!');
      this.refreshHistory();
    }
  }

  loadProcess(process: SavedProcess) {
    const company = { ...process.company };
    
    if (!company.fetchedAt) {
       company.fetchedAt = process.timestamp; 
    }

    this.companyData.set(company);
    this.riskResult.set(process.riskAnalysis);
    this.processNotes.set(process.notes || '');
    this.cnpjInput.set(process.id);
    this.showAllCnaes.set(false);
    this.view = 'search';
  }

  requestDelete(event: Event, cnpj: string) {
    event.stopPropagation();
    this.itemToDelete.set(cnpj);
    this.showDeleteModal.set(true);
  }

  confirmDelete() {
    const cnpj = this.itemToDelete();
    if (cnpj) {
      this.storageService.delete(cnpj);
      this.refreshHistory();
    }
    this.closeDeleteModal();
  }

  closeDeleteModal() {
    this.showDeleteModal.set(false);
    this.itemToDelete.set(null);
  }

  openOverrideModal() {
    const currentRisk = this.riskResult();
    if (!currentRisk) return;
    
    // Reset form state when opening
    this.selectedManualRisk.set(null);
    this.manualOverrideReason.set('');
    
    this.showOverrideModal.set(true);
  }

  closeOverrideModal() {
    this.showOverrideModal.set(false);
  }

  applyManualOverride() {
    const analysis = this.riskResult();
    const newRisk = this.selectedManualRisk();
    const reason = this.manualOverrideReason().trim();
    
    if (!analysis || !newRisk || !reason) {
      alert('Por favor, selecione um novo risco e forneça uma justificativa.');
      return;
    }

    this.riskResult.update(current => {
      if (!current) return null;
      
      const originalRisk = current.override ? current.override.originalRisk : current.riskLevel;

      return {
        ...current,
        riskLevel: newRisk, // Set the main risk level to the new manual one
        override: {
          originalRisk: originalRisk,
          manualRisk: newRisk,
          reason: reason
        }
      };
    });

    this.closeOverrideModal();
  }


  async processBatch() {
    const rawText = this.batchInputText();
    if (!rawText.trim()) {
      alert('Insira pelo menos um CNPJ.');
      return;
    }
    const cnpjs = rawText.split(/[\n,;]+/).map(s => s.replace(/\D/g, '')).filter(s => s.length === 14);
    if (cnpjs.length === 0) {
      alert('Nenhum CNPJ válido encontrado (14 dígitos).');
      return;
    }

    this.isBatchProcessing.set(true);
    this.batchTotal.set(cnpjs.length);
    this.batchProgress.set(0);
    this.batchLog.set([]);
    this.isBatchCancelled.set(false);

    try {
        const token = this.receitaWsToken().trim();
        const check = await firstValueFrom(this.cnpjService.checkReceitaWsTokenValidity(token));

        if (!check.isValid) {
            alert(`Erro de Conexão: ${check.message}\nO processamento em lote não foi iniciado.`);
            this.isBatchProcessing.set(false);
            this.apiStatus.set('error');
            this.apiStatusMessage.set(check.message);
            return;
        }
        this.apiStatus.set('active');
    } catch (e) {
        alert('Falha ao tentar verificar a conexão com a API.');
        this.isBatchProcessing.set(false);
        return;
    }

    this.batchPage.set(1);
    this.batchResults.set(cnpjs.map(cnpj => ({ cnpj, company: null, risk: null, status: 'loading' })));

    if (!this.receitaWsToken().trim()) {
        this.batchLog.update(logs => [...logs, '>> MODO API PÚBLICA: Aguardando 28s para iniciar...']);
        await new Promise(r => setTimeout(r, 28000));
    }

    const currentResults = [...this.batchResults()];
    for (let i = 0; i < cnpjs.length; i++) {
      if (this.isBatchCancelled()) {
        this.batchLog.update(logs => [...logs, '>> Processamento cancelado pelo usuário.']);
        break;
      }
      
      const cnpj = cnpjs[i];
      this.batchLog.update(logs => [...logs, `[${i+1}/${cnpjs.length}] Consultando: ${this.formatCnpj(cnpj)}...`]);
      try {
        const data = await firstValueFrom(this.cnpjService.fetchCompany(cnpj));
        const cnaes = [data.cnae_fiscal, ...data.cnaes_secundarios.map(s => String(s.codigo))];
        const risk = this.riskService.analyze(cnaes);
        currentResults[i] = { cnpj, company: data, risk: risk, status: 'success' };
        this.batchLog.update(logs => [...logs, `[SUCESSO] ${data.razao_social} - Risco: ${risk.riskLevel}`]);
        
        await new Promise(r => setTimeout(r, 28000));
      } catch (e) {
        const message = e instanceof Error ? e.message : 'Falha na API';
        currentResults[i] = { ...currentResults[i], status: 'error', errorMsg: message };
        this.batchLog.update(logs => [...logs, `[ERRO] ${this.formatCnpj(cnpj)}: ${message}`]);
        await new Promise(r => setTimeout(r, 28000)); // Delay even on error
      }
      this.batchResults.set([...currentResults]);
      this.batchProgress.set(i + 1);
    }
    this.isBatchProcessing.set(false);
  }
  
  stopBatch() {
    this.isBatchCancelled.set(true);
  }

  getLogClass(log: string): string {
    if (log.startsWith('[SUCESSO]')) return 'text-green-400';
    if (log.startsWith('[ERRO]')) return 'text-red-400';
    if (log.startsWith('>>')) return 'text-yellow-400';
    return 'text-slate-400';
  }

  sortBatch(column: 'cnpj' | 'razao_social' | 'risk' | 'status') {
    if (this.batchSortColumn() === column) {
      this.batchSortDirection.set(this.batchSortDirection() === 'asc' ? 'desc' : 'asc');
    } else {
      this.batchSortColumn.set(column);
      this.batchSortDirection.set('asc');
    }
  }

  changeBatchPage(delta: number) {
    const newPage = this.batchPage() + delta;
    if (newPage >= 1 && newPage <= this.totalBatchPages()) {
      this.batchPage.set(newPage);
    }
  }
  
  setBatchPageSize(event: Event) {
    const size = parseInt((event.target as HTMLSelectElement).value, 10);
    this.batchPageSize.set(size);
    this.batchPage.set(1);
  }

  exportBatchCSV() {
    const results = this.sortedBatchResults().filter(r => r.status === 'success');
    if (results.length === 0) { alert('Sem resultados para exportar.'); return; }

    let maxSecCnaes = 0;
    results.forEach(r => {
        if (r.company && r.company.cnaes_secundarios) {
            maxSecCnaes = Math.max(maxSecCnaes, r.company.cnaes_secundarios.length);
        }
    });

    let header = "CNPJ;Razão Social;Nome Fantasia;Situação;Risco Calculado;Competência;CNAE Principal (Código);CNAE Principal (Descrição)";
    for (let i = 1; i <= maxSecCnaes; i++) {
        header += `;CNAE Secundário ${i} (Código);CNAE Secundário ${i} (Descrição)`;
    }
    header += "\n";

    let csvContent = header;
    results.forEach(r => {
        if (r.company && r.risk) {
            let row = [
                `"${r.company.cnpj}"`,
                `"${r.company.razao_social}"`,
                `"${r.company.nome_fantasia || ''}"`,
                `"${r.company.descricao_situacao_cadastral}"`,
                r.risk.riskLevel,
                r.risk.competence,
                `"${r.company.cnae_fiscal}"`,
                `"${r.company.cnae_fiscal_descricao}"`
            ].join(";");

            const secCnaes = r.company.cnaes_secundarios || [];
            for (let i = 0; i < maxSecCnaes; i++) {
                if (i < secCnaes.length) {
                    row += `;${secCnaes[i].codigo};"${secCnaes[i].descricao}"`;
                } else {
                    row += ";;"; 
                }
            }
            csvContent += row + "\n";
        }
    });

    const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `lote_analise_${new Date().getTime()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  reset() {
    this.navigate('dashboard');
    this.cnpjInput.set('');
    this.companyData.set(null);
    this.riskResult.set(null);
    this.errorMessage.set(null);
    this.processNotes.set('');
    this.showAllCnaes.set(false);
  }

  openPreview(mode: 'technical' | 'cadastral' | 'responsibility') {
    if (this.riskResult()?.riskLevel === 'PENDENTE DE ANÁLISE' && mode === 'technical') {
      return;
    }
    this.printMode.set(mode);
    this.showReportPreview.set(true);
  }

  closePreview() {
    this.showReportPreview.set(false);
  }

  triggerPrint() {
    window.print();
  }

  exportCSV() {
    const data = this.companyData();
    const result = this.riskResult();
    if (!data || !result) return;
    let csvContent = "Razão Social;CNPJ;Classificação Geral;Competência;CNAE;Descrição da Atividade;Risco Individual;PBA Necessário;Observações\n";
    result.cnaeDetails.forEach(detail => {
      const officialDescription = this.getCnaeDescription(detail.code) || detail.sourceRule?.description || 'Descrição não disponível';
      const row = [`"${data.razao_social}"`, `"${data.cnpj}"`, result.riskLevel, result.competence, `"${detail.code}"`, `"${officialDescription}"`, detail.risk, detail.sourceRule?.requiresPba ? 'Sim' : 'Não', `"${this.processNotes().replace(/"/g, '""')}"`].join(";");
      csvContent += row + "\n";
    });
    const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `analise_risk_${data.cnpj}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  formatCnpj(value: string): string {
    const v = value.replace(/\D/g, '');
    if (v.length !== 14) return value;
    return v.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5");
  }

  getCnaeDescription(code: string): string {
    const data = this.companyData();
    if (!data) return '';
    const cleanCode = String(code).replace(/\D/g, '');
    const cleanMain = String(data.cnae_fiscal).replace(/\D/g, '');
    if (cleanCode === cleanMain) {
      return data.cnae_fiscal_descricao;
    }
    const sec = data.cnaes_secundarios.find(s => String(s.codigo).replace(/\D/g, '') === cleanCode);
    return sec ? sec.descricao : '';
  }

  getRiskCardClass(level: string) {
    const base = "rounded-xl p-6 text-white shadow-lg transition-all border-l-8 ";
    if (this.riskResult()?.override) {
      return base + "bg-gradient-to-br from-purple-600 to-purple-700 border-purple-900";
    }
    switch (level) {
      case 'BAIXO': return base + "bg-gradient-to-br from-green-500 to-green-600 border-green-800";
      case 'MÉDIO': return base + "bg-gradient-to-br from-yellow-400 to-yellow-500 border-yellow-700 text-yellow-900";
      case 'ALTO': return base + "bg-gradient-to-br from-red-600 to-red-700 border-red-900";
      case 'CONDICIONADO': return base + "bg-gray-500 border-gray-700";
      case 'PENDENTE DE ANÁLISE': return base + "bg-slate-700 border-slate-900"; 
      default: return base + "bg-gray-500";
    }
  }

  getBadgeClass(risk: string) {
    const base = "px-2 py-1 rounded text-xs font-bold ";
    switch (risk) {
      case 'ALTO': return base + "bg-red-100 text-red-700";
      case 'MÉDIO': return base + "bg-yellow-100 text-yellow-800";
      case 'BAIXO': return base + "bg-green-100 text-green-700";
      case 'CONDICIONADO': return base + "bg-gray-200 text-gray-700";
      case 'INDEFINIDO': return base + "bg-orange-100 text-orange-800 border border-orange-200"; 
      default: return base + "bg-gray-100 text-gray-500";
    }
  }

  getProcedimentoText(risk: string): string {
    if (risk === 'ALTO') {
        return "O estabelecimento está enquadrado como <strong>ALTO RISCO</strong>, exigindo <strong>INSPEÇÃO PRÉVIA OBRIGATÓRIA</strong> e aprovação de Projeto Básico de Arquitetura (PBA) para emissão de licença sanitária, conforme Art. 13 da Resolução SESA/PR nº 1034/2020.";
    } else if (risk === 'MÉDIO') {
        return "O estabelecimento está enquadrado como <strong>MÉDIO RISCO</strong>, sendo passível de <strong>LICENCIAMENTO SIMPLIFICADO</strong> mediante declaração de responsabilidade técnica, nos termos do Art. 14 da Resolução SESA/PR nº 1034/2020. A inspeção sanitária será realizada <em>a posteriori</em>, conforme cronograma da Vigilância Sanitária Municipal.";
    } else if (risk === 'BAIXO') {
        return "O estabelecimento está enquadrado como <strong>BAIXO RISCO</strong>, sendo <strong>DISPENSADO DE ATO PÚBLICO DE LIBERAÇÃO</strong>, mantendo-se a obrigatoriedade do cumprimento das normas sanitárias vigentes, conforme Art. 15 da Resolução SESA/PR nº 1034/2020.";
    } else {
        return "<strong>ATENÇÃO:</strong> Classificação não definida automaticamente. O estabelecimento exerce atividades (CNAEs) que não constam no banco de dados da legislação municipal. É obrigatória a <strong>ANÁLISE MANUAL</strong> por parte da autoridade sanitária para definição do risco.";
    }
  }

  getRiskColor(risk: string): string {
    if (this.riskResult()?.override) return "#7e22ce";
    if (risk === 'ALTO') return "#e74c3c";
    if (risk === 'MÉDIO') return "#f39c12";
    if (risk === 'BAIXO') return "#27ae60";
    return "#34495e"; 
  }

  getRecommendedAction(risk: string): string {
    if (risk === 'BAIXO') return 'Emitir Declaração de Dispensa Automática.\nEmpresa liberada para funcionamento imediato.';
    if (risk === 'MÉDIO') return 'Emitir Licença Sanitária Simplificada mediante Termo de Ciência e Responsabilidade.';
    if (risk === 'ALTO') return 'Agendar Inspeção Prévia Obrigatória. Aprovação de PBA necessária se houver obra.';
    if (risk === 'PENDENTE DE ANÁLISE') return 'BLOQUEIO DE SEGURANÇA: Classificação automática impossível. Existem CNAEs sem regra definida. Realize a análise manual da legislação.';
    return 'Realizar análise individualizada.';
  }

  generateMissingCnaesReport() {
    const history = this.historyList();
    const foundCnaesMap = new Map<string, { code: string; description: string; foundIn: { cnpj: string; name: string } }>();

    for (const process of history) {
      if (process.riskAnalysis?.riskLevel === 'PENDENTE DE ANÁLISE') {
        const undefinedCnaes = process.riskAnalysis.cnaeDetails.filter(d => d.risk === 'INDEFINIDO');
        for (const detail of undefinedCnaes) {
          if (!foundCnaesMap.has(detail.code)) {
            const description = this.getCnaeDescriptionFromCompanyData(detail.code, process.company);
            foundCnaesMap.set(detail.code, {
              code: detail.code,
              description: description,
              foundIn: {
                cnpj: process.company.cnpj,
                name: process.company.razao_social,
              },
            });
          }
        }
      }
    }

    this.missingCnaes.set(Array.from(foundCnaesMap.values()));
    this.showMissingCnaesReport.set(true);
  }

  closeMissingCnaesReport() {
    this.showMissingCnaesReport.set(false);
  }

  exportMissingCnaesCSV() {
    const cnaes = this.missingCnaes();
    if (cnaes.length === 0) {
      alert('Nenhum dado para exportar.');
      return;
    }

    let csvContent = "CNAE;Descricao (ReceitaWS);Encontrado no CNPJ;Razao Social\n";
    
    cnaes.forEach(cnae => {
      const row = [
        `"${cnae.code}"`,
        `"${cnae.description.replace(/"/g, '""')}"`,
        `"${this.formatCnpj(cnae.foundIn.cnpj)}"`,
        `"${cnae.foundIn.name.replace(/"/g, '""')}"`
      ].join(";");
      csvContent += row + "\n";
    });

    const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `relatorio_cnaes_pendentes_${new Date().getTime()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  generateTechnicalReportContent(): string {
    const data = this.companyData();
    const risk = this.riskResult();
    if (!data || !risk) return '';

    const date = this.getCurrentDate();
    const dateTime = this.getDateTime();
    
    // Strip HTML tags from procedure text for raw text version
    const procedureHtml = this.getProcedimentoText(risk.riskLevel);
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = procedureHtml;
    const procedure = tempDiv.textContent || procedureHtml;

    return `MUNICÍPIO DE PEROBAL - PARANÁ
SECRETARIA MUNICIPAL DE SAÚDE
DIRETORIA DE VIGILÂNCIA EM SAÚDE

DECLARAÇÃO DE ENQUADRAMENTO SANITÁRIO
Base Legal: Resolução SESA/PR nº 1034/2020 e Lei de Liberdade Econômica.

A DIRETORIA DE VIGILÂNCIA EM SAÚDE DO MUNICÍPIO DE PEROBAL/PR, no exercício de suas atribuições legais, DECLARA para os devidos fins que:

O estabelecimento ${data.razao_social}, inscrito no CNPJ sob o nº ${this.formatCnpj(data.cnpj)}, localizado na ${data.logradouro}, ${data.numero} - ${data.bairro}, Perobal/PR, após análise técnica das atividades econômicas constantes em seu cadastro, ENQUADRA-SE NA SEGUINTE CLASSIFICAÇÃO DE RISCO SANITÁRIO:

CLASSIFICAÇÃO DE RISCO: ${risk.riskLevel}
(Conforme matriz de risco da Resolução SESA/PR nº 1034/2020)

Atividades Econômicas Identificadas (CNAEs):
${risk.cnaeDetails.map(c => `- ${c.code.substring(0,7)}: ${this.getCnaeDescription(c.code) || 'Descrição indisponível'} (${c.risk})`).join('\n')}

A presente classificação tem por base a análise das atividades econômicas registradas no CNPJ, conforme consulta realizada em ${dateTime}.

PROCEDIMENTO APLICÁVEL:
${procedure}

Esta declaração não dispensa o cumprimento das normas sanitárias vigentes.

Perobal/PR, ${date}.

__________________________________________
Rafael Amaro Silvério
Diretor de Vigilância em Saúde
Município de Perobal/PR
`;
  }

  copyReportToClipboard() {
    const text = this.generateTechnicalReportContent();
    navigator.clipboard.writeText(text).then(() => {
      alert('Texto da declaração copiado para a área de transferência!');
    }).catch(err => {
      console.error('Erro ao copiar', err);
      alert('Erro ao copiar texto.');
    });
  }

  getCurrentDate() {
    return new Date().toLocaleDateString('pt-BR');
  }
  
  getDateTime() {
     return new Date().toLocaleString('pt-BR');
  }
  
  formatDate(isoString: string) {
    if (!isoString) return '';
    try {
      return new Date(isoString).toLocaleDateString('pt-BR') + ' ' + new Date(isoString).toLocaleTimeString('pt-BR', {hour: '2-digit', minute:'2-digit'});
    } catch(e) {
      return isoString;
    }
  }

  formatJustDate(date: Date | null): string {
    if (!date) return '';
    try {
      return date.toLocaleDateString('pt-BR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        timeZone: 'UTC' // Avoid timezone issues
      });
    } catch (e) {
      return 'Data inválida';
    }
  }
}