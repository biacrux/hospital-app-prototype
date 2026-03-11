import {
  collection,
  addDoc,
  getDocs,
  doc,
  getDoc,
  updateDoc,
  query,
  where,
  orderBy
} from "firebase/firestore";
import { db } from "../../firebase";

/**
 * ====== SISTEMA DE PEDIDOS DE PACIENTES ======
 * 
 * Este serviço gerencia os pedidos feitos pelos pacientes
 * durante seu internamento, permitindo que a equipe médica
 * visualize e responda aos pedidos.
 */

// CRIAR NOVO PEDIDO DO PACIENTE
export const criarPedidoPaciente = async (dadosPedido) => {
  try {
    console.log('Criando novo pedido do paciente...');
    console.log('Dados do pedido:', dadosPedido);
    
    const novoPedido = {
      pacienteUid: dadosPedido.pacienteUid,
      internamentoId: dadosPedido.internamentoId, // ID da consulta/internamento
      tipoPedido: dadosPedido.tipoPedido, // 'alimentacao', 'medicamento', 'conforto', 'outro'
      titulo: dadosPedido.titulo,
      descricao: dadosPedido.descricao,
      prioridade: dadosPedido.prioridade || 'normal', // 'baixa', 'normal', 'alta', 'urgente'
      status: 'pendente', // 'pendente', 'em_andamento', 'atendido', 'rejeitado'
      dataCriacao: new Date(),
      dataAtualizacao: new Date(),
      // Dados do contexto
      leitoAtual: dadosPedido.leitoAtual,
      secaoAtual: dadosPedido.secaoAtual,
      medicoResponsavel: dadosPedido.medicoResponsavel,
      // Dados do paciente
      nomePaciente: dadosPedido.nomePaciente,
      emailPaciente: dadosPedido.emailPaciente,
      // Controle
      lido: false,
      respondido: false,
      dataLeitura: null,
      dataResposta: null,
      respostaTexto: null,
      respondidoPor: null
    };
    
    const pedidoRef = await addDoc(collection(db, "pedidos"), novoPedido);
    console.log('Pedido criado com ID:', pedidoRef.id);
    
    return {
      success: true,
      pedidoId: pedidoRef.id,
      message: "Pedido criado com sucesso"
    };
    
  } catch (error) {
    console.error("Erro ao criar pedido:", error);
    return {
      success: false,
      error: "Erro ao criar pedido: " + error.message
    };
  }
};

// BUSCAR PEDIDOS DE UM PACIENTE ESPECÍFICO
export const getPedidosDoPaciente = async (pacienteUid) => {
  try {
    console.log('Buscando pedidos do paciente:', pacienteUid);
    
    const pedidosQuery = query(
      collection(db, "pedidos"),
      where("pacienteUid", "==", pacienteUid)
    );
    
    const querySnapshot = await getDocs(pedidosQuery);
    const pedidos = [];
    
    querySnapshot.forEach((doc) => {
      pedidos.push({
        id: doc.id,
        ...doc.data()
      });
    });
    
    // Ordenar por data (mais recente primeiro)
    pedidos.sort((a, b) => {
      const dataA = a.dataCriacao?.toDate() || new Date(0);
      const dataB = b.dataCriacao?.toDate() || new Date(0);
      return dataB - dataA;
    });
    
    console.log(`${pedidos.length} pedidos encontrados para o paciente`);
    
    return {
      success: true,
      pedidos: pedidos
    };
    
  } catch (error) {
    console.error("Erro ao buscar pedidos do paciente:", error);
    return {
      success: false,
      error: error.message,
      pedidos: []
    };
  }
};

// BUSCAR PEDIDOS PARA O MÉDICO (TODOS OS PACIENTES DELE)
export const getPedidosDoMedico = async (medicoUid) => {
  try {
    console.log('Buscando pedidos do médico:', medicoUid);
    
    const pedidosQuery = query(
      collection(db, "pedidos"),
      where("medicoResponsavel", "==", medicoUid)
    );
    
    const querySnapshot = await getDocs(pedidosQuery);
    const pedidos = [];
    
    querySnapshot.forEach((doc) => {
      pedidos.push({
        id: doc.id,
        ...doc.data()
      });
    });
    
    // Ordenar por data (mais recente primeiro)
    pedidos.sort((a, b) => {
      const dataA = a.dataCriacao?.toDate() || new Date(0);
      const dataB = b.dataCriacao?.toDate() || new Date(0);
      return dataB - dataA;
    });
    
    console.log(`${pedidos.length} pedidos encontrados para o médico`);
    
    return {
      success: true,
      pedidos: pedidos
    };
    
  } catch (error) {
    console.error("Erro ao buscar pedidos do médico:", error);
    return {
      success: false,
      error: error.message,
      pedidos: []
    };
  }
};

// MARCAR PEDIDO COMO LIDO
export const marcarPedidoComoLido = async (pedidoId) => {
  try {
    console.log('Marcando pedido como lido:', pedidoId);
    
    await updateDoc(doc(db, "pedidos", pedidoId), {
      lido: true,
      dataLeitura: new Date(),
      dataAtualizacao: new Date()
    });
    
    return {
      success: true,
      message: "Pedido marcado como lido"
    };
    
  } catch (error) {
    console.error("Erro ao marcar pedido como lido:", error);
    return {
      success: false,
      error: error.message
    };
  }
};

// ATUALIZAR STATUS DO PEDIDO
export const atualizarStatusPedido = async (pedidoId, novoStatus, observacoes = null) => {
  try {
    console.log('Atualizando status do pedido:', pedidoId, 'para:', novoStatus);
    
    const updateData = {
      status: novoStatus,
      dataAtualizacao: new Date()
    };
    
    if (observacoes) {
      updateData.observacoes = observacoes;
    }
    
    // Se está sendo atendido, marcar data de resposta
    if (novoStatus === 'atendido' || novoStatus === 'rejeitado') {
      updateData.respondido = true;
      updateData.dataResposta = new Date();
    }
    
    await updateDoc(doc(db, "pedidos", pedidoId), updateData);
    
    return {
      success: true,
      message: "Status do pedido atualizado"
    };
    
  } catch (error) {
    console.error("Erro ao atualizar status do pedido:", error);
    return {
      success: false,
      error: error.message
    };
  }
};

// RESPONDER AO PEDIDO
export const responderPedido = async (pedidoId, resposta, respondidoPor, novoStatus = 'atendido') => {
  try {
    console.log('Respondendo ao pedido:', pedidoId);
    
    await updateDoc(doc(db, "pedidos", pedidoId), {
      respondido: true,
      respostaTexto: resposta,
      respondidoPor: respondidoPor,
      dataResposta: new Date(),
      dataAtualizacao: new Date(),
      status: novoStatus,
      lido: true // Automaticamente marca como lido quando responde
    });
    
    return {
      success: true,
      message: "Resposta enviada com sucesso"
    };
    
  } catch (error) {
    console.error("Erro ao responder pedido:", error);
    return {
      success: false,
      error: error.message
    };
  }
};

// BUSCAR DETALHES DE UM PEDIDO ESPECÍFICO
export const getDetalhesPedido = async (pedidoId) => {
  try {
    console.log('Buscando detalhes do pedido:', pedidoId);
    
    const pedidoDoc = await getDoc(doc(db, "pedidos", pedidoId));
    
    if (!pedidoDoc.exists()) {
      return {
        success: false,
        error: "Pedido não encontrado"
      };
    }
    
    const pedidoData = pedidoDoc.data();
    
    return {
      success: true,
      pedido: {
        id: pedidoDoc.id,
        ...pedidoData
      }
    };
    
  } catch (error) {
    console.error("Erro ao buscar detalhes do pedido:", error);
    return {
      success: false,
      error: error.message
    };
  }
};

// OBTER ESTATÍSTICAS DE PEDIDOS PARA O MÉDICO
export const getEstatisticasPedidosMedico = async (medicoUid) => {
  try {
    console.log('Obtendo estatísticas de pedidos para médico:', medicoUid);
    
    const resultado = await getPedidosDoMedico(medicoUid);
    
    if (!resultado.success) {
      return resultado;
    }
    
    const pedidos = resultado.pedidos;
    
    const estatisticas = {
      total: pedidos.length,
      pendentes: pedidos.filter(p => p.status === 'pendente').length,
      emAndamento: pedidos.filter(p => p.status === 'em_andamento').length,
      atendidos: pedidos.filter(p => p.status === 'atendido').length,
      rejeitados: pedidos.filter(p => p.status === 'rejeitado').length,
      naoLidos: pedidos.filter(p => !p.lido).length,
      urgentes: pedidos.filter(p => p.prioridade === 'urgente').length,
      alta: pedidos.filter(p => p.prioridade === 'alta').length
    };
    
    return {
      success: true,
      estatisticas: estatisticas
    };
    
  } catch (error) {
    console.error("Erro ao obter estatísticas:", error);
    return {
      success: false,
      error: error.message
    };
  }
};

export default {
  criarPedidoPaciente,
  getPedidosDoPaciente,
  getPedidosDoMedico,
  marcarPedidoComoLido,
  atualizarStatusPedido,
  responderPedido,
  getDetalhesPedido,
  getEstatisticasPedidosMedico
};



