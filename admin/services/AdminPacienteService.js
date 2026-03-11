import {
  createUserWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { 
  doc, 
  setDoc, 
  collection, 
  getDocs, 
  getDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  addDoc
} from "firebase/firestore";
import { auth, db } from "../../firebase";
import emailjs from '@emailjs/browser';

// Função auxiliar para verificar se é admin (qualquer nível)
const verificarPermissaoAdmin = async (uid) => {
  try {
    const adminDoc = await getDoc(doc(db, "administradores", uid));
    return adminDoc.exists() && adminDoc.data().ativo && adminDoc.data().tipo === "admin";
  } catch (error) {
    console.error('Erro ao verificar permissão admin:', error);
    return false;
  }
};

// Função para gerar senha temporária
const gerarSenhaTemporaria = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let senha = '';
  for (let i = 0; i < 8; i++) {
    senha += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return senha;
};

// Função para enviar email com credenciais do paciente usando EmailJS
const enviarEmailCredenciaisPaciente = async (email, nomeCompleto, senha) => {
  try {
    console.log('Enviando credenciais por email para paciente:', email);
    
    const emailjsConfig = {
      serviceId: 'service_0bm2swk',       
      templateId: 'template_v2b9bii',     
      publicKey: 'TxuiIK09NoSGUXtfi',     
    };

    const templateParams = {
      email: email,                  
      nome: nomeCompleto,            
      nome_completo: nomeCompleto,   
      email_paciente: email,          
      senha_temporaria: senha,       
    };

    const result = await emailjs.send(
      emailjsConfig.serviceId,
      emailjsConfig.templateId,
      templateParams,
      emailjsConfig.publicKey
    );
    
    console.log('Email de credenciais para paciente enviado com sucesso!');
    console.log('Resultado EmailJS:', result);
    return { success: true };
    
  } catch (error) {
    console.error('Erro ao enviar email de credenciais para paciente:', error);
    return { 
      success: false, 
      error: 'Erro ao enviar email com credenciais' 
    };
  }
};

// Função para validar dados do paciente
const validarDadosPaciente = (dados) => {
  const erros = [];

  if (!dados.nomeCompleto || dados.nomeCompleto.trim().length < 2) {
    erros.push('Nome completo deve ter pelo menos 2 caracteres');
  }

  if (!dados.email || !dados.email.includes('@')) {
    erros.push('Email válido é obrigatório');
  }

  if (dados.telefone && dados.telefone.length < 9) {
    erros.push('Telefone deve ter pelo menos 9 dígitos');
  }

  if (dados.cpf && dados.cpf.replace(/\D/g, '').length !== 11) {
    erros.push('CPF deve ter 11 dígitos');
  }

  return erros;
};

// CRIAR NOVO PACIENTE PELO ADMIN
export const criarPacientePeloAdmin = async (dadosPaciente, criadoPorUid) => {
  try {
    console.log('Admin: Iniciando criação de paciente:', dadosPaciente);

    // Verificar se quem está criando é administrador
    const isAdmin = await verificarPermissaoAdmin(criadoPorUid);
    if (!isAdmin) {
      return {
        success: false,
        error: 'Apenas administradores podem criar pacientes'
      };
    }

    // 1. Validar dados
    const errosValidacao = validarDadosPaciente(dadosPaciente);
    if (errosValidacao.length > 0) {
      return {
        success: false,
        error: errosValidacao.join(', ')
      };
    }

    // 2. Verificar se email já existe em qualquer coleção
    const verificacoes = await Promise.all([
      getDocs(query(collection(db, "pacientes"), where("email", "==", dadosPaciente.email.toLowerCase()))),
      getDocs(query(collection(db, "medicos"), where("email", "==", dadosPaciente.email.toLowerCase()))),
      getDocs(query(collection(db, "administradores"), where("email", "==", dadosPaciente.email.toLowerCase())))
    ]);

    const [pacientesExistentes, medicosExistentes, adminsExistentes] = verificacoes;

    if (!pacientesExistentes.empty) {
      return { success: false, error: 'Já existe um paciente cadastrado com este email' };
    }

    if (!medicosExistentes.empty) {
      return { success: false, error: 'Este email já está sendo usado por um médico no sistema' };
    }

    if (!adminsExistentes.empty) {
      return { success: false, error: 'Este email já está sendo usado por um administrador no sistema' };
    }

    // 3. Gerar senha temporária
    const senhaTemporaria = gerarSenhaTemporaria();
    
    console.log('=== CREDENCIAIS PACIENTE CRIADO PELO ADMIN - PARA TESTES ===');
    console.log('EMAIL:', dadosPaciente.email);
    console.log('SENHA TEMPORARIA:', senhaTemporaria);
    console.log('NOME:', dadosPaciente.nomeCompleto);
    console.log('IMPORTANTE: Anote estas credenciais para testes');
    console.log('============================================================');

    // 4. Criar usuário no Authentication
    const userCredential = await createUserWithEmailAndPassword(
      auth, 
      dadosPaciente.email, 
      senhaTemporaria
    );
    const user = userCredential.user;

    console.log('Usuário paciente criado no Authentication:', user.uid);

    // 5. Preparar dados do paciente para Firestore
    const dadosFirestore = {
      nomeCompleto: dadosPaciente.nomeCompleto.trim(),
      nome: dadosPaciente.nomeCompleto.trim(), // Compatibilidade
      email: dadosPaciente.email.toLowerCase(),
      telefone: dadosPaciente.telefone?.trim() || '',
      cpf: dadosPaciente.cpf?.replace(/\D/g, '') || '',
      dataNascimento: dadosPaciente.dataNascimento?.trim() || '',
      numeroUtente: dadosPaciente.numeroUtente?.trim() || '',
      uid: user.uid,
      tipo: "paciente",
      ativo: true,
      precisaTrocarSenha: true,
      criadoEm: new Date(),
      criadoPor: criadoPorUid,
      criadoPeloAdmin: true, // Flag para identificar origem
      senhaTemporaria: senhaTemporaria, // Para referência
    };

    // 6. Salvar na coleção "pacientes" (usando UID como ID do documento)
    await setDoc(doc(db, "pacientes", user.uid), dadosFirestore);
    console.log('Dados salvos na coleção "pacientes"');

    // 7. Enviar email com credenciais
    let emailEnviado = false;
    try {
      const resultadoEmail = await enviarEmailCredenciaisPaciente(
        dadosPaciente.email, 
        dadosPaciente.nomeCompleto, 
        senhaTemporaria
      );
      
      if (resultadoEmail.success) {
        console.log('Email com credenciais enviado com sucesso para paciente!');
        emailEnviado = true;
      } else {
        console.warn('Erro ao enviar email (paciente criado com sucesso):', resultadoEmail.error);
      }
    } catch (emailError) {
      console.warn('Erro ao enviar email de credenciais (paciente criado com sucesso):', emailError);
    }

    // 8. Log final para testes
    console.log('*** PACIENTE CRIADO PELO ADMIN - CREDENCIAIS FINAIS ***');
    console.log('PACIENTE UID:', user.uid);
    console.log('EMAIL:', dadosPaciente.email);
    console.log('SENHA:', senhaTemporaria);
    console.log('EMAIL ENVIADO:', emailEnviado);
    console.log('********************************************************');

    return {
      success: true,
      uid: user.uid,
      pacienteId: user.uid,
      nome: dadosPaciente.nomeCompleto,
      email: dadosPaciente.email,
      senhaTemporaria: senhaTemporaria,
      emailEnviado: emailEnviado,
      message: 'Paciente criado com sucesso pelo administrador'
    };

  } catch (error) {
    console.error('Erro ao criar paciente pelo admin:', error);

    let mensagem = "Erro ao criar paciente";

    if (error.code === "auth/email-already-in-use") {
      mensagem = "Este email já está sendo usado por outro usuário";
    } else if (error.code === "auth/invalid-email") {
      mensagem = "Email inválido";
    } else if (error.code === "auth/weak-password") {
      mensagem = "Senha muito fraca";
    } else {
      mensagem = `Erro: ${error.code || error.message}`;
    }

    return {
      success: false,
      error: mensagem
    };
  }
};

// ATUALIZAR DADOS DE PACIENTE (ADMIN)
export const atualizarPacientePeloAdmin = async (pacienteUid, dadosAtualizados, atualizadoPorUid) => {
  try {
    console.log('Admin: Atualizando paciente:', pacienteUid);

    // Verificar se quem está atualizando é administrador
    const isAdmin = await verificarPermissaoAdmin(atualizadoPorUid);
    if (!isAdmin) {
      return {
        success: false,
        error: 'Apenas administradores podem atualizar pacientes'
      };
    }

    // 1. Verificar se paciente existe
    const pacienteDoc = await getDoc(doc(db, "pacientes", pacienteUid));
    if (!pacienteDoc.exists()) {
      return {
        success: false,
        error: 'Paciente não encontrado'
      };
    }

    // 2. Preparar dados para atualização
    const dadosParaAtualizar = {
      ...dadosAtualizados,
      atualizadoEm: new Date(),
      atualizadoPor: atualizadoPorUid
    };

    // Remover campos que não devem ser atualizados diretamente
    delete dadosParaAtualizar.uid;
    delete dadosParaAtualizar.criadoEm;
    delete dadosParaAtualizar.criadoPor;

    // 3. Atualizar documento
    await updateDoc(doc(db, "pacientes", pacienteUid), dadosParaAtualizar);

    console.log('Paciente atualizado com sucesso pelo admin');

    return {
      success: true,
      message: 'Paciente atualizado com sucesso'
    };

  } catch (error) {
    console.error('Erro ao atualizar paciente pelo admin:', error);
    return {
      success: false,
      error: 'Erro ao atualizar paciente: ' + error.message
    };
  }
};

// DESATIVAR/REATIVAR PACIENTE (ADMIN)
export const alterarStatusPaciente = async (pacienteUid, novoStatus, alteradoPorUid) => {
  try {
    console.log('Admin: Alterando status do paciente:', pacienteUid, 'para', novoStatus);

    // Verificar se quem está alterando é administrador
    const isAdmin = await verificarPermissaoAdmin(alteradoPorUid);
    if (!isAdmin) {
      return {
        success: false,
        error: 'Apenas administradores podem alterar status de pacientes'
      };
    }

    // Atualizar status
    await updateDoc(doc(db, "pacientes", pacienteUid), {
      ativo: novoStatus,
      statusAlteradoEm: new Date(),
      statusAlteradoPor: alteradoPorUid
    });

    console.log('Status do paciente alterado com sucesso');

    return {
      success: true,
      message: `Paciente ${novoStatus ? 'reativado' : 'desativado'} com sucesso`
    };

  } catch (error) {
    console.error('Erro ao alterar status do paciente:', error);
    return {
      success: false,
      error: 'Erro ao alterar status: ' + error.message
    };
  }
};

// LISTAR TODOS OS PACIENTES (PARA GERIR PACIENTES)
export const listarTodosPacientes = async () => {
  try {
    console.log("=== ADMIN: BUSCANDO TODOS OS PACIENTES ===");
    
    const pacientes = [];
    
    // 1. Buscar da coleção "pacientes" (principal)
    console.log("1. Buscando na coleção 'pacientes'...");
    const pacientesSnapshot = await getDocs(collection(db, "pacientes"));
    console.log("   Encontrados", pacientesSnapshot.docs.length, "documentos na coleção 'pacientes'");
    
    for (const pacienteDoc of pacientesSnapshot.docs) {
      const pacienteData = pacienteDoc.data();
      
      // Buscar consultas do paciente para estatísticas
      const consultasQuery = query(
        collection(db, "consultas"),
        where("pacienteUid", "==", pacienteDoc.id)
      );
      const consultasSnapshot = await getDocs(consultasQuery);
      
      let consultas = [];
      let consultasAtivas = 0;
      let internamentosFinalizados = 0;
      let statusAtual = "livre";
      let ultimaConsulta = null;
      
      consultasSnapshot.forEach(consultaDoc => {
        const consultaData = consultaDoc.data();
        consultas.push({
          id: consultaDoc.id,
          ...consultaData
        });
        
        // Estatísticas
        if (consultaData.status === "internado") {
          consultasAtivas++;
          statusAtual = "internado";
        } else if (consultaData.status === "finalizado" || consultaData.status === "alta") {
          internamentosFinalizados++;
        }
        
        // Última consulta
        if (!ultimaConsulta || (consultaData.dataCriacao && consultaData.dataCriacao > ultimaConsulta)) {
          ultimaConsulta = consultaData.dataCriacao;
        }
      });

      const pacienteCompleto = {
        id: pacienteDoc.id,
        uid: pacienteDoc.id,
        nome: pacienteData.nomeCompleto || pacienteData.nome || "Nome não informado",
        email: pacienteData.email || "",
        telefone: pacienteData.telefone || "",
        dataNascimento: pacienteData.dataNascimento || "",
        numeroUtente: pacienteData.numeroUtente || "",
        cpf: pacienteData.cpf || "",
        ativo: pacienteData.ativo !== false, // Default true se não especificado
        origem: "pacientes",
        estatisticas: {
          totalConsultas: consultas.length,
          internamentosAtivos: consultasAtivas,
          internamentosFinalizados: internamentosFinalizados,
          consultasEmAndamento: consultasAtivas,
          ultimaConsulta: ultimaConsulta,
          statusAtual: statusAtual
        },
        consultas: consultas
      };
      
      pacientes.push(pacienteCompleto);
    }

    // 2. Também buscar da coleção "usuarios" para pacientes que podem ter sido criados lá
    console.log("2. Buscando na coleção 'usuarios' com tipo='paciente'...");
    const usuariosQuery = query(
      collection(db, "usuarios"),
      where("tipo", "==", "paciente")
    );
    const usuariosSnapshot = await getDocs(usuariosQuery);
    console.log("   Encontrados", usuariosSnapshot.docs.length, "documentos na coleção 'usuarios'");
    
    for (const usuarioDoc of usuariosSnapshot.docs) {
      const usuarioData = usuarioDoc.data();
      
      // Verificar se já não foi incluído da coleção pacientes
      const jaIncluido = pacientes.find(p => p.uid === usuarioDoc.id || p.email === usuarioData.email);
      
      if (!jaIncluido) {
        const pacienteSimples = {
          id: usuarioDoc.id,
          uid: usuarioDoc.id,
          nome: usuarioData.nome || usuarioData.nomeCompleto || "Nome não informado",
          email: usuarioData.email || "",
          telefone: usuarioData.telefone || "",
          dataNascimento: usuarioData.dataNascimento || "",
          numeroUtente: usuarioData.numeroUtente || "",
          cpf: usuarioData.cpf || "",
          ativo: usuarioData.ativo !== false,
          origem: "usuarios",
          estatisticas: {
            totalConsultas: 0,
            internamentosAtivos: 0,
            internamentosFinalizados: 0,
            consultasEmAndamento: 0,
            ultimaConsulta: null,
            statusAtual: "livre"
          },
          consultas: []
        };
        pacientes.push(pacienteSimples);
      }
    }

    // Ordenar por nome
    pacientes.sort((a, b) => (a.nome || "").localeCompare(b.nome || ""));

    console.log("=== RESULTADO FINAL DA BUSCA ===");
    console.log(`TOTAL DE PACIENTES ENCONTRADOS: ${pacientes.length}`);
    console.log("Primeiros 3 pacientes:", pacientes.slice(0, 3).map(p => ({ nome: p.nome, email: p.email, origem: p.origem })));
    console.log("===================================");

    return {
      success: true,
      pacientes: pacientes,
      total: pacientes.length
    };
  } catch (error) {
    console.error("Erro ao listar pacientes:", error);
    return {
      success: false,
      error: error.message,
      pacientes: []
    };
  }
};

// BUSCAR PACIENTES COM FILTROS
export const buscarPacientes = async (termoBusca = "", filtros = {}) => {
  try {
    console.log("Buscando pacientes com filtros:", { termoBusca, filtros });
    
    // Primeiro buscar todos
    const resultado = await listarTodosPacientes();
    if (!resultado.success) {
      return resultado;
    }

    let pacientesFiltrados = resultado.pacientes;

    // Aplicar filtro de termo de busca
    if (termoBusca && termoBusca.trim()) {
      const termo = termoBusca.toLowerCase().trim();
      pacientesFiltrados = pacientesFiltrados.filter(paciente => {
        return (
          (paciente.nome && paciente.nome.toLowerCase().includes(termo)) ||
          (paciente.email && paciente.email.toLowerCase().includes(termo)) ||
          (paciente.numeroUtente && paciente.numeroUtente.toLowerCase().includes(termo)) ||
          (paciente.cpf && paciente.cpf.includes(termo)) ||
          (paciente.telefone && paciente.telefone.includes(termo))
        );
      });
    }

    // Aplicar filtros de status
    if (filtros.status && filtros.status !== "todos") {
      switch (filtros.status) {
        case "ativo":
          pacientesFiltrados = pacientesFiltrados.filter(p => p.ativo && p.estatisticas.statusAtual !== "internado");
          break;
        case "internado":
          pacientesFiltrados = pacientesFiltrados.filter(p => p.estatisticas.statusAtual === "internado");
          break;
        case "inativo":
          pacientesFiltrados = pacientesFiltrados.filter(p => !p.ativo);
          break;
      }
    }

    console.log(`Filtros aplicados: ${pacientesFiltrados.length} pacientes encontrados`);

    return {
      success: true,
      pacientes: pacientesFiltrados,
      total: pacientesFiltrados.length
    };
  } catch (error) {
    console.error("Erro ao buscar pacientes:", error);
    return {
      success: false,
      error: error.message,
      pacientes: []
    };
  }
};

// OBTER ESTATÍSTICAS DOS PACIENTES
export const obterEstatisticasPacientes = async () => {
  try {
    console.log("Calculando estatísticas dos pacientes...");
    
    const resultado = await listarTodosPacientes();
    if (!resultado.success) {
      return { success: false, error: resultado.error };
    }

    const pacientes = resultado.pacientes;
    
    const estatisticas = {
      totalPacientes: pacientes.length,
      pacientesAtivos: pacientes.filter(p => p.ativo && p.estatisticas.statusAtual !== "internado").length,
      pacientesInternados: pacientes.filter(p => p.estatisticas.statusAtual === "internado").length,
      pacientesInativos: pacientes.filter(p => !p.ativo).length,
      totalConsultas: pacientes.reduce((acc, p) => acc + p.estatisticas.totalConsultas, 0),
      consultasAtivas: pacientes.reduce((acc, p) => acc + p.estatisticas.internamentosAtivos, 0)
    };

    console.log("Estatísticas calculadas:", estatisticas);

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

// OBTER HISTÓRICO DETALHADO DE UM PACIENTE
export const obterHistoricoPaciente = async (pacienteId) => {
  try {
    console.log("Buscando histórico do paciente:", pacienteId);
    
    // Buscar consultas do paciente
    const consultasQuery = query(
      collection(db, "consultas"),
      where("pacienteUid", "==", pacienteId),
      orderBy("dataCriacao", "desc")
    );
    
    const consultasSnapshot = await getDocs(consultasQuery);
    
    const historico = [];
    let consultasFinalizadas = 0;
    let internamentosAtivos = 0;
    
    for (const consultaDoc of consultasSnapshot.docs) {
      const consultaData = consultaDoc.data();
      
      // Buscar dados do médico
      let medicoNome = "Médico não identificado";
      if (consultaData.medicoResponsavel) {
        try {
          const medicoDoc = await getDoc(doc(db, "medicos", consultaData.medicoResponsavel));
          if (medicoDoc.exists()) {
            medicoNome = medicoDoc.data().nome || "Nome não informado";
          }
        } catch (error) {
          console.warn("Erro ao buscar médico:", error);
        }
      }
      
      // Formatar data
      let dataFormatada = "Data não informada";
      let horaFormatada = "";
      
      if (consultaData.dataCriacao) {
        const data = consultaData.dataCriacao.toDate ? consultaData.dataCriacao.toDate() : new Date(consultaData.dataCriacao);
        dataFormatada = data.toLocaleDateString('pt-BR');
        horaFormatada = data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      }
      
      const itemHistorico = {
        id: consultaDoc.id,
        status: consultaData.status || "indefinido",
        medicoNome: medicoNome,
        servicoNecessario: consultaData.servicoNecessario || "",
        secaoAtual: consultaData.secaoAtual || "",
        leitoAtual: consultaData.leitoAtual || "",
        observacoes: consultaData.observacoes || "",
        dataFormatada: dataFormatada,
        horaFormatada: horaFormatada,
        dataCriacao: consultaData.dataCriacao
      };
      
      historico.push(itemHistorico);
      
      // Contadores
      if (consultaData.status === "finalizado" || consultaData.status === "alta") {
        consultasFinalizadas++;
      } else if (consultaData.status === "internado") {
        internamentosAtivos++;
      }
    }
    
    const resumo = {
      totalConsultas: historico.length,
      consultasFinalizadas: consultasFinalizadas,
      internamentosAtivos: internamentosAtivos
    };
    
    console.log(`Histórico carregado: ${historico.length} registros`);
    
    return {
      success: true,
      resumo: resumo,
      historico: historico
    };
  } catch (error) {
    console.error("Erro ao obter histórico do paciente:", error);
    return {
      success: false,
      error: error.message,
      resumo: null,
      historico: []
    };
  }
};

// ATUALIZAR STATUS DE PACIENTE (ALIAS PARA COMPATIBILIDADE)
export const atualizarStatusPaciente = alterarStatusPaciente;

// FUNÇÃO DEBUG - VERIFICAR SE EXISTEM PACIENTES
export const debugVerificarPacientes = async () => {
  try {
    console.log("=== DEBUG: VERIFICANDO PACIENTES EXISTENTES ===");
    
    // Buscar em todas as coleções possíveis
    const [pacientesSnap, usuariosSnap] = await Promise.all([
      getDocs(collection(db, "pacientes")),
      getDocs(collection(db, "usuarios"))
    ]);
    
    console.log("Documentos na coleção 'pacientes':", pacientesSnap.docs.length);
    console.log("Documentos na coleção 'usuarios':", usuariosSnap.docs.length);
    
    if (pacientesSnap.docs.length > 0) {
      console.log("Primeiros 3 pacientes encontrados:");
      pacientesSnap.docs.slice(0, 3).forEach((doc, index) => {
        const data = doc.data();
        console.log(`${index + 1}. ID: ${doc.id}, Nome: ${data.nomeCompleto || data.nome}, Email: ${data.email}`);
      });
    }
    
    if (usuariosSnap.docs.length > 0) {
      const usuarios = usuariosSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      const pacientesUsuarios = usuarios.filter(u => u.tipo === "paciente");
      console.log(`${pacientesUsuarios.length} usuários com tipo 'paciente' encontrados`);
      
      if (pacientesUsuarios.length > 0) {
        console.log("Primeiros 3 usuários-pacientes:");
        pacientesUsuarios.slice(0, 3).forEach((user, index) => {
          console.log(`${index + 1}. ID: ${user.id}, Nome: ${user.nomeCompleto || user.nome}, Email: ${user.email}, Tipo: ${user.tipo}`);
        });
      }
    }
    
    console.log("=== FIM DO DEBUG ===");
    
    return {
      success: true,
      totalPacientes: pacientesSnap.docs.length,
      totalUsuarios: usuariosSnap.docs.length,
      usuariosPacientes: usuariosSnap.docs.filter(doc => doc.data().tipo === "paciente").length
    };
  } catch (error) {
    console.error("Erro no debug:", error);
    return { success: false, error: error.message };
  }
};