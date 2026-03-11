import {
  collection,
  addDoc,
  getDocs,
  doc,
  getDoc,
  updateDoc,
  query,
  where,
  orderBy,
  limit,
  deleteDoc
} from "firebase/firestore";
import { db } from "../../firebase";
import { validarInternamentoPossivel } from "./LeitoService";

// ====== GERENCIAMENTO DE CONSULTAS/HISTÓRICO ======

/**
 * Validar entrada de um paciente (mover pré-entrada para consulta ativa)
 */
export const validarEntradaPaciente = async (preEntradaId, dadosValidacao) => {
  try {
    console.log('validarEntradaPaciente - Iniciando validação...');
    console.log('PreEntradaId recebido:', preEntradaId);
    console.log('DadosValidacao recebidos:', dadosValidacao);
    
    // 1. Buscar dados da pré-entrada
    console.log('Buscando pré-entrada no Firebase...');
    const preEntradaDoc = await getDoc(doc(db, "preEntradas", preEntradaId));
    
    if (!preEntradaDoc.exists()) {
      console.log('Pré-entrada não encontrada!');
      return {
        success: false,
        error: "Pré-entrada não encontrada"
      };
    }
    
    const preEntradaData = preEntradaDoc.data();
    console.log('Dados da pré-entrada encontrados:', preEntradaData);

    // 2. VERIFICAR DISPONIBILIDADE DO LEITO (se for internamento)
    const statusFinal = dadosValidacao.statusFinal || "ativo";
    const tipoFinal = dadosValidacao.tipo || "consulta";
    
    if (statusFinal === "internado" && dadosValidacao.secaoDefinitiva && dadosValidacao.leitoDefinitivo) {
      console.log('🔍 Verificando disponibilidade do leito antes da validação...');
      
      const validacaoLeito = await validarInternamentoPossivel(
        dadosValidacao.secaoDefinitiva, 
        dadosValidacao.leitoDefinitivo
      );
      
      console.log('Resultado da validação do leito:', validacaoLeito);
      
      if (!validacaoLeito.valido) {
        console.log('❌ Leito não disponível:', validacaoLeito.erro);
        
        let mensagemErro = validacaoLeito.erro;
        
        // Se há sugestões alternativas, incluir na mensagem
        if (validacaoLeito.tipo === 'leito_ocupado' && validacaoLeito.sugestoesAlternativas) {
          mensagemErro += `\n\nSugestões de leitos disponíveis:\n`;
          mensagemErro += `• ${validacaoLeito.sugestoesAlternativas.proximoLeito}\n`;
          if (validacaoLeito.sugestoesAlternativas.alternativas?.length > 0) {
            validacaoLeito.sugestoesAlternativas.alternativas.forEach(alt => {
              mensagemErro += `• ${alt}\n`;
            });
          }
          mensagemErro += `\nTotal disponíveis: ${validacaoLeito.sugestoesAlternativas.totalDisponiveis}`;
        }
        
        return {
          success: false,
          error: mensagemErro,
          tipo: validacaoLeito.tipo,
          sugestoes: validacaoLeito.sugestoesAlternativas
        };
      }
      
      console.log('✅ Leito disponível! Prosseguindo com a validação...');
    }
    
    // 3. Criar nova consulta ativa
    
    const novaConsulta = {
      ...preEntradaData,
      ...dadosValidacao,
      status: statusFinal,
      dataEntrada: new Date(),
      tipo: tipoFinal,
      preEntradaOriginalId: preEntradaId,
      historico: [{
        acao: statusFinal === "internado" ? "internamento_validado" : "entrada_validada",
        data: new Date(),
        observacoes: dadosValidacao.observacoesValidacao || `Entrada validada. Seção: ${dadosValidacao.secaoDefinitiva || preEntradaData.enfermaria}`
      }]
    };

    // Se for internamento, adicionar dados específicos
    if (statusFinal === "internado") {
      novaConsulta.dataInternamento = dadosValidacao.dataInternamento || new Date();
      novaConsulta.leitoAtual = dadosValidacao.leitoDefinitivo;
      novaConsulta.secaoAtual = dadosValidacao.secaoDefinitiva;
    }
    
    console.log('Criando consulta no Firebase...', novaConsulta);
    const consultaRef = await addDoc(collection(db, "consultas"), novaConsulta);
    console.log('Consulta criada com ID:', consultaRef.id);
    
    // 4. Atualizar status da pré-entrada
    const statusPreEntrada = statusFinal === "internado" ? "internado" : "validada";
    const updateData = {
      status: statusPreEntrada,
      dataValidacao: new Date(),
      consultaId: consultaRef.id
    };

    if (statusFinal === "internado") {
      updateData.dataInternamento = dadosValidacao.dataInternamento || new Date();
      updateData.leitoAtribuido = dadosValidacao.leitoDefinitivo;
      updateData.secaoAtribuida = dadosValidacao.secaoDefinitiva;
    }

    console.log('Atualizando pré-entrada com dados:', updateData);
    await updateDoc(doc(db, "preEntradas", preEntradaId), updateData);
    console.log('Pré-entrada atualizada com sucesso!');
    
    console.log('validarEntradaPaciente - Operação completa com sucesso!');
    return {
      success: true,
      consultaId: consultaRef.id,
      message: "Entrada validada com sucesso"
    };
    
  } catch (error) {
    console.error("validarEntradaPaciente - Erro completo:", error);
    console.error("Mensagem do erro:", error.message);
    console.error("Stack trace:", error.stack);
    return {
      success: false,
      error: "Erro ao validar entrada: " + error.message
    };
  }
};

/**
 * Buscar consultas ativas do médico (ativo + internado)
 */
export const getConsultasAtivasDoMedico = async (medicoId) => {
  try {
    // Buscar consultas ativas
    const ativasQuery = query(
      collection(db, "consultas"),
      where("medicoResponsavel", "==", medicoId),
      where("status", "==", "ativo")
    );
    
    // Buscar consultas internadas
    const internadasQuery = query(
      collection(db, "consultas"),
      where("medicoResponsavel", "==", medicoId),
      where("status", "==", "internado")
    );

    const [ativasSnapshot, internadasSnapshot] = await Promise.all([
      getDocs(ativasQuery),
      getDocs(internadasQuery)
    ]);
    
    const consultas = [];
    
    // Adicionar consultas ativas
    ativasSnapshot.forEach((doc) => {
      consultas.push({
        id: doc.id,
        ...doc.data()
      });
    });
    
    // Adicionar consultas internadas
    internadasSnapshot.forEach((doc) => {
      consultas.push({
        id: doc.id,
        ...doc.data()
      });
    });
    
    // Ordenar por data de entrada (mais recente primeiro)
    consultas.sort((a, b) => {
      const dataA = a.dataEntrada?.toDate() || new Date(0);
      const dataB = b.dataEntrada?.toDate() || new Date(0);
      return dataB - dataA;
    });
    
    return {
      success: true,
      consultas
    };
    
  } catch (error) {
    console.error("Erro ao buscar consultas ativas:", error);
    return {
      success: false,
      error: error.message,
      consultas: []
    };
  }
};

/**
 * Buscar apenas pacientes internados do médico
 */
export const getPacientesInternadosDoMedico = async (medicoId) => {
  try {
    const internadasQuery = query(
      collection(db, "consultas"),
      where("medicoResponsavel", "==", medicoId),
      where("status", "==", "internado")
    );
    
    const querySnapshot = await getDocs(internadasQuery);
    const internados = [];
    
    querySnapshot.forEach((doc) => {
      internados.push({
        id: doc.id,
        ...doc.data()
      });
    });
    
    // Ordenar por data de internamento (mais recente primeiro)
    internados.sort((a, b) => {
      const dataA = a.dataInternamento?.toDate() || a.dataEntrada?.toDate() || new Date(0);
      const dataB = b.dataInternamento?.toDate() || b.dataEntrada?.toDate() || new Date(0);
      return dataB - dataA;
    });
    
    return {
      success: true,
      internados
    };
    
  } catch (error) {
    console.error("Erro ao buscar pacientes internados:", error);
    return {
      success: false,
      error: error.message,
      internados: []
    };
  }
};


/**
 * Adicionar entrada ao histórico de uma consulta
 */
export const adicionarEntradaHistorico = async (consultaId, entradaHistorico) => {
  try {
    const consultaDoc = await getDoc(doc(db, "consultas", consultaId));
    
    if (!consultaDoc.exists()) {
      return {
        success: false,
        error: "Consulta não encontrada"
      };
    }
    
    const consultaData = consultaDoc.data();
    const historicoAtual = consultaData.historico || [];
    
    // Adicionar nova entrada ao histórico
    const novaEntrada = {
      ...entradaHistorico,
      data: new Date()
    };
    
    await updateDoc(doc(db, "consultas", consultaId), {
      historico: [...historicoAtual, novaEntrada]
    });
    
    return {
      success: true,
      message: "Entrada adicionada ao histórico"
    };
    
  } catch (error) {
    console.error("Erro ao adicionar entrada ao histórico:", error);
    return {
      success: false,
      error: error.message
    };
  }
};

/**
 * Finalizar consulta (mover para histórico)
 */
export const finalizarConsulta = async (consultaId, dadosFinalizacao) => {
  try {
    const consultaDoc = await getDoc(doc(db, "consultas", consultaId));
    
    if (!consultaDoc.exists()) {
      return {
        success: false,
        error: "Consulta não encontrada"
      };
    }
    
    // Adicionar entrada de finalização ao histórico
    await adicionarEntradaHistorico(consultaId, {
      acao: "consulta_finalizada",
      observacoes: dadosFinalizacao.observacoes || "Consulta finalizada",
      resultados: dadosFinalizacao.resultados
    });
    
    // Atualizar status da consulta
    await updateDoc(doc(db, "consultas", consultaId), {
      status: "finalizada",
      dataFinalizacao: new Date(),
      resultadoFinal: dadosFinalizacao.resultados,
      observacoesFinal: dadosFinalizacao.observacoes
    });
    
    return {
      success: true,
      message: "Consulta finalizada com sucesso"
    };
    
  } catch (error) {
    console.error("Erro ao finalizar consulta:", error);
    return {
      success: false,
      error: error.message
    };
  }
};

/**
 * Buscar estatísticas do médico
 */
export const getEstatisticasMedico = async (medicoId) => {
  try {
    // Consultas ativas
    const ativasQuery = query(
      collection(db, "consultas"),
      where("medicoResponsavel", "==", medicoId),
      where("status", "==", "ativo")
    );
    const ativasSnapshot = await getDocs(ativasQuery);

    // Pacientes internados
    const internadosQuery = query(
      collection(db, "consultas"),
      where("medicoResponsavel", "==", medicoId),
      where("status", "==", "internado")
    );
    const internadosSnapshot = await getDocs(internadosQuery);
    
    // Consultas finalizadas este mês
    const inicioMes = new Date();
    inicioMes.setDate(1);
    inicioMes.setHours(0, 0, 0, 0);
    
    const finalizadasQuery = query(
      collection(db, "consultas"),
      where("medicoResponsavel", "==", medicoId),
      where("status", "==", "finalizada"),
      where("dataFinalizacao", ">=", inicioMes)
    );
    const finalizadasSnapshot = await getDocs(finalizadasQuery);
    
    // Pré-entradas pendentes
    const preEntradasQuery = query(
      collection(db, "preEntradas"),
      where("medicoResponsavel", "==", medicoId),
      where("status", "==", "aguardando")
    );
    const preEntradasSnapshot = await getDocs(preEntradasQuery);
    
    return {
      success: true,
      estatisticas: {
        consultasAtivas: ativasSnapshot.size,
        pacientesInternados: internadosSnapshot.size,
        consultasFinalizadasMes: finalizadasSnapshot.size,
        preEntradasPendentes: preEntradasSnapshot.size,
        totalAtivos: ativasSnapshot.size + internadosSnapshot.size
      }
    };
    
  } catch (error) {
    console.error("Erro ao buscar estatísticas:", error);
    return {
      success: false,
      error: error.message,
      estatisticas: {
        consultasAtivas: 0,
        pacientesInternados: 0,
        consultasFinalizadasMes: 0,
        preEntradasPendentes: 0,
        totalAtivos: 0
      }
    };
  }
};

// Nova função: Dar alta médica para um paciente
export const darAltaMedica = async (consultaId, dadosAlta) => {
  try {
    console.log('=== SERVIÇO darAltaMedica CHAMADO ===');
    console.log('Iniciando alta médica para consulta:', consultaId);
    console.log('Dados da alta recebidos:', dadosAlta);
    console.log('Tipo do consultaId:', typeof consultaId);
    console.log('ConsultaId é válido:', !!consultaId);
    
    // Validar dados essenciais
    if (!consultaId) {
      return { success: false, error: "ID da consulta é obrigatório" };
    }
    
    console.log('Verificação de campos undefined:');
    console.log('- dadosAlta.medicoUid:', dadosAlta.medicoUid, typeof dadosAlta.medicoUid);
    console.log('- dadosAlta.observacoes:', dadosAlta.observacoes ? 'definido' : 'undefined');
    console.log('- dadosAlta.motivo:', dadosAlta.motivo ? 'definido' : 'undefined');

    // Buscar a consulta atual
    const consultaRef = doc(db, "consultas", consultaId);
    const consultaSnap = await getDoc(consultaRef);
    
    if (!consultaSnap.exists()) {
      return { success: false, error: "Consulta não encontrada" };
    }

    const consultaData = consultaSnap.data();
    console.log('Dados da consulta atual:', consultaData);

    // Preparar dados da alta
    const agora = new Date();
    const novaEntradaHistorico = {
      acao: "alta_medica",
      data: agora,
      observacoes: dadosAlta.observacoes || `Alta médica concedida. Motivo: ${dadosAlta.motivo || 'Alta médica'}`
    };

    // Adicionar nova entrada ao histórico existente
    const historicoAtualizado = [...(consultaData.historico || []), novaEntradaHistorico];

    // Dados para atualizar a consulta - remover campos undefined
    const updateData = {
      status: "alta",
      dataAlta: agora,
      dataFinalizacao: agora,
      motivoAlta: dadosAlta.motivo || "Alta médica",
      historico: historicoAtualizado,
      leitoLiberado: agora // Marca quando o leito foi liberado
    };

    // Adicionar apenas campos que não são undefined
    if (dadosAlta.observacoes) {
      updateData.observacoesAlta = dadosAlta.observacoes;
    }
    
    if (dadosAlta.medicoUid) {
      updateData.medicoAlta = dadosAlta.medicoUid;
    }

    console.log('Dados preparados para updateDoc (sem undefined):', updateData);

    console.log('Atualizando consulta com dados:', updateData);

    // Atualizar documento da consulta
    await updateDoc(consultaRef, updateData);

    console.log('Alta médica processada com sucesso');

    return { 
      success: true, 
      message: "Alta médica processada com sucesso",
      consultaId: consultaId,
      dataAlta: agora
    };

  } catch (error) {
    console.error("Erro ao dar alta médica:", error);
    return { 
      success: false, 
      error: "Erro ao processar alta médica: " + error.message 
    };
  }
};

// Nova função: Adicionar entrada ao histórico de uma consulta
export const adicionarConsultaAoHistorico = async (consultaId, novaEntrada) => {
  try {
    console.log('Adicionando entrada ao histórico da consulta:', consultaId);
    console.log('Nova entrada:', novaEntrada);

    // Buscar a consulta atual
    const consultaRef = doc(db, "consultas", consultaId);
    const consultaSnap = await getDoc(consultaRef);
    
    if (!consultaSnap.exists()) {
      return { success: false, error: "Consulta não encontrada" };
    }

    const consultaData = consultaSnap.data();
    console.log('Dados atuais da consulta:', consultaData);

    // Preparar entrada para o histórico
    const entradaCompleta = {
      data: new Date(),
      acao: "acompanhamento_medico",
      medico: novaEntrada.medico,
      medicoUid: novaEntrada.medicoUid,
      observacoes: novaEntrada.observacoes,
      tipo: novaEntrada.tipo || "acompanhamento",
      diagnostico: novaEntrada.diagnostico,
      tratamento: novaEntrada.tratamento,
      medicamento: novaEntrada.medicamento,
      proximaConsulta: novaEntrada.proximaConsulta
    };

    // Adicionar ao histórico existente
    const historicoAtualizado = [...(consultaData.historico || []), entradaCompleta];

    // Atualizar documento
    await updateDoc(consultaRef, {
      historico: historicoAtualizado,
      ultimaAtualizacao: new Date(),
      ultimoAcompanhamento: new Date()
    });

    console.log('Entrada adicionada ao histórico com sucesso');

    return {
      success: true,
      message: "Entrada adicionada ao histórico",
      entradaId: historicoAtualizado.length - 1
    };

  } catch (error) {
    console.error("Erro ao adicionar entrada ao histórico:", error);
    return {
      success: false,
      error: "Erro ao adicionar entrada: " + error.message
    };
  }
};

// Nova função: Buscar histórico completo do paciente
export const getHistoricoPacienteCompleto = async (pacienteUid) => {
  try {
    console.log('Buscando histórico completo para paciente:', pacienteUid);
    
    // Buscar todas as consultas/internações do paciente na coleção "consultas"
    const consultasQuery = query(
      collection(db, "consultas"),
      where("pacienteUid", "==", pacienteUid)
      // Removemos orderBy para evitar erro de índice, faremos ordenação no cliente
    );
    
    const consultasSnapshot = await getDocs(consultasQuery);
    const consultas = [];
    
    consultasSnapshot.forEach((doc) => {
      const data = doc.data();
      console.log('Consulta encontrada:', doc.id, data);
      
      consultas.push({
        id: doc.id,
        ...data,
        // Garantir que temos as datas como objetos manipuláveis
        dataEntrada: data.dataEntrada,
        dataInternamento: data.dataInternamento,
        dataValidacao: data.dataValidacao,
        dataFinalizacao: data.dataFinalizacao,
        criadoEm: data.criadoEm,
      });
    });
    
    // Ordenar no cliente por data de entrada (mais recente primeiro)
    consultas.sort((a, b) => {
      const dataA = a.dataEntrada?.toDate() || new Date(0);
      const dataB = b.dataEntrada?.toDate() || new Date(0);
      return dataB - dataA; // Mais recente primeiro
    });
    
    console.log(`${consultas.length} consultas encontradas para o paciente`);
    
    return {
      success: true,
      historico: consultas
    };
    
  } catch (error) {
    console.error("Erro ao buscar histórico do paciente:", error);
    return {
      success: false,
      error: error.message,
      historico: []
    };
  }
};
