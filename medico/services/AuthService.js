import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { auth, db } from "../../firebase";

// Função auxiliar para garantir que médico tenha campo ativo
const garantirCampoAtivo = async (uid, medicoData) => {
  if (medicoData.ativo === undefined) {
    console.log('Campo ativo não encontrado para médico, definindo como true...');
    try {
      await updateDoc(doc(db, "medicos", uid), { ativo: true });
      return { ...medicoData, ativo: true };
    } catch (error) {
      console.error('Erro ao atualizar campo ativo:', error);
      return medicoData; // Retorna sem modificar se der erro
    }
  }
  return medicoData;
};

export const loginMedico = async (email, senha) => {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, senha);
    const user = userCredential.user;

    //BUSCAR DADOS DO MEDICO
    const medicoDoc = await getDoc(doc(db, "medicos", user.uid));

    if (!medicoDoc.exists()) {
      throw new Error("Medico não encontrado");
    } 
    let medicoData = medicoDoc.data();

    // Garantir que o campo ativo existe
    medicoData = await garantirCampoAtivo(user.uid, medicoData);

    // Verificar se médico está explicitamente inativo (padrão é ativo)
    if (medicoData.ativo === false) {
      throw new Error("Conta de médico inativa");
    }

    return {
      success: true,
      user: user,
      medico: medicoData,
    };
  } catch (error) {
    console.error('Erro completo do Firebase:', error);
    console.error('Código do erro:', error.code);
    console.error('Mensagem do erro:', error.message);
    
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
    } else {
      mensagem = `Erro: ${error.code || error.message}`;
    }
    
    return {
      success: false,
      error: mensagem,
    };
  }
};

//FUNCAO PARA PEGAR O PERFIL DO MEDICO LOGADO
export const getMedicoProfile = async (uid) => {
  try {
    const medicoDoc = await getDoc(doc(db, "medicos", uid));
    if (medicoDoc.exists()) {
      return {
        success: true,
        data: medicoDoc.data(),
      };
    } else {
      return {
        success: false,
        error: "Medico não encontrado",
      };
    }
  } catch (error) {
    return {
      success: false,
      error: "Erro ao buscar perfil do medico",
    };
  }
};

export const logoutMedico = async () => {
  try {
    console.log('logoutMedico - Iniciando logout...');
    console.log('Auth atual:', auth.currentUser ? 'Usuário logado' : 'Nenhum usuário');
    
    // Limpar cache antes do logout
    clearMedicoCache();
    
    await signOut(auth);
    
    console.log('logoutMedico - SignOut executado com sucesso');
    console.log('Auth após signOut:', auth.currentUser ? 'Ainda logado' : 'Deslogado');
    
    return { success: true };
  } catch (error) {
    console.error('logoutMedico - Erro:', error);
    return {
      success: false,
      error: "Erro ao fazer logout: " + error.message,
    };
  }
};

// Cache em memória para melhorar performance e evitar problemas de reload
let cachedMedicoData = null;
let cacheTimestamp = null;
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutos

//FUNCAO PARA VERIFICAR SE ESTÁ LOGADO (com cache melhorado)
export const getCurrentMedico = () => {
  return new Promise((resolve) => {
    // Verificar se há cache válido
    const agora = Date.now();
    if (cachedMedicoData && cacheTimestamp && (agora - cacheTimestamp) < CACHE_DURATION) {
      console.log('🚀 Usando dados do médico do cache (performance melhorada)');
      resolve(cachedMedicoData);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      unsubscribe();
      
      if (user) {
        try {
          console.log('🔍 Buscando dados do médico no Firestore...');
          // Buscar dados do médico no Firestore
          const medicoDoc = await getDoc(doc(db, "medicos", user.uid));
          
          if (medicoDoc.exists()) {
            const resultado = {
              success: true,
              user: user,
              medico: medicoDoc.data()
            };

            // Atualizar cache
            cachedMedicoData = resultado;
            cacheTimestamp = agora;
            
            console.log('✅ Dados do médico carregados e armazenados em cache');
            resolve(resultado);
          } else {
            resolve({
              success: false,
              error: "Dados do médico não encontrados no Firestore"
            });
          }
        } catch (error) {
          console.error('❌ Erro ao buscar dados do médico:', error);
          resolve({
            success: false,
            error: "Erro ao buscar dados do médico: " + error.message
          });
        }
      } else {
        console.log('⚠️ Usuário não está logado');
        resolve({
          success: false,
          error: "Usuário não está logado"
        });
      }
    });
  });
};

// Função para limpar cache (usar no logout)
export const clearMedicoCache = () => {
  console.log('🧹 Limpando cache do médico');
  cachedMedicoData = null;
  cacheTimestamp = null;
};

// Função para verificar se há usuário autenticado sem buscar dados completos (mais rápida)
export const isUserAuthenticated = () => {
  return new Promise((resolve) => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      unsubscribe();
      resolve(!!user);
    });
  });
};
