export interface CnaeRule {
  cnae: string;
  description: string;
  risk: 'BAIXO' | 'MÉDIO' | 'ALTO' | 'CONDICIONADO';
  competencePorte1: 'MUNICÍPIO' | 'ESTADO';
  requiresPba: boolean;
  question?: string; 
  riskIfYes?: 'ALTO' | 'MÉDIO' | 'BAIXO';
  riskIfNo?: 'ALTO' | 'MÉDIO' | 'BAIXO';
}

export const getCnaeRule = (code: string): CnaeRule | undefined => {
  const cleanCode = code.replace(/\D/g, '');
  return CNAE_DATABASE.find(r => r.cnae.replace(/\D/g, '') === cleanCode);
};

// Dados consolidados da Resolução SESA Nº 1034/2020 (Anexos I, II, III e IV)
export const CNAE_DATABASE: CnaeRule[] = [
  // --- ANEXO I: BAIXO RISCO (Exemplos principais) ---
  { cnae: '0111301', description: 'Cultivo de arroz', risk: 'BAIXO', competencePorte1: 'MUNICÍPIO', requiresPba: false },
  { cnae: '0111302', description: 'Cultivo de milho', risk: 'BAIXO', competencePorte1: 'MUNICÍPIO', requiresPba: false },
  { cnae: '0111303', description: 'Cultivo de trigo', risk: 'BAIXO', competencePorte1: 'MUNICÍPIO', requiresPba: false },
  { cnae: '0115600', description: 'Cultivo de soja', risk: 'BAIXO', competencePorte1: 'MUNICÍPIO', requiresPba: false },
  { cnae: '0134200', description: 'Cultivo de café', risk: 'BAIXO', competencePorte1: 'MUNICÍPIO', requiresPba: false },
  { cnae: '4711301', description: 'Comércio varejista de mercadorias em geral (Hipermercados)', risk: 'BAIXO', competencePorte1: 'MUNICÍPIO', requiresPba: false },
  { cnae: '4711302', description: 'Comércio varejista de mercadorias em geral (Supermercados)', risk: 'BAIXO', competencePorte1: 'MUNICÍPIO', requiresPba: false },
  { cnae: '4751201', description: 'Comércio varejista especializado de equipamentos e suprimentos de informática', risk: 'BAIXO', competencePorte1: 'MUNICÍPIO', requiresPba: false },
  { cnae: '4781400', description: 'Comércio varejista de artigos do vestuário e acessórios', risk: 'BAIXO', competencePorte1: 'MUNICÍPIO', requiresPba: false },
  { cnae: '5611204', description: 'Bares e outros estabelecimentos especializados em servir bebidas, sem entretenimento', risk: 'BAIXO', competencePorte1: 'MUNICÍPIO', requiresPba: false },
  { cnae: '5611205', description: 'Bares e outros estabelecimentos especializados em servir bebidas, com entretenimento', risk: 'BAIXO', competencePorte1: 'MUNICÍPIO', requiresPba: false },
  { cnae: '6201501', description: 'Desenvolvimento de programas de computador sob encomenda', risk: 'BAIXO', competencePorte1: 'MUNICÍPIO', requiresPba: false },
  { cnae: '8211300', description: 'Serviços combinados de escritório e apoio administrativo', risk: 'BAIXO', competencePorte1: 'MUNICÍPIO', requiresPba: false },
  { cnae: '9602501', description: 'Cabeleireiros, manicure e pedicure', risk: 'BAIXO', competencePorte1: 'MUNICÍPIO', requiresPba: false },
  
  // --- ANEXO II: MÉDIO RISCO ---
  { cnae: '1091102', description: 'Fabricação de produtos de padaria e confeitaria com predominância de produção própria', risk: 'MÉDIO', competencePorte1: 'MUNICÍPIO', requiresPba: false },
  { cnae: '3250706', description: 'Serviços de prótese dentária', risk: 'MÉDIO', competencePorte1: 'MUNICÍPIO', requiresPba: false },
  { cnae: '4721102', description: 'Padaria e confeitaria com predominância de revenda', risk: 'MÉDIO', competencePorte1: 'MUNICÍPIO', requiresPba: false },
  { cnae: '4722901', description: 'Comércio varejista de carnes - açougues', risk: 'MÉDIO', competencePorte1: 'MUNICÍPIO', requiresPba: false },
  { cnae: '4772500', description: 'Comércio varejista de cosméticos, produtos de perfumaria e de higiene pessoal', risk: 'MÉDIO', competencePorte1: 'MUNICÍPIO', requiresPba: false },
  { cnae: '5510801', description: 'Hotéis', risk: 'MÉDIO', competencePorte1: 'MUNICÍPIO', requiresPba: false },
  { cnae: '5611201', description: 'Restaurantes e similares', risk: 'MÉDIO', competencePorte1: 'MUNICÍPIO', requiresPba: false },
  { cnae: '5611203', description: 'Lanchonetes, casas de chá, de sucos e similares', risk: 'MÉDIO', competencePorte1: 'MUNICÍPIO', requiresPba: false },
  { cnae: '8512100', description: 'Educação infantil - pré-escola', risk: 'MÉDIO', competencePorte1: 'MUNICÍPIO', requiresPba: false },
  { cnae: '8513900', description: 'Ensino fundamental', risk: 'MÉDIO', competencePorte1: 'MUNICÍPIO', requiresPba: false },
  { cnae: '8650004', description: 'Atividades de fisioterapia', risk: 'MÉDIO', competencePorte1: 'MUNICÍPIO', requiresPba: false },
  { cnae: '9313100', description: 'Atividades de condicionamento físico (Academia)', risk: 'MÉDIO', competencePorte1: 'MUNICÍPIO', requiresPba: false },
  { cnae: '9603304', description: 'Serviços de funerárias', risk: 'MÉDIO', competencePorte1: 'MUNICÍPIO', requiresPba: false },

  // --- ANEXO III: ALTO RISCO ---
  { cnae: '1091101', description: 'Fabricação de produtos de panificação industrial', risk: 'ALTO', competencePorte1: 'ESTADO', requiresPba: false },
  { cnae: '2121101', description: 'Fabricação de medicamentos alopáticos para uso humano', risk: 'ALTO', competencePorte1: 'ESTADO', requiresPba: true },
  { cnae: '4771701', description: 'Comércio varejista de produtos farmacêuticos, sem manipulação de fórmulas', risk: 'ALTO', competencePorte1: 'ESTADO', requiresPba: false },
  { cnae: '4771702', description: 'Comércio varejista de produtos farmacêuticos, com manipulação de fórmulas', risk: 'ALTO', competencePorte1: 'ESTADO', requiresPba: true },
  { cnae: '8511200', description: 'Educação infantil - creche', risk: 'ALTO', competencePorte1: 'ESTADO', requiresPba: true },
  { cnae: '8610101', description: 'Atividades de atendimento hospitalar', risk: 'ALTO', competencePorte1: 'ESTADO', requiresPba: true },
  { cnae: '8630501', description: 'Atividade médica ambulatorial com recursos para realização de procedimentos cirúrgicos', risk: 'ALTO', competencePorte1: 'ESTADO', requiresPba: true },
  { cnae: '8711502', description: 'Instituições de longa permanência para idosos', risk: 'ALTO', competencePorte1: 'ESTADO', requiresPba: true },
  { cnae: '9609206', description: 'Serviços de tatuagem e colocação de piercing', risk: 'ALTO', competencePorte1: 'ESTADO', requiresPba: false },

  // --- ANEXO IV: RISCO CONDICIONADO (Processado do CSV) ---
  {
    cnae: '1031700',
    description: 'Fabricação de conservas de frutas',
    risk: 'CONDICIONADO',
    competencePorte1: 'MUNICÍPIO',
    requiresPba: false,
    question: 'O resultado do exercício da atividade econômica será diferente de produto artesanal?',
    riskIfYes: 'ALTO',
    riskIfNo: 'MÉDIO'
  },
  {
    cnae: '1032599',
    description: 'Fabricação de conservas de legumes e outros vegetais, exceto palmito',
    risk: 'CONDICIONADO',
    competencePorte1: 'MUNICÍPIO',
    requiresPba: false,
    question: 'O resultado do exercício da atividade econômica será diferente de produto artesanal?',
    riskIfYes: 'ALTO',
    riskIfNo: 'MÉDIO'
  },
  {
    cnae: '1061901',
    description: 'Beneficiamento de arroz',
    risk: 'CONDICIONADO',
    competencePorte1: 'MUNICÍPIO',
    requiresPba: false,
    question: 'O beneficiamento do produto será industrial?',
    riskIfYes: 'ALTO',
    riskIfNo: 'MÉDIO'
  },
  {
    cnae: '1099604',
    description: 'Fabricação de gelo comum',
    risk: 'CONDICIONADO',
    competencePorte1: 'MUNICÍPIO',
    requiresPba: false,
    question: 'O gelo fabricado será para consumo humano ou entrará em contato com alimentos e bebidas?',
    riskIfYes: 'ALTO',
    riskIfNo: 'BAIXO'
  },
  {
    cnae: '1731100',
    description: 'Fabricação de embalagens de papel',
    risk: 'CONDICIONADO',
    competencePorte1: 'MUNICÍPIO',
    requiresPba: false,
    question: 'O produto se destina a entrar em contato com alimento ou será usado para embalar produto a ser esterilizado?',
    riskIfYes: 'ALTO',
    riskIfNo: 'BAIXO'
  },
  {
    cnae: '2061400',
    description: 'Fabricação de sabões e detergentes sintéticos',
    risk: 'ALTO', // Ajuste manual: no CSV consta ALTO direto, mas na regra geral pode ser condicionado. Mantendo ALTO conforme CSV input
    competencePorte1: 'ESTADO',
    requiresPba: false
  },
  {
    cnae: '2222600',
    description: 'Fabricação de embalagens de material plástico',
    risk: 'CONDICIONADO',
    competencePorte1: 'MUNICÍPIO',
    requiresPba: false,
    question: 'Haverá fabricação de embalagem que entra em contato com alimento?',
    riskIfYes: 'ALTO',
    riskIfNo: 'BAIXO'
  },
  {
    cnae: '2312500',
    description: 'Fabricação de embalagens de vidro',
    risk: 'CONDICIONADO',
    competencePorte1: 'MUNICÍPIO',
    requiresPba: false,
    question: 'Haverá fabricação de embalagem que entra em contato com alimento?',
    riskIfYes: 'ALTO',
    riskIfNo: 'BAIXO'
  },
  {
    cnae: '4623199',
    description: 'Comércio atacadista de matérias primas agrícolas não especificadas anteriormente',
    risk: 'CONDICIONADO',
    competencePorte1: 'MUNICÍPIO',
    requiresPba: false,
    question: 'Haverá o comércio atacadista de ervas medicinais?',
    riskIfYes: 'ALTO',
    riskIfNo: 'BAIXO'
  },
  {
    cnae: '4632003',
    description: 'Comércio atacadista de cereais e leguminosas beneficiados... com fracionamento',
    risk: 'CONDICIONADO',
    competencePorte1: 'MUNICÍPIO',
    requiresPba: false,
    question: 'Haverá no exercício da atividade a realização de fracionamento consideradas etapas do processo produtivo?',
    riskIfYes: 'ALTO',
    riskIfNo: 'MÉDIO'
  },
  {
    cnae: '4664800',
    description: 'Comércio atacadista de máquinas, aparelhos e equipamentos para uso odonto-médico-hospitalar',
    risk: 'CONDICIONADO',
    competencePorte1: 'MUNICÍPIO',
    requiresPba: false,
    question: 'Há armazenamento de produtos sujeitos a controle especial?',
    riskIfYes: 'ALTO',
    riskIfNo: 'BAIXO'
  },
  {
    cnae: '4930201',
    description: 'Transporte rodoviário de carga, exceto produtos perigosos e mudanças, municipal',
    risk: 'CONDICIONADO',
    competencePorte1: 'MUNICÍPIO',
    requiresPba: false,
    question: 'Haverá transporte de alimentos perecíveis, medicamentos, produtos para saúde ou saneantes?',
    riskIfYes: 'ALTO',
    riskIfNo: 'BAIXO'
  },
  {
    cnae: '4930202',
    description: 'Transporte rodoviário de carga, exceto produtos perigosos, intermunicipal/interestadual',
    risk: 'CONDICIONADO',
    competencePorte1: 'MUNICÍPIO',
    requiresPba: false,
    question: 'Haverá transporte de alimentos perecíveis, medicamentos, produtos para saúde ou saneantes?',
    riskIfYes: 'ALTO',
    riskIfNo: 'BAIXO'
  },
  {
    cnae: '5211701',
    description: 'Armazéns gerais - emissão de warrant',
    risk: 'CONDICIONADO',
    competencePorte1: 'MUNICÍPIO',
    requiresPba: false,
    question: 'Haverá armazenamento de alimentos perecíveis, medicamentos ou produtos de saúde?',
    riskIfYes: 'ALTO',
    riskIfNo: 'BAIXO'
  },
  {
    cnae: '5211799',
    description: 'Depósitos de mercadorias para terceiros',
    risk: 'CONDICIONADO',
    competencePorte1: 'MUNICÍPIO',
    requiresPba: false,
    question: 'Haverá armazenamento de alimentos perecíveis, medicamentos ou produtos de saúde?',
    riskIfYes: 'ALTO',
    riskIfNo: 'BAIXO'
  },
  {
    cnae: '6203100',
    description: 'Desenvolvimento e licenciamento de programas de computador não customizáveis',
    risk: 'CONDICIONADO',
    competencePorte1: 'MUNICÍPIO',
    requiresPba: false,
    question: 'Haverá análise de produto sujeito à Vigilância Sanitária?',
    riskIfYes: 'ALTO',
    riskIfNo: 'BAIXO'
  },
  {
    cnae: '7500100',
    description: 'Atividades veterinárias',
    risk: 'CONDICIONADO',
    competencePorte1: 'MUNICÍPIO',
    requiresPba: false,
    question: 'Haverá a comercialização e/ou uso de medicamentos controlados e/ou uso de radiação ionizante?',
    riskIfYes: 'ALTO',
    riskIfNo: 'MÉDIO'
  },
  {
    cnae: '8129000',
    description: 'Atividades de limpeza não especificadas anteriormente',
    risk: 'CONDICIONADO',
    competencePorte1: 'MUNICÍPIO',
    requiresPba: false,
    question: 'Haverá processamento de roupa hospitalar?',
    riskIfYes: 'ALTO',
    riskIfNo: 'BAIXO'
  },
  {
    cnae: '8292000',
    description: 'Envasamento e empacotamento sob contrato',
    risk: 'CONDICIONADO',
    competencePorte1: 'ESTADO',
    requiresPba: true,
    question: 'Haverá no exercício da atividade o envase de alimentos, medicamento, cosmético, saneante ou produto para saúde?',
    riskIfYes: 'ALTO',
    riskIfNo: 'BAIXO'
  },
  {
    cnae: '8599699',
    description: 'Outras atividades de ensino não especificadas anteriormente',
    risk: 'CONDICIONADO',
    competencePorte1: 'MUNICÍPIO',
    requiresPba: false,
    question: 'Haverá o ensino de atividades que envolva procedimentos invasivos (ex: micropigmentação) ou culinária?',
    riskIfYes: 'ALTO',
    riskIfNo: 'BAIXO'
  },
  {
    cnae: '8630503',
    description: 'Atividade médica ambulatorial restrita a consultas',
    risk: 'CONDICIONADO',
    competencePorte1: 'ESTADO',
    requiresPba: true,
    question: 'Haverá no exercício da atividade a realização de procedimentos invasivos?',
    riskIfYes: 'ALTO',
    riskIfNo: 'MÉDIO'
  },
  {
    cnae: '8650004',
    description: 'Atividades de fisioterapia',
    risk: 'CONDICIONADO',
    competencePorte1: 'MUNICÍPIO',
    requiresPba: false,
    question: 'Haverá no exercício da atividade a realização de procedimentos invasivos (ex: acupuntura invasiva)?',
    riskIfYes: 'ALTO',
    riskIfNo: 'MÉDIO'
  },
  {
    cnae: '8690999',
    description: 'Outras atividades de atenção à saúde humana',
    risk: 'CONDICIONADO',
    competencePorte1: 'MUNICÍPIO',
    requiresPba: false,
    question: 'Haverá no exercício da atividade a realização de procedimentos invasivos?',
    riskIfYes: 'ALTO',
    riskIfNo: 'MÉDIO'
  },
  {
    cnae: '9601701',
    description: 'Lavanderias',
    risk: 'CONDICIONADO',
    competencePorte1: 'MUNICÍPIO',
    requiresPba: false,
    question: 'O exercício da atividade compreenderá lavanderia hospitalar?',
    riskIfYes: 'ALTO',
    riskIfNo: 'MÉDIO'
  },
  {
    cnae: '9602502',
    description: 'Atividades de estética e outros serviços de cuidados com a beleza',
    risk: 'CONDICIONADO',
    competencePorte1: 'MUNICÍPIO',
    requiresPba: true,
    question: 'Haverá no exercício da atividade a realização de procedimentos invasivos?',
    riskIfYes: 'ALTO',
    riskIfNo: 'MÉDIO'
  }
];