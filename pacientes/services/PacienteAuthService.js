import {
  collection,
  addDoc,
  getDocs,
  doc,
  getDoc,
  updateDoc,
  query,
  where,
  setDoc
} from "firebase/firestore";
import { 
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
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

// FUNÇÃO AUXILIAR - ENVIAR EMAIL COM CREDENCIAIS
const enviarEmailCredenciais = async (email, nomeCompleto, senha) => {
  try {
    console.log('Enviando email de credenciais para:', email);
    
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
    
    console.log('Email enviado com sucesso via EmailJS!');
    console.log('Resultado:', result);
    return { success: true };
    
  } catch (error) {
    console.error('Erro ao enviar email:', error);
    return { 
      success: false, 
      error: 'Erro ao enviar email com credenciais' 
    };
  }
};

// VERIFICAR SE PACIENTE JÁ EXISTE (por email ou número de utente)
const verificarPacienteExistente = async (email, numeroUtente) => {
  try {
    console.log('Verificando paciente existente:', { email, numeroUtente });

    // Verificar na coleção "pacientes" por email
    const pacientesQueryEmail = query(
      collection(db, "pacientes"),
      where("email", "==", email)
    );
    const pacientesSnapshotEmail = await getDocs(pacientesQueryEmail);

    if (!pacientesSnapshotEmail.empty) {
      const pacienteDoc = pacientesSnapshotEmail.docs[0];
      return {
        existe: true,
        tipo: 'completar_cadastro',
        dados: { id: pacienteDoc.id, ...pacienteDoc.data() }
      };
    }

    // Verificar na coleção "pacientes" por número de utente  
    if (numeroUtente) {
      const pacientesQueryUtente = query(
        collection(db, "pacientes"),
        where("numeroUtente", "==", numeroUtente)
      );
      const pacientesSnapshotUtente = await getDocs(pacientesQueryUtente);

      if (!pacientesSnapshotUtente.empty) {
        const pacienteDoc = pacientesSnapshotUtente.docs[0];
        return {
          existe: true,
          tipo: 'completar_cadastro',
          dados: { id: pacienteDoc.id, ...pacienteDoc.data() }
        };
      }
    }

    // Verificar na coleção "usuarios" 
    const usuariosQueryEmail = query(
      collection(db, "usuarios"),
      where("email", "==", email),
      where("tipo", "==", "paciente")
    );
    const usuariosSnapshotEmail = await getDocs(usuariosQueryEmail);

    if (!usuariosSnapshotEmail.empty) {
      const usuarioDoc = usuariosSnapshotEmail.docs[0];
      return {
        existe: true,
        tipo: 'completar_cadastro',
        dados: { id: usuarioDoc.id, ...usuarioDoc.data() }
      };
    }

    return { existe: false, tipo: 'cadastro_novo' };

  } catch (error) {
    console.error('Erro ao verificar paciente existente:', error);
    return { existe: false, tipo: 'cadastro_novo' };
  }
};

// CADASTRO DE PACIENTE (NOVO OU COMPLETAR EXISTENTE)
export const cadastrarPaciente = async (dadosCadastro) => {
  try {
    console.log('Iniciando cadastro/complemento de paciente:', dadosCadastro);

    const { nome, numeroUtente, telefone, email } = dadosCadastro;

    // 1. Verificar se paciente já existe
    const verificacao = await verificarPacienteExistente(email, numeroUtente);
    console.log('Resultado da verificação:', verificacao);

    // 2. Gerar senha temporária
    const senhaTemporaria = gerarSenhaTemporaria();
    console.log('Senha temporária gerada:', senhaTemporaria);

    let uid = null;
    let isNovoUsuario = false;

    // 3. Criar/atualizar usuário no Authentication
    if (verificacao.existe && verificacao.dados.uid) {
      // Usuário já tem conta no Authentication
      uid = verificacao.dados.uid;
      console.log('Usuário já existe no Authentication:', uid);
    } else {
      // Criar novo usuário no Authentication
      console.log('Criando novo usuário no Authentication...');
      const userCredential = await createUserWithEmailAndPassword(auth, email, senhaTemporaria);
      uid = userCredential.user.uid;
      isNovoUsuario = true;
      console.log('Novo usuário criado:', uid);
    }

    // 4. Preparar dados do paciente
    const dadosPaciente = {
      nome: nome,
      email: email,
      numeroUtente: numeroUtente,
      telefone: telefone,
      uid: uid,
      tipo: "paciente",
      ativo: true,
      precisaTrocarSenha: true,
      criadoEm: new Date(),
      atualizadoEm: new Date()
    };

    // Se é senha nova, adicionar informações
    if (isNovoUsuario) {
      dadosPaciente.senhaTemporaria = senhaTemporaria;
    }

    // 5. Salvar/atualizar na coleção "pacientes"
    if (verificacao.existe && verificacao.dados.id) {
      // Atualizar paciente existente
      console.log('Atualizando paciente existente:', verificacao.dados.id);
      await updateDoc(doc(db, "pacientes", verificacao.dados.id), {
        ...dadosPaciente,
        completadoEm: new Date()
      });
    } else {
      // Criar novo documento na coleção pacientes
      console.log('Criando novo documento na coleção pacientes...');
      await setDoc(doc(db, "pacientes", uid), dadosPaciente);
    }

    // 6. Salvar/atualizar na coleção "usuarios" (para padronização)
    const dadosUsuario = {
      ...dadosPaciente,
      nomeCompleto: nome
    };

    await setDoc(doc(db, "usuarios", uid), dadosUsuario);
    console.log('Dados salvos na coleção usuarios');

    // 7. Enviar email com credenciais (apenas se senha nova)
    let emailEnviado = false;
    if (isNovoUsuario) {
      const resultEmail = await enviarEmailCredenciais(email, nome, senhaTemporaria);
      emailEnviado = resultEmail.success;
      console.log('Email enviado:', emailEnviado);
    }

    // 8. Fazer logout para não manter logado automaticamente
    if (isNovoUsuario) {
      await signOut(auth);
    }

    return {
      success: true,
      uid: uid,
      tipo: verificacao.existe ? 'cadastro_completado' : 'cadastro_criado',
      emailEnviado: emailEnviado,
      message: verificacao.existe 
        ? 'Cadastro completado com sucesso! Use suas credenciais existentes para fazer login.'
        : 'Cadastro criado com sucesso! Verifique seu email para receber as credenciais de acesso.'
    };

  } catch (error) {
    console.error('Erro no cadastro de paciente:', error);
    
    let mensagem = 'Erro ao processar cadastro';
    
    if (error.code === 'auth/email-already-in-use') {
      mensagem = 'Este email já está em uso. Tente fazer login ou use outro email.';
    } else if (error.code === 'auth/invalid-email') {
      mensagem = 'Email inválido.';
    } else if (error.code === 'auth/weak-password') {
      mensagem = 'Senha muito fraca.';
    }

    return {
      success: false,
      error: mensagem
    };
  }
};

// LOGIN DE PACIENTE - VERSÃO ROBUSTA
export const loginPaciente = async (email, senha) => {
  try {
    console.log('🔐 Tentando login do paciente:', email);

    const userCredential = await signInWithEmailAndPassword(auth, email, senha);
    const user = userCredential.user;
    
    console.log(' Autenticação Firebase bem-sucedida. UID:', user.uid);

    // ESTRATÉGIA 1: Buscar na coleção "pacientes" por UID
    console.log(' Buscando na coleção "pacientes" por UID...');
    const pacienteDoc = await getDoc(doc(db, "pacientes", user.uid));

    if (pacienteDoc.exists()) {
      const pacienteData = pacienteDoc.data();
      console.log(' Dados encontrados na coleção "pacientes":', pacienteData);

      if (pacienteData.ativo === false) {
        throw new Error("Conta de paciente inativa");
      }

      return {
        success: true,
        user: user,
        paciente: pacienteData,
        fonte: 'pacientes'
      };
    }

    console.log(' Não encontrado na coleção "pacientes" por UID');

    // ESTRATÉGIA 2: Buscar na coleção "usuarios" por UID
    console.log(' Buscando na coleção "usuarios" por UID...');
    const usuarioDoc = await getDoc(doc(db, "usuarios", user.uid));

    if (usuarioDoc.exists()) {
      const usuarioData = usuarioDoc.data();
      console.log(' Dados encontrados na coleção "usuarios":', usuarioData);

      if (usuarioData.tipo === 'paciente') {
        return {
          success: true,
          user: user,
          paciente: usuarioData,
          fonte: 'usuarios'
        };
      } else {
        console.log(' Usuário encontrado mas tipo não é "paciente":', usuarioData.tipo);
      }
    }

    console.log(' Não encontrado na coleção "usuarios" por UID');

    // ESTRATÉGIA 3: Buscar por email nas coleções (caso UID não bata)
    console.log(' Buscando por email na coleção "pacientes"...');
    const pacientesQuery = query(
      collection(db, "pacientes"),
      where("email", "==", email)
    );
    const pacientesSnapshot = await getDocs(pacientesQuery);

    if (!pacientesSnapshot.empty) {
      const pacienteDoc = pacientesSnapshot.docs[0];
      const pacienteData = pacienteDoc.data();
      console.log(' Dados encontrados na coleção "pacientes" por email:', pacienteData);

      // Verificar se o UID bate (se não bater, pode ser problema de sincronização)
      if (pacienteData.uid && pacienteData.uid !== user.uid) {
        console.warn(' UID no Firestore diferente do UID do Auth. Auth:', user.uid, 'Firestore:', pacienteData.uid);
      }

      return {
        success: true,
        user: user,
        paciente: pacienteData,
        fonte: 'pacientes_por_email'
      };
    }

    console.log('⚠️ Não encontrado na coleção "pacientes" por email');

    // ESTRATÉGIA 4: Buscar por email na coleção "usuarios"
    console.log(' Buscando por email na coleção "usuarios"...');
    const usuariosQuery = query(
      collection(db, "usuarios"),
      where("email", "==", email),
      where("tipo", "==", "paciente")
    );
    const usuariosSnapshot = await getDocs(usuariosQuery);

    if (!usuariosSnapshot.empty) {
      const usuarioDoc = usuariosSnapshot.docs[0];
      const usuarioData = usuarioDoc.data();
      console.log(' Dados encontrados na coleção "usuarios" por email:', usuarioData);

      return {
        success: true,
        user: user,
        paciente: usuarioData,
        fonte: 'usuarios_por_email'
      };
    }

    console.log(' Paciente não encontrado em nenhuma coleção');

    // ESTRATÉGIA 5: Se não encontrou, criar registro básico (auto-fix)
    console.log(' Criando registro básico para paciente não encontrado...');
    
    const dadosBasicosPaciente = {
      nome: user.displayName || 'Paciente',
      email: email,
      uid: user.uid,
      tipo: "paciente",
      ativo: true,
      precisaTrocarSenha: true,
      criadoEm: new Date(),
      criadoAutomaticamente: true
    };

    // Salvar nas duas coleções
    await setDoc(doc(db, "pacientes", user.uid), dadosBasicosPaciente);
    await setDoc(doc(db, "usuarios", user.uid), dadosBasicosPaciente);

    console.log(' Registro básico criado para o paciente');

    return {
      success: true,
      user: user,
      paciente: dadosBasicosPaciente,
      fonte: 'criado_automaticamente'
    };

  } catch (error) {
    console.error(' Erro no login do paciente:', error);

    let mensagem = "Erro ao fazer login";

    if (error.code === "auth/user-not-found") {
      mensagem = "Usuário não encontrado no sistema";
    } else if (error.code === "auth/wrong-password") {
      mensagem = "Senha incorreta";
    } else if (error.code === "auth/invalid-email") {
      mensagem = "Email inválido";
    } else if (error.code === "auth/invalid-credential") {
      mensagem = "Email ou senha incorretos";
    } else if (error.code === "auth/too-many-requests") {
      mensagem = "Muitas tentativas. Tente novamente mais tarde";
    } else if (error.message) {
      mensagem = error.message;
    }

    return {
      success: false,
      error: mensagem,
    };
  }
};

// VERIFICAR SE PACIENTE ESTÁ LOGADO - VERSÃO ROBUSTA
export const getCurrentPaciente = () => {
  return new Promise((resolve) => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      unsubscribe();
      
      if (user) {
        try {
          console.log('getCurrentPaciente - Usuário autenticado:', user.uid);

          // ESTRATÉGIA 1: Buscar na coleção "pacientes" por UID
          const pacienteDoc = await getDoc(doc(db, "pacientes", user.uid));
          
          if (pacienteDoc.exists()) {
            console.log('getCurrentPaciente - Encontrado na coleção "pacientes" por UID');
            resolve({
              success: true,
              user: user,
              paciente: pacienteDoc.data()
            });
            return;
          }

          // ESTRATÉGIA 2: Buscar na coleção "usuarios" por UID
          const usuarioDoc = await getDoc(doc(db, "usuarios", user.uid));
          
          if (usuarioDoc.exists() && usuarioDoc.data().tipo === 'paciente') {
            console.log('getCurrentPaciente - Encontrado na coleção "usuarios" por UID');
            resolve({
              success: true,
              user: user,
              paciente: usuarioDoc.data()
            });
            return;
          }

          // ESTRATÉGIA 3: Buscar por email na coleção "pacientes" (caso UID não bata)
          console.log('getCurrentPaciente - Buscando por email na coleção "pacientes"...');
          const pacientesQuery = query(
            collection(db, "pacientes"),
            where("email", "==", user.email)
          );
          const pacientesSnapshot = await getDocs(pacientesQuery);

          if (!pacientesSnapshot.empty) {
            const pacienteDoc = pacientesSnapshot.docs[0];
            console.log('getCurrentPaciente - Encontrado na coleção "pacientes" por email');
            resolve({
              success: true,
              user: user,
              paciente: pacienteDoc.data()
            });
            return;
          }

          // ESTRATÉGIA 4: Buscar por email na coleção "usuarios"
          console.log('getCurrentPaciente - Buscando por email na coleção "usuarios"...');
          const usuariosQuery = query(
            collection(db, "usuarios"),
            where("email", "==", user.email),
            where("tipo", "==", "paciente")
          );
          const usuariosSnapshot = await getDocs(usuariosQuery);

          if (!usuariosSnapshot.empty) {
            const usuarioDoc = usuariosSnapshot.docs[0];
            console.log('getCurrentPaciente - Encontrado na coleção "usuarios" por email');
            resolve({
              success: true,
              user: user,
              paciente: usuarioDoc.data()
            });
            return;
          }

          console.log('getCurrentPaciente - Paciente não encontrado em nenhuma coleção');
          resolve({
            success: false,
            error: "Dados do paciente não encontrados no Firestore"
          });

        } catch (error) {
          console.error('getCurrentPaciente - Erro:', error);
          resolve({
            success: false,
            error: "Erro ao buscar dados do paciente: " + error.message
          });
        }
      } else {
        console.log('getCurrentPaciente - Usuário não está logado');
        resolve({
          success: false,
          error: "Usuário não está logado"
        });
      }
    });
  });
};

// LOGOUT DE PACIENTE
export const logoutPaciente = async () => {
  try {
    console.log('Fazendo logout do paciente...');
    await signOut(auth);
    console.log('Logout realizado com sucesso');
    return { success: true };
  } catch (error) {
    console.error('Erro no logout:', error);
    return {
      success: false,
      error: "Erro ao fazer logout: " + error.message,
    };
  }
};
