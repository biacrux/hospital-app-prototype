import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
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
  orderBy 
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

// Função para enviar email com credenciais do médico
const enviarEmailCredenciais = async (email, nomeCompleto, senha) => {
  try {
    console.log('Enviando credenciais por email para médico:', email);
    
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
    
    console.log('Email de credenciais enviado com sucesso!');
    console.log('Resultado EmailJS:', result);
    return { success: true };
    
  } catch (error) {
    console.error('Erro ao enviar email de credenciais:', error);
    return { 
      success: false, 
      error: 'Erro ao enviar email com credenciais' 
    };
  }
};

// Função para validar dados do médico
const validarDadosMedico = (dados) => {
  const erros = [];

  if (!dados.nome || dados.nome.trim().length < 2) {
    erros.push('Nome deve ter pelo menos 2 caracteres');
  }

  if (!dados.email || !dados.email.includes('@')) {
    erros.push('Email é obrigatório e deve ser válido');
  }

  if (!dados.especializacao || dados.especializacao.trim().length < 2) {
    erros.push('Especialização é obrigatória');
  }

  if (!dados.cedula || dados.cedula.trim().length < 4) {
    erros.push('Número da cédula profissional é obrigatório');
  }

  return erros;
};

// CRIAR NOVO MÉDICO
export const criarMedico = async (dadosMedico, criadoPorUid) => {
  try {
    console.log('Iniciando criação de médico:', dadosMedico);

    // Verificar se quem está criando é administrador
    const isAdmin = await verificarPermissaoAdmin(criadoPorUid);
    if (!isAdmin) {
      return {
        success: false,
        error: 'Apenas administradores podem criar médicos'
      };
    }

    // 1. Validar dados
    const errosValidacao = validarDadosMedico(dadosMedico);
    if (errosValidacao.length > 0) {
      return {
        success: false,
        error: errosValidacao.join(', ')
      };
    }

    // 2. Verificar se email já existe
    const medicosExistentes = await getDocs(
      query(collection(db, "medicos"), where("email", "==", dadosMedico.email))
    );

    if (!medicosExistentes.empty) {
      return {
        success: false,
        error: 'Já existe um médico cadastrado com este email'
      };
    }

    // 3. Gerar senha temporária
    const senhaTemporaria = gerarSenhaTemporaria();
    
    console.log('=== CREDENCIAIS MEDICO PARA TESTES ===');
    console.log('EMAIL:', dadosMedico.email);
    console.log('SENHA TEMPORARIA:', senhaTemporaria);
    console.log('NOME:', dadosMedico.nome);
    console.log('IMPORTANTE: Anote estas credenciais para testes');
    console.log('==========================================');

    // 4. Criar usuário no Authentication
    const userCredential = await createUserWithEmailAndPassword(
      auth, 
      dadosMedico.email, 
      senhaTemporaria
    );
    const user = userCredential.user;

    console.log('Usuário criado no Authentication:', user.uid);

    // 5. Preparar dados do médico para Firestore
    const dadosFirestore = {
      nome: dadosMedico.nome.trim(),
      email: dadosMedico.email.toLowerCase(),
      especializacao: dadosMedico.especializacao.trim(),
      servico: dadosMedico.servico?.trim() || '',
      telefone: dadosMedico.telefone?.trim() || '',
      cedula: dadosMedico.cedula.trim(),
      uid: user.uid,
      tipo: "medico",
      ativo: true,
      precisaTrocarSenha: true,
      criadoEm: new Date(),
      criadoPor: criadoPorUid,
      senhaTemporaria: senhaTemporaria, // Para referência (pode ser removida após primeiro login)
    };

    // 6. Salvar na coleção "medicos" (usando UID como ID do documento)
    await setDoc(doc(db, "medicos", user.uid), dadosFirestore);
    console.log('Dados salvos na coleção "medicos"');

    // 7. Enviar email com credenciais completas
    try {
      const resultadoEmail = await enviarEmailCredenciais(
        dadosMedico.email, 
        dadosMedico.nome, 
        senhaTemporaria
      );
      
      if (resultadoEmail.success) {
        console.log('Email com credenciais enviado com sucesso!');
      } else {
        console.warn('Erro ao enviar email (médico criado com sucesso):', resultadoEmail.error);
      }
    } catch (emailError) {
      console.warn('Erro ao enviar email de credenciais (médico criado com sucesso):', emailError);
    }

    // 8. Fazer logout para não manter admin logado como o médico criado
    // Nota: Como estamos criando de uma interface admin, não fazemos logout aqui

    return {
      success: true,
      uid: user.uid,
      medicoId: user.uid,
      nome: dadosMedico.nome,
      email: dadosMedico.email,
      senhaTemporaria: senhaTemporaria,
      emailEnviado: true,
      message: 'Médico criado com sucesso! Um email de redefinição de senha foi enviado.'
    };

  } catch (error) {
    console.error('❌ Erro ao criar médico:', error);

    let mensagem = "Erro ao criar médico";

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

// LISTAR TODOS OS MÉDICOS
export const listarMedicos = async () => {
  try {
    console.log('=== LISTANDO MÉDICOS ===');
    console.log('Buscando na coleção "medicos"...');

    const querySnapshot = await getDocs(
      query(collection(db, "medicos"))
    );

    console.log('Documentos encontrados:', querySnapshot.size);

    const medicos = [];
    querySnapshot.forEach((doc) => {
      const dadosMedico = doc.data();
      console.log('=== DADOS DO MÉDICO ===');
      console.log('ID do documento:', doc.id);
      console.log('Nome:', dadosMedico.nome);
      console.log('Email:', dadosMedico.email);
      console.log('Campo ativo:', dadosMedico.ativo);
      console.log('Tipo do campo ativo:', typeof dadosMedico.ativo);
      console.log('Dados completos:', dadosMedico);
      console.log('========================');

      // Se não tem campo ativo definido, assumir como ativo
      const medicoComStatus = {
        id: doc.id,
        ...dadosMedico,
        ativo: dadosMedico.ativo !== false // Se não está definido ou é true, considera ativo
      };

      medicos.push(medicoComStatus);
    });

    console.log(`${medicos.length} médicos processados`);
    console.log('Lista final de médicos:', medicos);

    return {
      success: true,
      medicos: medicos
    };

  } catch (error) {
    console.error('ERRO ao listar médicos:', error);
    console.error('Código do erro:', error.code);
    console.error('Mensagem do erro:', error.message);
    return {
      success: false,
      error: 'Erro ao buscar lista de médicos: ' + error.message
    };
  }
};

// BUSCAR MÉDICO POR ID
export const buscarMedicoPorId = async (medicoId) => {
  try {
    const medicoDoc = await getDoc(doc(db, "medicos", medicoId));

    if (!medicoDoc.exists()) {
      return {
        success: false,
        error: 'Médico não encontrado'
      };
    }

    return {
      success: true,
      medico: {
        id: medicoDoc.id,
        ...medicoDoc.data()
      }
    };

  } catch (error) {
    console.error('Erro ao buscar médico:', error);
    return {
      success: false,
      error: 'Erro ao buscar médico: ' + error.message
    };
  }
};

// ATUALIZAR STATUS DO MÉDICO (ATIVO/INATIVO)
export const atualizarStatusMedico = async (medicoId, ativo) => {
  try {
    await updateDoc(doc(db, "medicos", medicoId), {
      ativo: ativo,
      atualizadoEm: new Date()
    });

    return {
      success: true,
      message: `Médico ${ativo ? 'ativado' : 'desativado'} com sucesso`
    };

  } catch (error) {
    console.error('Erro ao atualizar status:', error);
    return {
      success: false,
      error: 'Erro ao atualizar status do médico: ' + error.message
    };
  }
};

// ATUALIZAR DADOS DO MÉDICO
export const atualizarMedico = async (medicoId, dadosAtualizados) => {
  try {
    const dadosParaAtualizar = {
      ...dadosAtualizados,
      atualizadoEm: new Date()
    };

    // Remove campos que não devem ser alterados
    delete dadosParaAtualizar.uid;
    delete dadosParaAtualizar.email; // Email não pode ser alterado facilmente no Firebase Auth
    delete dadosParaAtualizar.criadoEm;
    delete dadosParaAtualizar.criadoPor;

    await updateDoc(doc(db, "medicos", medicoId), dadosParaAtualizar);

    return {
      success: true,
      message: 'Dados do médico atualizados com sucesso'
    };

  } catch (error) {
    console.error('Erro ao atualizar médico:', error);
    return {
      success: false,
      error: 'Erro ao atualizar médico: ' + error.message
    };
  }
};

// REMOVER MÉDICO (DESATIVAR - NÃO DELETE REAL)
export const removerMedico = async (medicoId) => {
  try {
    // Em vez de deletar, apenas desativamos o médico
    await updateDoc(doc(db, "medicos", medicoId), {
      ativo: false,
      removidoEm: new Date()
    });

    return {
      success: true,
      message: 'Médico removido com sucesso'
    };

  } catch (error) {
    console.error('Erro ao remover médico:', error);
    return {
      success: false,
      error: 'Erro ao remover médico: ' + error.message
    };
  }
};

// BUSCAR MÉDICOS POR ESPECIALIZAÇÃO
export const buscarMedicosPorEspecializacao = async (especializacao) => {
  try {
    const querySnapshot = await getDocs(
      query(
        collection(db, "medicos"), 
        where("especializacao", "==", especializacao),
        where("ativo", "==", true),
        orderBy("nome")
      )
    );

    const medicos = [];
    querySnapshot.forEach((doc) => {
      medicos.push({
        id: doc.id,
        ...doc.data()
      });
    });

    return {
      success: true,
      medicos: medicos
    };

  } catch (error) {
    console.error('Erro ao buscar por especialização:', error);
    return {
      success: false,
      error: 'Erro ao buscar médicos: ' + error.message
    };
  }
};
