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
} from "firebase/firestore";
import { 
  createUserWithEmailAndPassword,
  sendPasswordResetEmail 
} from "firebase/auth";
import { auth, db } from "../../firebase";
import emailjs from '@emailjs/browser'; 

// FUNÇÃO AUXILIAR - GERAR SENHA TEMPORÁRIA
const gerarSenhaTemporaria = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let senha = '';
  for (let i = 0; i < 8; i++) {
    senha += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return senha;
};

// FUNÇÃO AUXILIAR - CRIAR USUÁRIO PACIENTE
const criarUsuarioPaciente = async (email, nomeCompleto) => {
  try {
    const senhaTemporaria = gerarSenhaTemporaria();
    
    console.log('=== CRIANDO USUARIO PARA TESTES ===');
    console.log('Email:', email);
    console.log('SENHA TEMPORARIA PARA TESTES:', senhaTemporaria);
    console.log('IMPORTANTE: Anote esta senha para fazer login como paciente');
    console.log('Esta senha aparece aqui apenas para facilitar os testes');
    console.log('============================================');
    
    // Criar usuário no Authentication
    const userCredential = await createUserWithEmailAndPassword(auth, email, senhaTemporaria);
    const user = userCredential.user;
    
    // Criar documento do paciente no Firestore
    await addDoc(collection(db, "pacientes"), {
      nome: nomeCompleto,
      email: email,
      uid: user.uid,
      tipo: "paciente",
      ativo: true,
      senhaTemporaria: senhaTemporaria, // Salvar para referência
      precisaTrocarSenha: true,
      criadoEm: new Date(),
    });
    
    return {
      success: true,
      uid: user.uid,
      senhaTemporaria: senhaTemporaria
    };
    
  } catch (error) {
    console.error('Erro ao criar usuário:', error);
    
    if (error.code === 'auth/email-already-in-use') {
      return {
        success: false,
        error: 'Email já está em uso no sistema'
      };
    }
    return {
      success: false,
      error: 'Erro ao criar usuário: ' + error.message
    };
  }
};




const enviarEmailEmailJS = async (email, nomeCompleto, senha) => {
  try {
    
    const emailjsConfig = {
      serviceId: 'service_0bm2swk',       
      templateId: 'template_v2b9bii',     
      publicKey: 'TxuiIK09NoSGUXtfi',     
    };

    const templateParams = {
      email: email,                  // ← Para o campo "To Email" do template
      nome: nomeCompleto,            // ← Para o subject do template
      nome_completo: nomeCompleto,   // ← Para o HTML do template
      email_paciente: email,         // ← Para o HTML do template  
      senha_temporaria: senha,       // ← Para o HTML do template
    };

    // CÓDIGO DE ENVIO ATIVADO:
    const result = await emailjs.send(
      emailjsConfig.serviceId,
      emailjsConfig.templateId,
      templateParams,
      emailjsConfig.publicKey
    );
    
    console.log('Email enviado com sucesso via EmailJS!');
    console.log('Resultado:', result);
    return { success: true };
    
   
    
  } catch (error) {
    console.error('Erro EmailJS:', error);
    return { success: false, error: 'Erro ao enviar via EmailJS' };
  }
};

// TEMPLATE HTML PROFISSIONAL PARA EMAILS
const criarTemplateEmailProfissional = (nomeCompleto, email, senha) => {
  return `
<div style="font-family: system-ui, sans-serif, Arial; font-size: 16px; background-color: #fff8f1">
  <div style="max-width: 600px; margin: auto; padding: 16px">
    
    <div style="text-align: center; margin-bottom: 24px">
      <div style="display: inline-block; background-color: #1A2253; color: white; padding: 12px 24px; border-radius: 8px; font-size: 18px; font-weight: bold">
         Sistema Hospitalar
      </div>
    </div>

    <p>Olá <strong>${nomeCompleto}</strong>,</p>

    <p>Bem-vindo ao Sistema Hospitalar! Sua pré-entrada foi registrada com sucesso e você já pode acessar nossa plataforma.</p>

    <p>Sua conta foi criada automaticamente e você está pronto para explorar todos os recursos disponíveis para pacientes.</p>

    <div style="background-color: #e8f4fd; border-left: 4px solid #1A2253; padding: 16px; margin: 24px 0; border-radius: 4px">
      <h3 style="margin: 0 0 12px 0; color: #1A2253"> Suas Credenciais de Acesso:</h3>
      <p style="margin: 8px 0"><strong>Email:</strong> ${email}</p>
      <p style="margin: 8px 0"><strong>Senha Temporária:</strong> <code style="background: #f0f0f0; padding: 4px 8px; border-radius: 3px; font-family: monospace">${senha}</code></p>
    </div>

    <p style="text-align: center">
      <a
        style="
          display: inline-block;
          text-decoration: none;
          outline: none;
          color: #fff;
          background-color: #1A2253;
          padding: 12px 24px;
          border-radius: 6px;
          font-weight: bold;
        "
        href="http://localhost:8081"
        target="_blank"
      >
        Acessar Sistema Hospitalar
      </a>
    </p>

    <div style="background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 12px; border-radius: 4px; margin: 20px 0">
      <p style="margin: 0; color: #856404"><strong> Importante:</strong> Por segurança, você será solicitado a criar uma nova senha no primeiro acesso.</p>
    </div>

    <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #ddd">
      <h4 style="color: #1A2253; margin-bottom: 8px">Como acessar:</h4>
      <ol style="padding-left: 20px">
        <li>Clique no botão "Acessar Sistema" acima</li>
        <li>Selecione "PACIENTE" na tela inicial</li>
        <li>Digite seu email e senha temporária</li>
        <li>Crie uma nova senha segura quando solicitado</li>
      </ol>
    </div>

    <p>
      Se você tiver alguma dúvida ou precisar de ajuda, nossa equipe de suporte está disponível em
      <a href="mailto:suporte@hospital.com" style="text-decoration: none; outline: none; color: #1A2253">suporte@hospital.com</a>.
      Estamos aqui para ajudá-lo em cada etapa!
    </p>

    <p>Atenciosamente,<br /><strong>Equipe do Sistema Hospitalar</strong></p>

    <div style="margin-top: 32px; padding-top: 16px; border-top: 1px solid #eee; font-size: 12px; color: #666; text-align: center">
      <p>Este email foi enviado automaticamente pelo Sistema Hospitalar.</p>
      <p>Se você não solicitou este acesso, entre em contato conosco imediatamente.</p>
    </div>

  </div>
</div>
  `;
};

// OPÇÃO 2: SENDGRID (API REST) - COM TEMPLATE ATUALIZADO
const enviarEmailSendGrid = async (email, nomeCompleto, senha) => {
  try {
    const apiKey = 'SUA_API_KEY_SENDGRID'; // Configure em sendgrid.com
    
    const dados = {
      personalizations: [{
        to: [{ email: email }],
        subject: 'Bem-vindo ao Sistema Hospitalar - Suas Credenciais'
      }],
      from: { email: 'hospital@seudominio.com' }, // Precisa ser verificado no SendGrid
      content: [{
        type: 'text/html',
        value: criarTemplateEmailProfissional(nomeCompleto, email, senha)
      }]
    };

    const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(dados)
    });

    if (response.ok) {
      console.log(' Email enviado com sucesso via SendGrid!');
      return { success: true };
    } else {
      throw new Error('Erro na API SendGrid');
    }
    
  } catch (error) {
    console.error('Erro SendGrid:', error);
    return { success: false, error: 'Erro ao enviar via SendGrid' };
  }
};

// OPÇÃO 3: MAILGUN (API REST) - COM TEMPLATE ATUALIZADO
const enviarEmailMailgun = async (email, nomeCompleto, senha) => {
  try {
    const apiKey = 'SUA_API_KEY_MAILGUN';
    const dominio = 'SEU_DOMINIO_MAILGUN';
    
    const formData = new FormData();
    formData.append('from', 'Sistema Hospitalar <hospital@seudominio.com>');
    formData.append('to', email);
    formData.append('subject', 'Bem-vindo ao Sistema Hospitalar - Suas Credenciais');
    formData.append('html', criarTemplateEmailProfissional(nomeCompleto, email, senha));

    const response = await fetch(`https://api.mailgun.net/v3/${dominio}/messages`, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${btoa(`api:${apiKey}`)}`
      },
      body: formData
    });

    if (response.ok) {
      console.log(' Email enviado com sucesso via Mailgun!');
      return { success: true };
    } else {
      throw new Error('Erro na API Mailgun');
    }
    
  } catch (error) {
    console.error('Erro Mailgun:', error);
    return { success: false, error: 'Erro ao enviar via Mailgun' };
  }
};

// FUNÇÃO PRINCIPAL - ESCOLHA QUAL USAR:
const enviarEmailCredenciais = async (email, nomeCompleto, senha) => {
  // ESCOLHA UMA OPÇÃO:
  
  // return await enviarEmailEmailJS(email, nomeCompleto, senha);    // ← Mais fácil
  // return await enviarEmailSendGrid(email, nomeCompleto, senha);   // ← Mais profissional  
  // return await enviarEmailMailgun(email, nomeCompleto, senha);    // ← Mais emails gratuitos
  
  // POR ENQUANTO, APENAS LOG (remover após configurar um provedor):
  return await enviarEmailEmailJS(email, nomeCompleto, senha);
};

// FUNÇÃO PARA CRIAR USUÁRIO QUANDO MÉDICO VALIDAR A ENTRADA
export const criarUsuarioNaValidacao = async (preEntradaId, dadosComplementares = {}) => {
  try {
    console.log('Criando usuário na validação da pré-entrada:', preEntradaId);
    
    // 1. Buscar dados da pré-entrada
    const preEntradaDoc = await getDoc(doc(db, "preEntradas", preEntradaId));
    if (!preEntradaDoc.exists()) {
      return { success: false, error: 'Pré-entrada não encontrada' };
    }
    
    const preEntradaData = preEntradaDoc.data();
    
    // 2. Se usuário já foi criado, não criar novamente
    if (preEntradaData.usuarioJaCriado || preEntradaData.pacienteUid) {
      return { 
        success: true, 
        uid: preEntradaData.pacienteUid,
        usuarioExistia: true,
        message: 'Usuário já existia no sistema'
      };
    }
    
    // 3. Verificar se email foi fornecido
    const email = dadosComplementares.email || preEntradaData.email;
    if (!email || !email.includes('@')) {
      return { 
        success: false, 
        error: 'Email válido é necessário para criar conta do paciente' 
      };
    }
    
    // 4. Criar usuário
    const nomeCompleto = dadosComplementares.nomeCompleto || preEntradaData.nomeCompleto;
    const resultUsuario = await criarUsuarioPaciente(email, nomeCompleto);
    
    if (!resultUsuario.success) {
      return resultUsuario;
    }
    
    // 5. Atualizar pré-entrada com UID do usuário criado
    await updateDoc(doc(db, "preEntradas", preEntradaId), {
      pacienteUid: resultUsuario.uid,
      usuarioJaCriado: true,
      emailCriacao: email,
      dataCreationUsuario: new Date()
    });
    
    // 6. Enviar email com credenciais
    const resultEmail = await enviarEmailCredenciais(email, nomeCompleto, resultUsuario.senhaTemporaria);
    
    console.log('*** USUARIO CRIADO NA VALIDACAO - CREDENCIAIS PARA TESTES ***');
    console.log('EMAIL:', email);
    console.log('SENHA:', resultUsuario.senhaTemporaria);
    console.log('EMAIL ENVIADO:', resultEmail.success);
    console.log('*************************************************************');
    
    return {
      success: true,
      uid: resultUsuario.uid,
      senhaTemporaria: resultUsuario.senhaTemporaria,
      emailEnviado: resultEmail.success,
      usuarioExistia: false,
      message: 'Usuário criado com sucesso na validação'
    };
    
  } catch (error) {
    console.error('Erro ao criar usuário na validação:', error);
    return {
      success: false,
      error: 'Erro ao criar usuário: ' + error.message
    };
  }
};

// 1. CRIAR NOVA PRÉ-ENTRADA (VERSÃO PARA EMERGÊNCIAS)
export const criarPreEntrada = async (dadosPreEntrada, criadoPorUid) => {
  try {
    console.log('Iniciando criação de pré-entrada (SISTEMA FLEXÍVEL)...');
    console.log('criadoPorUid recebido:', criadoPorUid);
    console.log('dadosPreEntrada recebidos:', dadosPreEntrada);
    
    // 1. Verificar médico responsável
    const medicoResponsavel = dadosPreEntrada.medicoResponsavel || criadoPorUid;
    
    console.log('Médico responsável definido como:', medicoResponsavel);
    
    if (!medicoResponsavel) {
      return {
        success: false,
        error: 'ID do médico responsável não foi fornecido'
      };
    }

    // 2. Verificar se paciente já existe (apenas se email fornecido)
    let pacienteExistente = null;
    let pacienteUid = null;
    let usuarioJaExiste = false;

    if (dadosPreEntrada.email && dadosPreEntrada.email.includes('@')) {
      try {
        console.log('Verificando se paciente já existe...');
        
        // Buscar na coleção pacientes
        const pacientesQuery = query(
          collection(db, "pacientes"), 
          where("email", "==", dadosPreEntrada.email)
        );
        const pacientesSnapshot = await getDocs(pacientesQuery);
        
        if (!pacientesSnapshot.empty) {
          pacienteExistente = pacientesSnapshot.docs[0].data();
          pacienteUid = pacienteExistente.uid;
          usuarioJaExiste = true;
          console.log('✅ Paciente existente encontrado:', pacienteExistente.nome);
        } else {
          // Tentar na coleção usuarios
          const usuariosQuery = query(
            collection(db, "usuarios"), 
            where("email", "==", dadosPreEntrada.email),
            where("tipo", "==", "paciente")
          );
          const usuariosSnapshot = await getDocs(usuariosQuery);
          
          if (!usuariosSnapshot.empty) {
            pacienteExistente = usuariosSnapshot.docs[0].data();
            pacienteUid = pacienteExistente.uid;
            usuarioJaExiste = true;
            console.log('✅ Paciente existente encontrado na coleção usuarios');
          }
        }
      } catch (error) {
        console.warn('Erro ao buscar paciente existente:', error);
      }
    }

    // 3. DECISÃO INTELIGENTE: Criar usuário ou usar existente
    let resultUsuario = null;
    let emailEnviado = false;

    if (!usuarioJaExiste && dadosPreEntrada.email && dadosPreEntrada.email.includes('@')) {
      // CRIAR USUÁRIO para paciente novo (EMERGÊNCIA)
      console.log('🆕 Criando novo usuário para emergência...');
      resultUsuario = await criarUsuarioPaciente(
        dadosPreEntrada.email, 
        dadosPreEntrada.nomeCompleto
      );
      
      if (resultUsuario.success) {
        pacienteUid = resultUsuario.uid;
        usuarioJaExiste = true;
        
        // Enviar email com credenciais
        const resultEmail = await enviarEmailCredenciais(
          dadosPreEntrada.email,
          dadosPreEntrada.nomeCompleto,
          resultUsuario.senhaTemporaria
        );
        emailEnviado = resultEmail.success;
        
        console.log('USUARIO CRIADO COM SUCESSO PARA EMERGENCIA');
        console.log('Email enviado:', emailEnviado);
        console.log('*** CREDENCIAIS PARA TESTES ***');
        console.log('EMAIL:', dadosPreEntrada.email);
        console.log('SENHA:', resultUsuario.senhaTemporaria);
        console.log('********************************');
      } else {
        // Se falhar ao criar usuário (ex: email já existe), continuar sem usuário
        console.warn('⚠️ Falha ao criar usuário, continuando sem usuário:', resultUsuario.error);
      }
    } else if (usuarioJaExiste) {
      console.log('✅ Usando paciente existente, não criando novo usuário');
    } else {
      console.log('📝 Sem email fornecido, criando entrada sem usuário');
    }

    // 4. Criar documento pré-entrada
    const preEntradaData = {
      // Dados básicos do paciente
      nomeCompleto: dadosPreEntrada.nomeCompleto || '',
      cpf: dadosPreEntrada.cpf || '',
      email: dadosPreEntrada.email || '',
      dataNascimento: dadosPreEntrada.dataNascimento || '',
      telefone: dadosPreEntrada.telefone || '',
      peso: dadosPreEntrada.peso || '',
      pressaoArterial: dadosPreEntrada.pressaoArterial || '',
      enfermaria: dadosPreEntrada.enfermaria || '',
      servicoNecessario: dadosPreEntrada.servicoNecessario || '',
      observacoes: dadosPreEntrada.observacoes || '',
      
      // Dados do sistema
      medicoResponsavel: medicoResponsavel,
      pacienteUid: pacienteUid, // Pode ser null se não tem email
      status: "aguardando_validacao",
      prioridade: dadosPreEntrada.prioridade || "normal",
      criadoPor: criadoPorUid,
      dataCriacao: new Date(),
      
      // Flags de controle
      pacienteExistia: !!pacienteExistente,
      usuarioJaCriado: usuarioJaExiste,
      dadosCompletos: !!(dadosPreEntrada.cpf && dadosPreEntrada.email && dadosPreEntrada.dataNascimento),
    };

    console.log('💾 Salvando pré-entrada no Firebase...');
    const docRef = await addDoc(collection(db, "preEntradas"), preEntradaData);
    console.log('✅ Pré-entrada criada com ID:', docRef.id);

    // 5. Atualizar dados de paciente existente se necessário
    if (pacienteExistente && pacienteUid) {
      try {
        console.log('📝 Atualizando dados do paciente existente...');
        const dadosParaAtualizar = {};
        
        if (dadosPreEntrada.cpf && !pacienteExistente.cpf) {
          dadosParaAtualizar.cpf = dadosPreEntrada.cpf;
        }
        if (dadosPreEntrada.telefone && !pacienteExistente.telefone) {
          dadosParaAtualizar.telefone = dadosPreEntrada.telefone;
        }
        if (dadosPreEntrada.dataNascimento && !pacienteExistente.dataNascimento) {
          dadosParaAtualizar.dataNascimento = dadosPreEntrada.dataNascimento;
        }
        
        if (Object.keys(dadosParaAtualizar).length > 0) {
          dadosParaAtualizar.atualizadoEm = new Date();
          
          await updateDoc(doc(db, "pacientes", pacienteUid), dadosParaAtualizar);
          console.log('✅ Dados do paciente atualizados:', dadosParaAtualizar);
        }
      } catch (error) {
        console.warn('⚠️ Erro ao atualizar paciente:', error);
      }
    }

    // 6. Retorno inteligente
    const tipoOperacao = usuarioJaExiste ? 
      (pacienteExistente ? 'paciente_existente' : 'usuario_criado_emergencia') : 
      'entrada_sem_usuario';

    let message = '';
    let observacao = '';

    switch (tipoOperacao) {
      case 'paciente_existente':
        message = `Pré-entrada criada para paciente existente: ${pacienteExistente.nome || pacienteExistente.nomeCompleto}`;
        observacao = 'Dados completados com informações do cadastro existente';
        break;
      case 'usuario_criado_emergencia':
        message = `Usuário criado para emergência: ${dadosPreEntrada.nomeCompleto}`;
        observacao = emailEnviado ? 'Credenciais enviadas por email' : 'Usuário criado, erro no envio do email';
        break;
      case 'entrada_sem_usuario':
        message = 'Pré-entrada salva sem criar usuário';
        observacao = 'Usuário será criado na validação (se email for fornecido)';
        break;
    }

    return {
      success: true,
      id: docRef.id,
      pacienteUid: pacienteUid,
      pacienteExistia: !!pacienteExistente,
      usuarioCriado: !!resultUsuario?.success,
      emailEnviado: emailEnviado,
      tipoOperacao: tipoOperacao,
      message: message,
      observacao: observacao,
      // Incluir credenciais se usuário foi criado
      ...(resultUsuario?.success && {
        credenciais: {
          email: dadosPreEntrada.email,
          senha: resultUsuario.senhaTemporaria
        }
      })
    };
    
  } catch (error) {
    console.error("Erro ao criar pré-entrada:", error);
    return {
      success: false,
      error: "Erro ao salvar pré-entrada: " + error.message,
    };
  }
};

// 2. BUSCAR PRÉ-ENTRADAS DO MÉDICO
export const getPreEntradasDoMedico = async (medicoId) => {
  try {
    console.log('getPreEntradasDoMedico - medicoId recebido:', medicoId);
    
    const q = query(
      collection(db, "preEntradas"),
      where("medicoResponsavel", "==", medicoId)
    );

    console.log('Executando query no Firebase...');
    const querySnapshot = await getDocs(q);
    console.log('Query executada, documentos encontrados:', querySnapshot.size);
    
    const preEntradas = [];

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      console.log('Documento encontrado:', doc.id, data);
      preEntradas.push({
        id: doc.id,
        ...data,
      });
    });

    // Ordenar por data de criação (mais recente primeiro) - feito no JavaScript
    preEntradas.sort((a, b) => {
      const dataA = a.dataCriacao?.toDate() || new Date(0);
      const dataB = b.dataCriacao?.toDate() || new Date(0);
      return dataB - dataA; // Ordem decrescente
    });

    console.log('Total de pré-entradas processadas:', preEntradas.length);
    return {
      success: true,
      preEntradas: preEntradas,
    };
  } catch (error) {
    console.error('Erro completo na getPreEntradasDoMedico:', error);
    return {
      success: false,
      error: "Erro ao buscar pré-entradas: " + error.message,
    };
  }
};

// 3. BUSCAR TODAS PRÉ-ENTRADAS (ADMIN)
export const getTodasPreEntradas = async () => {
  try {
    const q = query(collection(db, "preEntradas"));

    const querySnapshot = await getDocs(q);
    const preEntradas = [];

    querySnapshot.forEach((doc) => {
      preEntradas.push({
        id: doc.id,
        ...doc.data(),
      });
    });

    // Ordenar por data de criação (mais recente primeiro)
    preEntradas.sort((a, b) => {
      const dataA = a.dataCriacao?.toDate() || new Date(0);
      const dataB = b.dataCriacao?.toDate() || new Date(0);
      return dataB - dataA;
    });

    return {
      success: true,
      preEntradas: preEntradas,
    };
  } catch (error) {
    return {
      success: false,
      error: "Erro ao buscar pré-entradas",
    };
  }
};

// 4. ATUALIZAR STATUS DA PRÉ-ENTRADA
export const atualizarStatusPreEntrada = async (preEntradaId, novoStatus) => {
  try {
    const docRef = doc(db, "preEntradas", preEntradaId);
    await updateDoc(docRef, {
      status: novoStatus,
      atualizadoEm: new Date(),
    });

    return {
      success: true,
    };
  } catch (error) {
    return {
      success: false,
      error: "Erro ao atualizar status",
    };
  }
};

// FUNÇÃO PARA COMPLETAR DADOS DE PRÉ-ENTRADA E CRIAR USUÁRIO
export const completarDadosPreEntrada = async (preEntradaId, dadosComplementares) => {
  try {
    console.log('Completando dados da pré-entrada:', preEntradaId);
    console.log('Dados complementares recebidos:', dadosComplementares);
    
    // 1. Buscar a pré-entrada existente
    const preEntradaDoc = await getDoc(doc(db, "preEntradas", preEntradaId));
    if (!preEntradaDoc.exists()) {
      return { success: false, error: 'Pré-entrada não encontrada' };
    }
    
    const preEntradaData = preEntradaDoc.data();
    
    // 2. Verificar se já tem usuário criado
    if (preEntradaData.usuarioJaCriado || preEntradaData.pacienteUid) {
      return { 
        success: false, 
        error: 'Usuário já foi criado para esta pré-entrada' 
      };
    }
    
    // 3. Validar email obrigatório
    if (!dadosComplementares.email || !dadosComplementares.email.includes('@')) {
      return { 
        success: false, 
        error: 'Email válido é obrigatório para criar conta do paciente' 
      };
    }
    
    // 4. Preparar dados completos para atualização
    const dadosParaAtualizar = {
      email: dadosComplementares.email.trim().toLowerCase(),
      cpf: dadosComplementares.cpf || preEntradaData.cpf || '',
      dataNascimento: dadosComplementares.dataNascimento || preEntradaData.dataNascimento || '',
      telefone: dadosComplementares.telefone || preEntradaData.telefone || '',
      peso: dadosComplementares.peso || preEntradaData.peso || '',
      pressaoArterial: dadosComplementares.pressaoArterial || preEntradaData.pressaoArterial || '',
      dadosCompletos: true,
      dataAtualizacao: new Date()
    };
    
    // 5. Criar usuário para o paciente
    const resultUsuario = await criarUsuarioPaciente(
      dadosComplementares.email, 
      preEntradaData.nomeCompleto
    );
    
    if (!resultUsuario.success) {
      return {
        success: false,
        error: 'Erro ao criar usuário: ' + resultUsuario.error
      };
    }
    
    // 6. Atualizar pré-entrada com dados completos e UID do usuário
    dadosParaAtualizar.pacienteUid = resultUsuario.uid;
    dadosParaAtualizar.usuarioJaCriado = true;
    dadosParaAtualizar.emailCriacao = dadosComplementares.email;
    dadosParaAtualizar.dataCreationUsuario = new Date();
    
    await updateDoc(doc(db, "preEntradas", preEntradaId), dadosParaAtualizar);
    
    // 7. Enviar email com credenciais
    const resultEmail = await enviarEmailCredenciais(
      dadosComplementares.email,
      preEntradaData.nomeCompleto,
      resultUsuario.senhaTemporaria
    );
    
    console.log('*** DADOS COMPLETADOS E USUARIO CRIADO - CREDENCIAIS PARA TESTES ***');
    console.log('PRE-ENTRADA ID:', preEntradaId);
    console.log('EMAIL:', dadosComplementares.email);
    console.log('SENHA:', resultUsuario.senhaTemporaria);
    console.log('EMAIL ENVIADO:', resultEmail.success);
    console.log('USUARIO UID:', resultUsuario.uid);
    console.log('*********************************************************************');
    
    return {
      success: true,
      pacienteUid: resultUsuario.uid,
      senhaTemporaria: resultUsuario.senhaTemporaria,
      emailEnviado: resultEmail.success,
      message: 'Dados completados e usuário criado com sucesso',
      credenciais: {
        email: dadosComplementares.email,
        senha: resultUsuario.senhaTemporaria
      }
    };
    
  } catch (error) {
    console.error('Erro ao completar dados da pré-entrada:', error);
    return {
      success: false,
      error: 'Erro ao completar dados: ' + error.message
    };
  }
};

// FUNÇÃO PARA BUSCAR PRÉ-ENTRADAS SEM USUÁRIO CRIADO
export const getPreEntradasSemUsuario = async (medicoId) => {
  try {
    console.log('Buscando pré-entradas sem usuário para médico:', medicoId);
    
    const q = query(
      collection(db, "preEntradas"),
      where("medicoResponsavel", "==", medicoId),
      where("usuarioJaCriado", "==", false)
    );

    const querySnapshot = await getDocs(q);
    const preEntradasSemUsuario = [];

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      preEntradasSemUsuario.push({
        id: doc.id,
        ...data,
      });
    });

    // Ordenar por data de criação (mais recente primeiro)
    preEntradasSemUsuario.sort((a, b) => {
      const dataA = a.dataCriacao?.toDate() || new Date(0);
      const dataB = b.dataCriacao?.toDate() || new Date(0);
      return dataB - dataA;
    });

    console.log(`${preEntradasSemUsuario.length} pré-entradas sem usuário encontradas`);
    
    return {
      success: true,
      preEntradas: preEntradasSemUsuario,
    };
  } catch (error) {
    console.error('Erro ao buscar pré-entradas sem usuário:', error);
    return {
      success: false,
      error: "Erro ao buscar pré-entradas: " + error.message,
      preEntradas: []
    };
  }
};

// 5. BUSCAR PRÉ-ENTRADA POR CPF (PARA PACIENTE)
export const getPreEntradaPorCpf = async (cpf) => {
  try {
    const q = query(collection(db, "preEntradas"), where("cpf", "==", cpf));

    const querySnapshot = await getDocs(q);
    const preEntradas = [];

    querySnapshot.forEach((doc) => {
      preEntradas.push({
        id: doc.id,
        ...doc.data(),
      });
    });

    return {
      success: true,
      preEntradas: preEntradas,
    };
  } catch (error) {
    return {
      success: false,
      error: "Erro ao buscar pré-entrada",
    };
  }
};

