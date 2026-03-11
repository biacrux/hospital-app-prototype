import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  addDoc,
  serverTimestamp
} from "firebase/firestore";
import { db } from "../../firebase";

// CONFIGURAÇÕES PADRÃO DO HOSPITAL
const CONFIGURACOES_PADRAO = {
  nomeHospital: "Hospital Geral",
  endereco: "",
  telefone: "",
  email: "",
  capacidadeMaximaLeitos: 20, // Por seção
  configuradoEm: new Date(),
  ativo: true
};

// SEÇÕES PADRÃO (podem ser customizadas)
const SECOES_PADRAO = [
  { 
    id: "secao-01-cardiologia", 
    nome: "Seção 01 - Cardiologia", 
    descricao: "Unidade especializada em cuidados cardíacos",
    capacidadeLeitos: 20,
    ativa: true
  },
  { 
    id: "secao-02-neurologia", 
    nome: "Seção 02 - Neurologia", 
    descricao: "Unidade especializada em neurologia",
    capacidadeLeitos: 20,
    ativa: true
  },
  { 
    id: "secao-03-ortopedia", 
    nome: "Seção 03 - Ortopedia", 
    descricao: "Unidade especializada em ortopedia e traumatologia",
    capacidadeLeitos: 20,
    ativa: true
  },
  { 
    id: "secao-04-pediatria", 
    nome: "Seção 04 - Pediatria", 
    descricao: "Unidade pediátrica",
    capacidadeLeitos: 15,
    ativa: true
  },
  { 
    id: "secao-05-ginecologia", 
    nome: "Seção 05 - Ginecologia", 
    descricao: "Unidade de ginecologia e obstetrícia",
    capacidadeLeitos: 18,
    ativa: true
  },
  { 
    id: "secao-06-cirurgia", 
    nome: "Seção 06 - Cirurgia Geral", 
    descricao: "Unidade de cirurgia geral",
    capacidadeLeitos: 20,
    ativa: true
  },
  { 
    id: "secao-07-uti", 
    nome: "Seção 07 - UTI", 
    descricao: "Unidade de Terapia Intensiva",
    capacidadeLeitos: 10,
    ativa: true
  },
  { 
    id: "secao-08-emergencia", 
    nome: "Seção 08 - Emergência", 
    descricao: "Pronto Socorro e Emergência",
    capacidadeLeitos: 12,
    ativa: true
  }
];

// ============ GESTÃO DE CONFIGURAÇÃO GERAL ============

export const getConfiguracaoHospital = async () => {
  try {
    const configDoc = await getDoc(doc(db, "configuracoes", "hospital"));
    
    if (!configDoc.exists()) {
      return {
        success: true,
        configuracao: CONFIGURACOES_PADRAO,
        isDefault: true
      };
    }
    
    return {
      success: true,
      configuracao: configDoc.data(),
      isDefault: false
    };
  } catch (error) {
    console.error("Erro ao buscar configuração:", error);
    return {
      success: false,
      error: error.message,
      configuracao: CONFIGURACOES_PADRAO
    };
  }
};

export const salvarConfiguracaoHospital = async (novaConfiguracao) => {
  try {
    const configCompleta = {
      ...CONFIGURACOES_PADRAO,
      ...novaConfiguracao,
      atualizadoEm: new Date()
    };

    await setDoc(doc(db, "configuracoes", "hospital"), configCompleta);
    
    return {
      success: true,
      message: "Configuração salva com sucesso",
      configuracao: configCompleta
    };
  } catch (error) {
    console.error("Erro ao salvar configuração:", error);
    return {
      success: false,
      error: error.message
    };
  }
};

// ============ GESTÃO DE SEÇÕES ============

export const listarSecoes = async () => {
  try {
    const secoesSnapshot = await getDocs(collection(db, "secoes"));
    
    if (secoesSnapshot.empty) {
      return {
        success: true,
        secoes: SECOES_PADRAO,
        isDefault: true
      };
    }
    
    const secoes = secoesSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    
    return {
      success: true,
      secoes: secoes.sort((a, b) => a.nome.localeCompare(b.nome)),
      isDefault: false
    };
  } catch (error) {
    console.error("Erro ao listar seções:", error);
    return {
      success: false,
      error: error.message,
      secoes: []
    };
  }
};

export const criarSecao = async (dadosSecao) => {
  try {
    // Validar dados
    const erros = [];
    if (!dadosSecao.nome || dadosSecao.nome.trim().length < 3) {
      erros.push("Nome da seção deve ter pelo menos 3 caracteres");
    }
    if (!dadosSecao.capacidadeLeitos || dadosSecao.capacidadeLeitos < 1) {
      erros.push("Capacidade deve ser pelo menos 1 leito");
    }
    if (dadosSecao.capacidadeLeitos > 50) {
      erros.push("Capacidade máxima é 50 leitos por seção");
    }

    if (erros.length > 0) {
      return {
        success: false,
        error: erros.join(", ")
      };
    }

    // Verificar se já existe seção com mesmo nome
    const secoesExistentes = query(
      collection(db, "secoes"),
      where("nome", "==", dadosSecao.nome.trim())
    );
    const duplicadas = await getDocs(secoesExistentes);

    if (!duplicadas.empty) {
      return {
        success: false,
        error: "Já existe uma seção com este nome"
      };
    }

    // Criar seção
    const novaSecao = {
      nome: dadosSecao.nome.trim(),
      descricao: dadosSecao.descricao || "",
      capacidadeLeitos: parseInt(dadosSecao.capacidadeLeitos),
      ativa: true,
      criadaEm: new Date(),
      atualizadaEm: new Date()
    };

    const docRef = await addDoc(collection(db, "secoes"), novaSecao);

    // Criar leitos padrão para a seção
    await criarLeitosPadrao(docRef.id, novaSecao.nome, novaSecao.capacidadeLeitos);

    return {
      success: true,
      message: "Seção criada com sucesso",
      secaoId: docRef.id,
      secao: { id: docRef.id, ...novaSecao }
    };
  } catch (error) {
    console.error("Erro ao criar seção:", error);
    return {
      success: false,
      error: error.message
    };
  }
};

export const atualizarSecao = async (secaoId, dadosAtualizados) => {
  try {
    const secaoRef = doc(db, "secoes", secaoId);
    const secaoExistente = await getDoc(secaoRef);

    if (!secaoExistente.exists()) {
      return {
        success: false,
        error: "Seção não encontrada"
      };
    }

    const dadosAtualizacao = {
      ...dadosAtualizados,
      atualizadaEm: new Date()
    };

    await updateDoc(secaoRef, dadosAtualizacao);

    return {
      success: true,
      message: "Seção atualizada com sucesso"
    };
  } catch (error) {
    console.error("Erro ao atualizar seção:", error);
    return {
      success: false,
      error: error.message
    };
  }
};

export const deletarSecao = async (secaoId) => {
  try {
    // Verificar se há pacientes internados nesta seção
    const consultasAtivas = query(
      collection(db, "consultas"),
      where("status", "==", "internado"),
      where("secaoAtual", "==", secaoId)
    );
    const pacientesInternados = await getDocs(consultasAtivas);

    if (!pacientesInternados.empty) {
      return {
        success: false,
        error: `Não é possível deletar: há ${pacientesInternados.size} paciente(s) internado(s) nesta seção`
      };
    }

    // Deletar leitos da seção
    const leitosQuery = query(
      collection(db, "leitos"),
      where("secaoId", "==", secaoId)
    );
    const leitosSnapshot = await getDocs(leitosQuery);
    
    for (const leitoDoc of leitosSnapshot.docs) {
      await deleteDoc(leitoDoc.ref);
    }

    // Deletar seção
    await deleteDoc(doc(db, "secoes", secaoId));

    return {
      success: true,
      message: "Seção deletada com sucesso"
    };
  } catch (error) {
    console.error("Erro ao deletar seção:", error);
    return {
      success: false,
      error: error.message
    };
  }
};

// ============ GESTÃO DE LEITOS ============

const criarLeitosPadrao = async (secaoId, nomeSecao, capacidade) => {
  try {
    const leitos = [];
    
    for (let i = 1; i <= capacidade; i++) {
      const numeroFormatado = i.toString().padStart(2, '0');
      const nomeLeito = `Leito ${numeroFormatado}`;
      
      const leito = {
        secaoId: secaoId,
        nomeSecao: nomeSecao,
        numero: i,
        nome: nomeLeito,
        descricao: `Leito ${numeroFormatado} da ${nomeSecao}`,
        ativo: true,
        ocupado: false,
        equipamentos: [],
        observacoes: "",
        criadoEm: new Date()
      };
      
      await addDoc(collection(db, "leitos"), leito);
      leitos.push(leito);
    }

    console.log(`Criados ${leitos.length} leitos para ${nomeSecao}`);
    return leitos;
  } catch (error) {
    console.error("Erro ao criar leitos padrão:", error);
    throw error;
  }
};

export const listarLeitosPorSecao = async (secaoId) => {
  try {
    const leitosQuery = query(
      collection(db, "leitos"),
      where("secaoId", "==", secaoId)
    );
    const leitosSnapshot = await getDocs(leitosQuery);

    const leitos = leitosSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    // Verificar ocupação atual dos leitos
    for (const leito of leitos) {
      const consultasQuery = query(
        collection(db, "consultas"),
        where("status", "==", "internado"),
        where("leitoAtual", "==", leito.nome)
      );
      const consultasSnapshot = await getDocs(consultasQuery);
      
      leito.ocupado = !consultasSnapshot.empty;
      if (leito.ocupado) {
        const pacienteData = consultasSnapshot.docs[0].data();
        leito.pacienteAtual = {
          nome: pacienteData.nomeCompleto,
          dataInternamento: pacienteData.dataInternamento,
          consultaId: consultasSnapshot.docs[0].id
        };
      }
    }

    return {
      success: true,
      leitos: leitos.sort((a, b) => a.numero - b.numero)
    };
  } catch (error) {
    console.error("Erro ao listar leitos:", error);
    return {
      success: false,
      error: error.message,
      leitos: []
    };
  }
};

export const atualizarLeito = async (leitoId, dadosAtualizados) => {
  try {
    const leitoRef = doc(db, "leitos", leitoId);
    
    const dadosAtualizacao = {
      ...dadosAtualizados,
      atualizadoEm: new Date()
    };

    await updateDoc(leitoRef, dadosAtualizacao);

    return {
      success: true,
      message: "Leito atualizado com sucesso"
    };
  } catch (error) {
    console.error("Erro ao atualizar leito:", error);
    return {
      success: false,
      error: error.message
    };
  }
};

// ============ RELATÓRIOS E ESTATÍSTICAS ============

export const getEstatisticasHospital = async () => {
  try {
    const resultadoSecoes = await listarSecoes();
    if (!resultadoSecoes.success) {
      throw new Error("Erro ao buscar seções");
    }

    const estatisticas = {
      totalSecoes: resultadoSecoes.secoes.length,
      secoesAtivas: resultadoSecoes.secoes.filter(s => s.ativa).length,
      totalLeitos: 0,
      leitosOcupados: 0,
      leitosDisponiveis: 0,
      ocupacaoPorSecao: {}
    };

    // Calcular ocupação por seção
    for (const secao of resultadoSecoes.secoes) {
      if (secao.ativa) {
        const leitosResult = await listarLeitosPorSecao(secao.id);
        if (leitosResult.success) {
          const ocupados = leitosResult.leitos.filter(l => l.ocupado).length;
          const disponiveis = leitosResult.leitos.filter(l => !l.ocupado && l.ativo).length;
          
          estatisticas.totalLeitos += leitosResult.leitos.length;
          estatisticas.leitosOcupados += ocupados;
          estatisticas.leitosDisponiveis += disponiveis;
          
          estatisticas.ocupacaoPorSecao[secao.nome] = {
            total: leitosResult.leitos.length,
            ocupados: ocupados,
            disponiveis: disponiveis,
            percentualOcupacao: Math.round((ocupados / leitosResult.leitos.length) * 100)
          };
        }
      }
    }

    estatisticas.percentualOcupacaoGeral = 
      estatisticas.totalLeitos > 0 
        ? Math.round((estatisticas.leitosOcupados / estatisticas.totalLeitos) * 100)
        : 0;

    return {
      success: true,
      estatisticas: estatisticas
    };
  } catch (error) {
    console.error("Erro ao gerar estatísticas:", error);
    return {
      success: false,
      error: error.message
    };
  }
};

// ============ INICIALIZAÇÃO DO SISTEMA ============

export const inicializarSistemaHospital = async () => {
  try {
    console.log("Inicializando sistema hospitalar...");
    
    // Verificar se já existe configuração
    const configResult = await getConfiguracaoHospital();
    let configuracaoSalva = false;
    
    if (configResult.isDefault) {
      await salvarConfiguracaoHospital(CONFIGURACOES_PADRAO);
      configuracaoSalva = true;
    }

    // Verificar se já existem seções
    const secoesResult = await listarSecoes();
    let secoesInicializadas = false;

    if (secoesResult.isDefault) {
      console.log("Criando seções padrão...");
      for (const secaoPadrao of SECOES_PADRAO) {
        await criarSecao(secaoPadrao);
      }
      secoesInicializadas = true;
    }

    return {
      success: true,
      message: "Sistema hospitalar inicializado",
      acoes: {
        configuracaoSalva,
        secoesInicializadas
      }
    };
  } catch (error) {
    console.error("Erro ao inicializar sistema:", error);
    return {
      success: false,
      error: error.message
    };
  }
};
