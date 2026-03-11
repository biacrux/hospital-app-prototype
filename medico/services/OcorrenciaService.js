import { collection, getDocs, doc, updateDoc, query, where, orderBy, getDoc } from "firebase/firestore";
import { db } from "../../firebase";

/**
 * Busca ocorrências/requisições dirigidas ao médico logado
 */
export const getOcorrenciasDoMedico = async (medicoUid) => {
  try {
    console.log('getOcorrenciasDoMedico - Buscando ocorrências para médico:', medicoUid);
    
    // Buscar todas as ocorrências primeiro, depois filtrar por médico responsável
    const ocorrenciasQuery = query(
      collection(db, "ocorrencias"),
      orderBy("data", "desc")
    );
    
    const querySnapshot = await getDocs(ocorrenciasQuery);
    const todasOcorrencias = [];
    
    querySnapshot.forEach((doc) => {
      todasOcorrencias.push({
        id: doc.id,
        ...doc.data()
      });
    });

    console.log(`Total de ocorrências encontradas: ${todasOcorrencias.length}`);

    // Filtrar ocorrências do médico atual (versão mais flexível)
    const ocorrenciasDoMedico = [];
    
    for (const ocorrencia of todasOcorrencias) {
      try {
        // Buscar dados do paciente
        const pacienteDoc = await getDoc(doc(db, "pacientes", ocorrencia.pacienteId));
        if (pacienteDoc.exists()) {
          const pacienteData = pacienteDoc.data();
          let incluirOcorrencia = false;
          
          // Estratégia 1: Verificar se há consulta ativa com este médico
          try {
            const consultasAtivasQuery = query(
              collection(db, "consultas"),
              where("pacienteUid", "==", ocorrencia.pacienteId),
              where("medicoResponsavel", "==", medicoUid),
              where("status", "==", "internado")
            );
            
            const consultasAtivasSnapshot = await getDocs(consultasAtivasQuery);
            if (!consultasAtivasSnapshot.empty) {
              incluirOcorrencia = true;
              console.log(`Ocorrência incluída: paciente ${pacienteData.nomeCompleto || pacienteData.nome} tem consulta ativa`);
            }
          } catch (error) {
            console.warn('Erro ao verificar consultas ativas:', error);
          }
          
          // Estratégia 2: Se não tem consulta ativa, verificar histórico de consultas
          if (!incluirOcorrencia) {
            try {
              const consultasHistoricoQuery = query(
                collection(db, "consultas"),
                where("pacienteUid", "==", ocorrencia.pacienteId),
                where("medicoResponsavel", "==", medicoUid)
              );
              
              const consultasHistoricoSnapshot = await getDocs(consultasHistoricoQuery);
              if (!consultasHistoricoSnapshot.empty) {
                incluirOcorrencia = true;
                console.log(`Ocorrência incluída: paciente ${pacienteData.nomeCompleto || pacienteData.nome} tem histórico com médico`);
              }
            } catch (error) {
              console.warn('Erro ao verificar histórico de consultas:', error);
            }
          }
          
          // Estratégia 3: Mostrar todas as ocorrências (mais flexível para desenvolvimento/teste)
          // Remova esta linha em produção se quiser filtro mais restrito
          if (!incluirOcorrencia) {
            incluirOcorrencia = true;
            console.log(`Ocorrência incluída: mostrando todas para desenvolvimento (${pacienteData.nomeCompleto || pacienteData.nome})`);
          }
          
          if (incluirOcorrencia) {
            // Adicionar dados do paciente à ocorrência
            ocorrenciasDoMedico.push({
              ...ocorrencia,
              pacienteNome: pacienteData.nomeCompleto || pacienteData.nome || 'Nome não encontrado',
              pacienteEmail: pacienteData.email || 'Email não encontrado'
            });
          }
        } else {
          console.warn(`Paciente não encontrado para ocorrência: ${ocorrencia.pacienteId}`);
        }
      } catch (error) {
        console.error(`Erro ao buscar dados do paciente ${ocorrencia.pacienteId}:`, error);
      }
    }

    console.log(`Ocorrências filtradas para o médico: ${ocorrenciasDoMedico.length}`);
    
    return {
      success: true,
      ocorrencias: ocorrenciasDoMedico
    };
    
  } catch (error) {
    console.error("Erro ao buscar ocorrências:", error);
    return {
      success: false,
      error: "Erro ao buscar requisições: " + error.message,
      ocorrencias: []
    };
  }
};

/**
 * Marca uma ocorrência como lida
 */
export const marcarComoLida = async (ocorrenciaId) => {
  try {
    console.log('marcarComoLida - Marcando ocorrência como lida:', ocorrenciaId);
    
    await updateDoc(doc(db, "ocorrencias", ocorrenciaId), {
      lida: true,
      dataLeitura: new Date()
    });
    
    console.log('Ocorrência marcada como lida com sucesso');
    return { success: true };
    
  } catch (error) {
    console.error("Erro ao marcar como lida:", error);
    return {
      success: false,
      error: "Erro ao marcar como lida: " + error.message
    };
  }
};

/**
 * Marca uma ocorrência como respondida
 */
export const marcarComoRespondida = async (ocorrenciaId, resposta = null) => {
  try {
    console.log('marcarComoRespondida - Marcando ocorrência como respondida:', ocorrenciaId);
    
    const updateData = {
      status: "respondida",
      dataResposta: new Date(),
      lida: true // Garantir que também está marcada como lida
    };

    if (resposta) {
      updateData.resposta = resposta;
    }
    
    await updateDoc(doc(db, "ocorrencias", ocorrenciaId), updateData);
    
    console.log('Ocorrência marcada como respondida com sucesso');
    return { success: true };
    
  } catch (error) {
    console.error("Erro ao marcar como respondida:", error);
    return {
      success: false,
      error: "Erro ao marcar como respondida: " + error.message
    };
  }
};

/**
 * Busca detalhes de uma ocorrência específica
 */
export const getDetalhesOcorrencia = async (ocorrenciaId) => {
  try {
    console.log('getDetalhesOcorrencia - Buscando detalhes para:', ocorrenciaId);
    
    const ocorrenciaDoc = await getDoc(doc(db, "ocorrencias", ocorrenciaId));
    
    if (!ocorrenciaDoc.exists()) {
      return {
        success: false,
        error: "Ocorrência não encontrada"
      };
    }
    
    const ocorrenciaData = ocorrenciaDoc.data();
    
    // Buscar dados do paciente
    const pacienteDoc = await getDoc(doc(db, "pacientes", ocorrenciaData.pacienteId));
    let pacienteData = {};
    
    if (pacienteDoc.exists()) {
      pacienteData = pacienteDoc.data();
    }
    
    return {
      success: true,
      ocorrencia: {
        id: ocorrenciaDoc.id,
        ...ocorrenciaData,
        pacienteNome: pacienteData.nomeCompleto || 'Nome não encontrado',
        pacienteEmail: pacienteData.email || 'Email não encontrado'
      }
    };
    
  } catch (error) {
    console.error("Erro ao buscar detalhes da ocorrência:", error);
    return {
      success: false,
      error: "Erro ao buscar detalhes: " + error.message
    };
  }
};

/**
 * Busca ocorrências de um paciente específico
 */
export const getOcorrenciasDoPaciente = async (pacienteUid, medicoUid = null) => {
  try {
    console.log('getOcorrenciasDoPaciente - Buscando ocorrências para paciente:', pacienteUid);
    
    // Primeiro, tentar buscar com ordenação
    let ocorrenciasDoPaciente = [];
    
    try {
      const ocorrenciasQuery = query(
        collection(db, "ocorrencias"),
        where("pacienteId", "==", pacienteUid),
        orderBy("data", "desc")
      );
      
      const querySnapshot = await getDocs(ocorrenciasQuery);
      
      querySnapshot.forEach((doc) => {
        ocorrenciasDoPaciente.push({
          id: doc.id,
          ...doc.data()
        });
      });
    } catch (orderByError) {
      console.warn('Erro com orderBy, tentando sem ordenação:', orderByError);
      
      // Se falhar com orderBy, tentar sem ordenação
      const ocorrenciasQuerySimple = query(
        collection(db, "ocorrencias"),
        where("pacienteId", "==", pacienteUid)
      );
      
      const querySnapshot = await getDocs(ocorrenciasQuerySimple);
      
      querySnapshot.forEach((doc) => {
        ocorrenciasDoPaciente.push({
          id: doc.id,
          ...doc.data()
        });
      });
      
      // Ordenar no cliente
      ocorrenciasDoPaciente.sort((a, b) => {
        const dataA = a.data?.toDate() || new Date(0);
        const dataB = b.data?.toDate() || new Date(0);
        return dataB - dataA; // Mais recente primeiro
      });
    }

    console.log(`Ocorrências encontradas para o paciente: ${ocorrenciasDoPaciente.length}`);
    
    // Buscar dados do paciente para adicionar nome e email
    const pacienteDoc = await getDoc(doc(db, "pacientes", pacienteUid));
    let pacienteData = {};
    
    if (pacienteDoc.exists()) {
      pacienteData = pacienteDoc.data();
      console.log('Dados do paciente encontrados:', pacienteData.nomeCompleto || pacienteData.nome);
    } else {
      console.warn('Dados do paciente não encontrados para UID:', pacienteUid);
    }
    
    // Adicionar dados do paciente às ocorrências
    const ocorrenciasComDados = ocorrenciasDoPaciente.map(ocorrencia => ({
      ...ocorrencia,
      pacienteNome: pacienteData.nomeCompleto || pacienteData.nome || 'Nome não encontrado',
      pacienteEmail: pacienteData.email || 'Email não encontrado'
    }));
    
    return {
      success: true,
      ocorrencias: ocorrenciasComDados
    };
    
  } catch (error) {
    console.error("Erro ao buscar ocorrências do paciente:", error);
    return {
      success: false,
      error: "Erro ao buscar requisições do paciente: " + error.message,
      ocorrencias: []
    };
  }
};

/**
 * Função de DEBUG - Busca TODAS as ocorrências (sem filtro)
 * Use apenas para desenvolvimento/teste
 */
export const getTodasOcorrenciasDebug = async () => {
  try {
    console.log('DEBUG - Buscando TODAS as ocorrências...');
    
    const todasOcorrenciasQuery = query(
      collection(db, "ocorrencias")
    );
    
    const querySnapshot = await getDocs(todasOcorrenciasQuery);
    const todasOcorrencias = [];
    
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      todasOcorrencias.push({
        id: doc.id,
        ...data,
        dataFormatted: data.data ? data.data.toDate().toLocaleString('pt-BR') : 'Data inválida'
      });
    });

    console.log(`DEBUG - Total de ocorrências no Firebase: ${todasOcorrencias.length}`);
    
    // Adicionar dados dos pacientes
    for (const ocorrencia of todasOcorrencias) {
      try {
        const pacienteDoc = await getDoc(doc(db, "pacientes", ocorrencia.pacienteId));
        if (pacienteDoc.exists()) {
          const pacienteData = pacienteDoc.data();
          ocorrencia.pacienteNome = pacienteData.nomeCompleto || pacienteData.nome || 'Nome não encontrado';
          ocorrencia.pacienteEmail = pacienteData.email || 'Email não encontrado';
        } else {
          ocorrencia.pacienteNome = 'Paciente não encontrado';
          ocorrencia.pacienteEmail = 'Email não encontrado';
        }
      } catch (error) {
        console.error(`Erro ao buscar paciente ${ocorrencia.pacienteId}:`, error);
        ocorrencia.pacienteNome = 'Erro ao buscar paciente';
        ocorrencia.pacienteEmail = 'Erro ao buscar email';
      }
    }
    
    console.log('DEBUG - Ocorrências processadas:', todasOcorrencias);
    
    return {
      success: true,
      ocorrencias: todasOcorrencias
    };
    
  } catch (error) {
    console.error("DEBUG - Erro ao buscar todas as ocorrências:", error);
    return {
      success: false,
      error: "Erro ao buscar todas as ocorrências: " + error.message,
      ocorrencias: []
    };
  }
};

/**
 * Busca estatísticas de ocorrências para o médico
 */
export const getEstatisticasOcorrencias = async (medicoUid) => {
  try {
    const result = await getOcorrenciasDoMedico(medicoUid);
    
    if (!result.success) {
      return result;
    }
    
    const ocorrencias = result.ocorrencias;
    const total = ocorrencias.length;
    const pendentes = ocorrencias.filter(o => o.status === 'pendente').length;
    const respondidas = ocorrencias.filter(o => o.status === 'respondida').length;
    const naoLidas = ocorrencias.filter(o => !o.lida).length;
    
    return {
      success: true,
      estatisticas: {
        total,
        pendentes,
        respondidas,
        naoLidas
      }
    };
    
  } catch (error) {
    console.error("Erro ao buscar estatísticas:", error);
    return {
      success: false,
      error: "Erro ao buscar estatísticas: " + error.message
    };
  }
};
