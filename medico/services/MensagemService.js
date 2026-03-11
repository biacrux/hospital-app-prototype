import { collection, getDocs, doc, updateDoc, query, where, orderBy, getDoc, addDoc } from "firebase/firestore";
import { db } from "../../firebase";

/**
 * Busca mensagens dirigidas ao médico logado
 */
export const getMensagensDoMedico = async (medicoUid) => {
  try {
    console.log('getMensagensDoMedico - Buscando mensagens para médico:', medicoUid);
    
    // Buscar mensagens onde o médico é destinatário ou remetente
    console.log('Fazendo queries para buscar mensagens recebidas e enviadas...');
    const mensagensRecebidasQuery = query(
      collection(db, "mensagemDireta"),
      where("destinatarioUid", "==", medicoUid)
    );
    
    const mensagensEnviadasQuery = query(
      collection(db, "mensagemDireta"),
      where("remetenteUid", "==", medicoUid)
    );
    
    // Executar ambas as queries
    console.log('Executando queries no Firebase...');
    const [querySnapshotRecebidas, querySnapshotEnviadas] = await Promise.all([
      getDocs(mensagensRecebidasQuery),
      getDocs(mensagensEnviadasQuery)
    ]);
    
    console.log(`Query recebidas retornou: ${querySnapshotRecebidas.size} documentos`);
    console.log(`Query enviadas retornou: ${querySnapshotEnviadas.size} documentos`);
    
    const mensagens = [];
    
    // Processar mensagens recebidas
    console.log('Processando mensagens recebidas...');
    querySnapshotRecebidas.forEach((doc) => {
      const data = doc.data();
      console.log(`Mensagem recebida ${doc.id}:`, {
        destinatarioUid: data.destinatarioUid,
        remetenteUid: data.remetenteUid,
        pacienteUid: data.pacienteUid,
        remetente: data.remetente,
        mensagem: data.mensagem?.substring(0, 30) + '...'
      });
      
      mensagens.push({
        id: doc.id,
        ...data
      });
    });
    
    // Processar mensagens enviadas
    console.log('Processando mensagens enviadas...');
    querySnapshotEnviadas.forEach((doc) => {
      const data = doc.data();
      console.log(`Mensagem enviada ${doc.id}:`, {
        destinatarioUid: data.destinatarioUid,
        remetenteUid: data.remetenteUid,
        pacienteUid: data.pacienteUid,
        remetente: data.remetente,
        mensagem: data.mensagem?.substring(0, 30) + '...'
      });
      
      mensagens.push({
        id: doc.id,
        ...data
      });
    });
    
    // Remover duplicatas (caso existam)
    const mensagensUnicas = mensagens.filter((mensagem, index, self) => 
      self.findIndex(m => m.id === mensagem.id) === index
    );

    console.log(`Total de mensagens encontradas: ${mensagensUnicas.length}`);
    console.log(`Total após remoção de duplicatas: ${mensagensUnicas.length}`);

    // Ordenar no cliente se não foi possível ordenar no Firebase
    mensagensUnicas.sort((a, b) => {
      const dataA = a.data?.toDate() || new Date(0);
      const dataB = b.data?.toDate() || new Date(0);
      return dataB - dataA; // Mais recente primeiro
    });

    // Buscar dados dos pacientes e identificar remetentes para cada mensagem
    const mensagensComDados = [];
    
    for (const mensagem of mensagensUnicas) {
      try {
        const pacienteDoc = await getDoc(doc(db, "pacientes", mensagem.pacienteUid));
        let pacienteData = {};
        
        if (pacienteDoc.exists()) {
          pacienteData = pacienteDoc.data();
        } else {
          console.warn(`Paciente não encontrado: ${mensagem.pacienteUid}`);
        }
        
        // Identificar o remetente corretamente
        let remetenteIdentificado = mensagem.remetente;
        let remetenteUidIdentificado = mensagem.remetenteUid;
        let destinatarioUidIdentificado = mensagem.destinatarioUid;
        
        // Se não tem campo remetente (mensagens antigas), determinar baseado na lógica
        if (!remetenteIdentificado) {
          // Se a mensagem tem o médico como destinatário, então foi enviada pelo paciente
          if (mensagem.destinatarioUid === medicoUid) {
            remetenteIdentificado = "paciente";
            remetenteUidIdentificado = mensagem.pacienteUid;
            destinatarioUidIdentificado = mensagem.destinatarioUid;
          } else {
            // Caso contrário, assumir que foi enviada pelo médico
            remetenteIdentificado = "medico";
            remetenteUidIdentificado = mensagem.remetenteUid;
            destinatarioUidIdentificado = mensagem.destinatarioUid;
          }
        }
        
        mensagensComDados.push({
          ...mensagem,
          pacienteNome: pacienteData.nomeCompleto || pacienteData.nome || 'Nome não encontrado',
          pacienteEmail: pacienteData.email || 'Email não encontrado',
          // Campos padronizados para identificação
          remetente: remetenteIdentificado,
          remetenteUid: remetenteUidIdentificado,
          destinatarioUid: destinatarioUidIdentificado
        });
        
      } catch (error) {
        console.error(`Erro ao buscar paciente ${mensagem.pacienteUid}:`, error);
        mensagensComDados.push({
          ...mensagem,
          pacienteNome: 'Erro ao carregar nome',
          pacienteEmail: 'Erro ao carregar email',
          remetente: mensagem.remetente || 'indefinido'
        });
      }
    }

    console.log(`Mensagens processadas: ${mensagensComDados.length}`);
    
    return {
      success: true,
      mensagens: mensagensComDados
    };
    
  } catch (error) {
    console.error("Erro ao buscar mensagens:", error);
    return {
      success: false,
      error: "Erro ao buscar mensagens: " + error.message,
      mensagens: []
    };
  }
};

/**
 * Busca mensagens de um paciente específico com um médico
 */
export const getConversaPaciente = async (pacienteUid, medicoUid) => {
  try {
    console.log('getConversaPaciente - Buscando conversa:', pacienteUid, medicoUid);
    
    // Buscar mensagens onde este paciente e médico estão envolvidos
    // Pode ser remetente ou destinatário
    console.log('Fazendo query para buscar mensagens da conversa...');
    const mensagens1Query = query(
      collection(db, "mensagemDireta"),
      where("pacienteUid", "==", pacienteUid),
      where("destinatarioUid", "==", medicoUid)
    );
    
    const mensagens2Query = query(
      collection(db, "mensagemDireta"),
      where("pacienteUid", "==", pacienteUid),
      where("remetenteUid", "==", medicoUid)
    );
    
    // Executar ambas as queries
    const [querySnapshot1, querySnapshot2] = await Promise.all([
      getDocs(mensagens1Query),
      getDocs(mensagens2Query)
    ]);
    
    const mensagens = [];
    
    // Processar mensagens da primeira query (paciente para médico)
    querySnapshot1.forEach((doc) => {
      mensagens.push({
        id: doc.id,
        ...doc.data()
      });
    });
    
    // Processar mensagens da segunda query (médico para paciente)
    querySnapshot2.forEach((doc) => {
      mensagens.push({
        id: doc.id,
        ...doc.data()
      });
    });
    
    // Remover duplicatas (caso existam)
    const mensagensUnicas = mensagens.filter((mensagem, index, self) => 
      self.findIndex(m => m.id === mensagem.id) === index
    );
    
    // Ordenar no cliente se necessário
    mensagensUnicas.sort((a, b) => {
      const dataA = a.data?.toDate() || new Date(0);
      const dataB = b.data?.toDate() || new Date(0);
      return dataA - dataB; // Ordem cronológica
    });
    
    // Buscar dados do paciente
    console.log('🔍 Buscando dados do paciente UID:', pacienteUid);
    const pacienteDoc = await getDoc(doc(db, "pacientes", pacienteUid));
    let pacienteData = {};
    
    if (pacienteDoc.exists()) {
      pacienteData = pacienteDoc.data();
      console.log(' Dados do paciente encontrados:', pacienteData);
      console.log(' Campos disponíveis no documento:', Object.keys(pacienteData));
      console.log(' Nome testado (nomeCompleto):', pacienteData.nomeCompleto);
      console.log(' Nome testado (nome):', pacienteData.nome);
      console.log(' Email testado:', pacienteData.email);
    } else {
      console.warn(' Documento do paciente não encontrado no Firestore:', pacienteUid);
    }
    
    // Identificar remetentes em todas as mensagens da conversa
    const mensagensProcessadas = mensagensUnicas.map(mensagem => {
      let remetenteIdentificado = mensagem.remetente;
      let remetenteUidIdentificado = mensagem.remetenteUid;
      let destinatarioUidIdentificado = mensagem.destinatarioUid;
      
      // Se não tem campo remetente (mensagens antigas), determinar baseado na lógica
      if (!remetenteIdentificado) {
        // Se a mensagem tem o médico como destinatário, então foi enviada pelo paciente
        if (mensagem.destinatarioUid === medicoUid && mensagem.pacienteUid === pacienteUid) {
          remetenteIdentificado = "paciente";
          remetenteUidIdentificado = mensagem.remetenteUid || mensagem.pacienteUid;
          destinatarioUidIdentificado = mensagem.destinatarioUid;
        } else if (mensagem.remetenteUid === medicoUid && mensagem.pacienteUid === pacienteUid) {
          // Pode ser médico respondendo
          remetenteIdentificado = "medico";
          remetenteUidIdentificado = mensagem.remetenteUid;
          destinatarioUidIdentificado = mensagem.destinatarioUid || mensagem.pacienteUid;
        }
      }
      
      return {
        ...mensagem,
        remetente: remetenteIdentificado,
        remetenteUid: remetenteUidIdentificado,
        destinatarioUid: destinatarioUidIdentificado
      };
    });
    
    console.log(`Mensagens na conversa: ${mensagensProcessadas.length}`);

    // Se não encontrou o nome pelo ID direto, tentar buscar por email ou UID na coleção usuarios
    let nomeEncontrado = pacienteData.nomeCompleto || pacienteData.nome;
    let emailEncontrado = pacienteData.email;
    
    if (!nomeEncontrado) {
      console.warn('⚠️ Nome não encontrado na coleção pacientes, tentando busca alternativa...');
      try {
        // Tentar buscar na coleção usuarios pelo UID
        const usuarioDoc = await getDoc(doc(db, "usuarios", pacienteUid));
        if (usuarioDoc.exists()) {
          const usuarioData = usuarioDoc.data();
          console.log('✅ Dados do usuário encontrados:', usuarioData);
          nomeEncontrado = usuarioData.nomeCompleto || usuarioData.nome;
          emailEncontrado = usuarioData.email;
        }
      } catch (error) {
        console.error('❌ Erro ao buscar na coleção usuarios:', error);
      }
    }

    return {
      success: true,
      mensagens: mensagensProcessadas,
      pacienteNome: nomeEncontrado || 'Nome não encontrado',
      pacienteEmail: emailEncontrado || 'Email não encontrado'
    };
    
  } catch (error) {
    console.error("Erro ao buscar conversa:", error);
    return {
      success: false,
      error: "Erro ao buscar conversa: " + error.message,
      mensagens: []
    };
  }
};

/**
 * Marca uma mensagem como lida
 */
export const marcarMensagemComoLida = async (mensagemId) => {
  try {
    console.log('marcarMensagemComoLida - Marcando mensagem como lida:', mensagemId);
    
    await updateDoc(doc(db, "mensagemDireta", mensagemId), {
      lida: true,
      dataLeitura: new Date()
    });
    
    console.log('Mensagem marcada como lida com sucesso');
    return { success: true };
    
  } catch (error) {
    console.error("Erro ao marcar mensagem como lida:", error);
    return {
      success: false,
      error: "Erro ao marcar como lida: " + error.message
    };
  }
};

/**
 * Envia resposta do médico para o paciente
 */
export const enviarRespostaMedico = async (pacienteUid, medicoUid, mensagem) => {
  try {
    console.log('=== ENVIANDO MENSAGEM DO MÉDICO ===');
    console.log('Parâmetros recebidos:', { pacienteUid, medicoUid, mensagem });
    
    // Validações
    if (!pacienteUid) {
      console.error('PacienteUid não fornecido');
      return { success: false, error: "ID do paciente é obrigatório" };
    }
    
    if (!medicoUid) {
      console.error('MedicoUid não fornecido');
      return { success: false, error: "ID do médico é obrigatório" };
    }
    
    if (!mensagem || !mensagem.trim()) {
      console.error('Mensagem vazia');
      return { success: false, error: "Mensagem não pode estar vazia" };
    }
    
    const novaMensagem = {
      pacienteUid: pacienteUid,
      remetenteUid: medicoUid,
      destinatarioUid: pacienteUid,
      mensagem: mensagem.trim(),
      data: new Date(),
      status: "enviada",
      lida: false,
      remetente: "medico", // Identificar quem enviou
      remetenteUid: medicoUid, // ID específico do remetente
      destinatarioUid: pacienteUid // ID específico do destinatário
    };
    
    console.log('Objeto mensagem a ser salvo:', novaMensagem);
    console.log('Tentando salvar na coleção mensagemDireta...');
    
    const docRef = await addDoc(collection(db, "mensagemDireta"), novaMensagem);
    
    console.log(' Mensagem salva com sucesso! ID:', docRef.id);
    console.log('Documento criado no Firebase:', docRef.path);
    
    return {
      success: true,
      mensagemId: docRef.id,
      message: "Resposta enviada com sucesso",
      data: novaMensagem
    };
    
  } catch (error) {
    console.error(" ERRO COMPLETO ao enviar resposta:", error);
    console.error("Stack trace:", error.stack);
    console.error("Código do erro:", error.code);
    console.error("Mensagem do erro:", error.message);
    
    return {
      success: false,
      error: "Erro ao enviar resposta: " + error.message
    };
  }
};

/**
 * Busca estatísticas de mensagens para o médico
 */
export const getEstatisticasMensagens = async (medicoUid) => {
  try {
    const result = await getMensagensDoMedico(medicoUid);
    
    if (!result.success) {
      return result;
    }
    
    const mensagens = result.mensagens;
    const total = mensagens.length;
    const naoLidas = mensagens.filter(m => !m.lida).length;
    const enviadas = mensagens.filter(m => m.status === 'enviada').length;
    
    return {
      success: true,
      estatisticas: {
        total,
        naoLidas,
        enviadas
      }
    };
    
  } catch (error) {
    console.error("Erro ao buscar estatísticas de mensagens:", error);
    return {
      success: false,
      error: "Erro ao buscar estatísticas: " + error.message
    };
  }
};

/**
 * Função DEBUG - Busca mensagem específica por ID
 */
export const getMensagemEspecifica = async (mensagemId) => {
  try {
    console.log('DEBUG - Buscando mensagem específica:', mensagemId);
    
    const mensagemDoc = await getDoc(doc(db, "mensagemDireta", mensagemId));
    
    if (!mensagemDoc.exists()) {
      return {
        success: false,
        error: "Mensagem não encontrada",
        mensagem: null
      };
    }
    
    const mensagemData = mensagemDoc.data();
    console.log('DEBUG - Dados da mensagem encontrada:', mensagemData);
    
    // Buscar dados do paciente
    let pacienteData = {};
    if (mensagemData.pacienteUid) {
      const pacienteDoc = await getDoc(doc(db, "pacientes", mensagemData.pacienteUid));
      if (pacienteDoc.exists()) {
        pacienteData = pacienteDoc.data();
      }
    }
    
    return {
      success: true,
      mensagem: {
        id: mensagemDoc.id,
        ...mensagemData,
        pacienteNome: pacienteData.nomeCompleto || pacienteData.nome || 'Nome não encontrado',
        pacienteEmail: pacienteData.email || 'Email não encontrado'
      }
    };
    
  } catch (error) {
    console.error("DEBUG - Erro ao buscar mensagem específica:", error);
    return {
      success: false,
      error: "Erro ao buscar mensagem: " + error.message,
      mensagem: null
    };
  }
};

/**
 * Função DEBUG - Busca TODAS as mensagens
 */
export const getTodasMensagensDebug = async () => {
  try {
    console.log('DEBUG - Buscando TODAS as mensagens...');
    
    const todasMensagensQuery = query(
      collection(db, "mensagemDireta")
    );
    
    const querySnapshot = await getDocs(todasMensagensQuery);
    const todasMensagens = [];
    
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      todasMensagens.push({
        id: doc.id,
        ...data,
        dataFormatted: data.data ? data.data.toDate().toLocaleString('pt-BR') : 'Data inválida'
      });
    });

    console.log(`DEBUG - Total de mensagens no Firebase: ${todasMensagens.length}`);
    
    // Adicionar dados dos pacientes
    for (const mensagem of todasMensagens) {
      try {
        const pacienteDoc = await getDoc(doc(db, "pacientes", mensagem.pacienteUid));
        if (pacienteDoc.exists()) {
          const pacienteData = pacienteDoc.data();
          mensagem.pacienteNome = pacienteData.nomeCompleto || pacienteData.nome || 'Nome não encontrado';
          mensagem.pacienteEmail = pacienteData.email || 'Email não encontrado';
        } else {
          mensagem.pacienteNome = 'Paciente não encontrado';
          mensagem.pacienteEmail = 'Email não encontrado';
        }
      } catch (error) {
        console.error(`Erro ao buscar paciente ${mensagem.pacienteUid}:`, error);
        mensagem.pacienteNome = 'Erro ao buscar paciente';
        mensagem.pacienteEmail = 'Erro ao buscar email';
      }
    }
    
    console.log('DEBUG - Mensagens processadas:', todasMensagens);
    
    return {
      success: true,
      mensagens: todasMensagens
    };
    
  } catch (error) {
    console.error("DEBUG - Erro ao buscar todas as mensagens:", error);
    return {
      success: false,
      error: "Erro ao buscar todas as mensagens: " + error.message,
      mensagens: []
    };
  }
};
