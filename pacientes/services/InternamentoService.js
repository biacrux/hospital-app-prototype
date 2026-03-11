import {
  collection,
  getDocs,
  doc,
  getDoc,
  query,
  where,
} from "firebase/firestore";
import { db } from "../../firebase";

// VERIFICAR SE PACIENTE ESTÁ INTERNADO
export const verificarStatusInternamento = async (pacienteUid) => {
  try {
    console.log('Verificando status de internamento para paciente:', pacienteUid);

    if (!pacienteUid) {
      return {
        internado: false,
        error: 'UID do paciente não fornecido'
      };
    }

    // Buscar consulta ativa com status "internado"
    const consultaQuery = query(
      collection(db, "consultas"),
      where("pacienteUid", "==", pacienteUid),
      where("status", "==", "internado")
    );

    const querySnapshot = await getDocs(consultaQuery);
    
    if (querySnapshot.empty) {
      console.log('Paciente não está internado');
      return {
        internado: false,
        message: 'Paciente não está atualmente internado'
      };
    }

    // Pegar os dados da primeira consulta ativa (deve ser única)
    const consultaDoc = querySnapshot.docs[0];
    const consultaData = consultaDoc.data();

    console.log('Paciente está internado. Dados da consulta:', consultaData);

    return {
      internado: true,
      consultaId: consultaDoc.id,
      dadosInternamento: {
        dataInternamento: consultaData.dataInternamento,
        leitoAtual: consultaData.leitoAtual,
        secaoAtual: consultaData.secaoAtual,
        medicoResponsavel: consultaData.medicoResponsavel,
        nomeCompleto: consultaData.nomeCompleto,
        observacoes: consultaData.observacoes
      }
    };

  } catch (error) {
    console.error('Erro ao verificar status de internamento:', error);
    return {
      internado: false,
      error: 'Erro ao verificar status de internamento: ' + error.message
    };
  }
};

// BUSCAR DADOS COMPLETOS DO INTERNAMENTO
export const getDadosInternamento = async (pacienteUid) => {
  try {
    console.log('Buscando dados completos de internamento para:', pacienteUid);

    const statusVerificacao = await verificarStatusInternamento(pacienteUid);
    
    if (!statusVerificacao.internado) {
      return {
        success: false,
        error: statusVerificacao.error || statusVerificacao.message
      };
    }

    // Buscar dados do médico responsável
    let dadosMedico = null;
    if (statusVerificacao.dadosInternamento.medicoResponsavel) {
      try {
        const medicoDoc = await getDoc(doc(db, "medicos", statusVerificacao.dadosInternamento.medicoResponsavel));
        if (medicoDoc.exists()) {
          dadosMedico = {
            nome: medicoDoc.data().nome,
            especialidade: medicoDoc.data().especialidade,
            crm: medicoDoc.data().crm
          };
        }
      } catch (error) {
        console.warn('Erro ao buscar dados do médico:', error);
      }
    }

    return {
      success: true,
      internado: true,
      consultaId: statusVerificacao.consultaId,
      dadosInternamento: statusVerificacao.dadosInternamento,
      medicoResponsavel: dadosMedico
    };

  } catch (error) {
    console.error('Erro ao buscar dados de internamento:', error);
    return {
      success: false,
      error: 'Erro ao buscar dados de internamento: ' + error.message
    };
  }
};

// HOOK PERSONALIZADO PARA VERIFICAR ACESSO A FUNCIONALIDADES
export const verificarAcessoFuncionalidade = async (pacienteUid, funcionalidade = 'geral') => {
  try {
    console.log(`Verificando acesso à funcionalidade "${funcionalidade}" para paciente:`, pacienteUid);

    const statusInternamento = await verificarStatusInternamento(pacienteUid);

    if (!statusInternamento.internado) {
      return {
        permitido: false,
        motivo: 'Acesso negado: Paciente não está internado',
        message: 'Esta funcionalidade está disponível apenas para pacientes internados.',
        codigoRestricao: 'NAO_INTERNADO'
      };
    }

    // Aqui podem ser adicionadas verificações específicas por funcionalidade
    switch (funcionalidade) {
      case 'mensagens':
        return {
          permitido: true,
          message: 'Acesso liberado para envio de mensagens',
          dadosInternamento: statusInternamento.dadosInternamento
        };

      case 'pedidos':
      case 'ocorrencias':
        return {
          permitido: true,
          message: 'Acesso liberado para criação de pedidos/ocorrências',
          dadosInternamento: statusInternamento.dadosInternamento
        };

      case 'historico':
        return {
          permitido: true,
          message: 'Acesso liberado para visualização do histórico',
          dadosInternamento: statusInternamento.dadosInternamento
        };

      default:
        return {
          permitido: true,
          message: 'Acesso liberado para funcionalidade geral',
          dadosInternamento: statusInternamento.dadosInternamento
        };
    }

  } catch (error) {
    console.error('Erro ao verificar acesso à funcionalidade:', error);
    return {
      permitido: false,
      motivo: 'Erro interno do sistema',
      message: 'Ocorreu um erro ao verificar permissões. Tente novamente.',
      error: error.message
    };
  }
};

// COMPONENTE DE PROTEÇÃO - VERIFICA ACESSO E MOSTRA MENSAGEM SE NEGADO
export const ProtecaoInternamento = {
  // Função para usar em screens
  verificarEExibirAlerta: async (pacienteUid, funcionalidade, navigation = null) => {
    const acesso = await verificarAcessoFuncionalidade(pacienteUid, funcionalidade);
    
    if (!acesso.permitido) {
      // Usar alert nativo da web para compatibilidade
      if (typeof alert !== 'undefined') {
        alert(acesso.message || acesso.motivo);
      } else {
        console.warn('Sistema de alerta não disponível');
      }

      // Opcional: redirecionar para tela de informações
      if (navigation && navigation.navigate) {
        navigation.navigate('StatusInternamento');
      }

      return false;
    }

    return true;
  },

  // Função para verificar silenciosamente (para uso em componentes)
  verificarSilencioso: async (pacienteUid, funcionalidade) => {
    const acesso = await verificarAcessoFuncionalidade(pacienteUid, funcionalidade);
    return acesso.permitido;
  }
};

// BUSCAR HISTÓRICO DE INTERNAMENTOS DO PACIENTE
export const getHistoricoInternamentos = async (pacienteUid) => {
  try {
    console.log('Buscando histórico de internamentos para:', pacienteUid);

    const consultasQuery = query(
      collection(db, "consultas"),
      where("pacienteUid", "==", pacienteUid)
    );

    const querySnapshot = await getDocs(consultasQuery);
    const historico = [];

    querySnapshot.forEach((doc) => {
      const consultaData = doc.data();
      historico.push({
        id: doc.id,
        ...consultaData,
        // Garantir que datas sejam convertidas
        dataEntrada: consultaData.dataEntrada?.toDate ? consultaData.dataEntrada.toDate() : consultaData.dataEntrada,
        dataInternamento: consultaData.dataInternamento?.toDate ? consultaData.dataInternamento.toDate() : consultaData.dataInternamento,
        dataAlta: consultaData.dataAlta?.toDate ? consultaData.dataAlta.toDate() : consultaData.dataAlta
      });
    });

    // Ordenar por data mais recente primeiro
    historico.sort((a, b) => {
      const dataA = a.dataInternamento || a.dataEntrada || new Date(0);
      const dataB = b.dataInternamento || b.dataEntrada || new Date(0);
      return dataB - dataA;
    });

    console.log(`Encontrados ${historico.length} registros de internamento`);

    return {
      success: true,
      historico: historico,
      internamentoAtual: historico.find(h => h.status === 'internado') || null
    };

  } catch (error) {
    console.error('Erro ao buscar histórico de internamentos:', error);
    return {
      success: false,
      error: 'Erro ao buscar histórico de internamentos: ' + error.message,
      historico: []
    };
  }
};



