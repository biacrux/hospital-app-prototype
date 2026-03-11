import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  createUserWithEmailAndPassword
} from "firebase/auth";
import { 
  doc, 
  getDoc, 
  setDoc,
  collection,
  query,
  where,
  getDocs
} from "firebase/firestore";
import { auth, db } from "../../firebase";

// CREDENCIAIS DO ADMINISTRADOR HARDCODED (APENAS PARA TESTES)
const ADMIN_HARDCODED = {
  email: 'admin@hospital.com',
  senha: 'admin123',
  nome: 'Administrador Sistema'
};

// FUNÇÃO PARA CRIAR/VERIFICAR ADMINISTRADOR ÚNICO
export const inicializarAdminSistema = async () => {
  try {
    console.log('Inicializando administrador do sistema...');

    // Tentar fazer login com as credenciais hardcoded
    try {
      const userCredential = await signInWithEmailAndPassword(
        auth, 
        ADMIN_HARDCODED.email, 
        ADMIN_HARDCODED.senha
      );
      
      // Se conseguiu fazer login, admin já existe
      console.log('Admin já existe no sistema:', userCredential.user.uid);
      await signOut(auth); // Fazer logout imediatamente
      
      return {
        success: true,
        message: 'Administrador já configurado no sistema',
        adminExiste: true
      };
      
    } catch (loginError) {
      // Se falhou no login, admin não existe - criar agora
      console.log('Admin não existe, criando...');
      
      const userCredential = await createUserWithEmailAndPassword(
        auth, 
        ADMIN_HARDCODED.email, 
        ADMIN_HARDCODED.senha
      );
      const user = userCredential.user;

      console.log('Administrador criado no Authentication:', user.uid);

      // Criar documento do admin no Firestore
      const dadosAdmin = {
        nome: ADMIN_HARDCODED.nome,
        email: ADMIN_HARDCODED.email,
        uid: user.uid,
        tipo: "admin",
        nivel: "superadmin",
        ativo: true,
        criadoEm: new Date(),
        ultimoLogin: null,
        permissoes: {
          gerirMedicos: true,
          gerirPacientes: true,
          gerirEnfermarias: true,
          gerirServicos: true,
          configurarSistema: true,
          gerirAdministradores: true,
          visualizarRelatorios: true
        }
      };

      await setDoc(doc(db, "administradores", user.uid), dadosAdmin);
      console.log('Dados do admin salvos no Firestore');

      // Fazer logout para não manter logado
      await signOut(auth);

      return {
        success: true,
        message: 'Administrador criado com sucesso',
        adminExiste: false,
        admin: {
          nome: ADMIN_HARDCODED.nome,
          email: ADMIN_HARDCODED.email,
          uid: user.uid
        }
      };
    }

  } catch (error) {
    console.error('Erro ao inicializar admin:', error);

    let mensagem = "Erro ao inicializar administrador";

    if (error.code === "auth/weak-password") {
      mensagem = "Senha muito fraca";
    } else if (error.code === "auth/invalid-email") {
      mensagem = "Email inválido";
    } else {
      mensagem = `Erro: ${error.code || error.message}`;
    }

    return {
      success: false,
      error: mensagem
    };
  }
};

// LOGIN DE ADMINISTRADOR (SUPERADMIN HARDCODED + ADMINS SECUNDÁRIOS)
export const loginAdmin = async (email, senha) => {
  try {
    console.log('Tentando login administrativo:', email);

    // Fazer autenticação no Firebase Auth
    const userCredential = await signInWithEmailAndPassword(auth, email, senha);
    const user = userCredential.user;

    // Buscar dados do admin no Firestore
    const adminDoc = await getDoc(doc(db, "administradores", user.uid));
    
    if (!adminDoc.exists()) {
      await signOut(auth);
      return {
        success: false,
        error: 'Usuário não autorizado para acesso administrativo'
      };
    }

    const adminData = adminDoc.data();

    // Verificar se admin está ativo
    if (!adminData.ativo) {
      await signOut(auth);
      return {
        success: false,
        error: 'Conta administrativa desativada'
      };
    }

    // Verificar se é admin válido (superadmin ou admin secundário)
    if (adminData.tipo !== "admin") {
      await signOut(auth);
      return {
        success: false,
        error: 'Usuário não é administrador'
      };
    }

    // Para superadmin, verificar credenciais hardcoded
    if (adminData.nivel === "superadmin") {
      if (email.toLowerCase() !== ADMIN_HARDCODED.email || senha !== ADMIN_HARDCODED.senha) {
        await signOut(auth);
        return {
          success: false,
          error: 'Credenciais do administrador principal incorretas'
        };
      }
    }

    // Atualizar último login
    try {
      await setDoc(doc(db, "administradores", user.uid), {
        ...adminData,
        ultimoLogin: new Date()
      });
    } catch (updateError) {
      console.warn('Erro ao atualizar ultimo login:', updateError);
    }

    console.log('Login administrativo bem-sucedido');

    return {
      success: true,
      user: user,
      admin: adminData,
      message: `Bem-vindo, ${adminData.nome}!`,
      isSuperAdmin: adminData.nivel === "superadmin"
    };

  } catch (error) {
    console.error('Erro no login administrativo:', error);

    let mensagem = "Erro ao fazer login";

    if (error.code === "auth/user-not-found") {
      mensagem = "Administrador não encontrado no sistema";
    } else if (error.code === "auth/wrong-password") {
      mensagem = "Senha incorreta";
    } else if (error.code === "auth/invalid-email") {
      mensagem = "Email inválido";
    } else if (error.code === "auth/invalid-credential") {
      mensagem = "Credenciais incorretas";
    } else if (error.code === "auth/too-many-requests") {
      mensagem = "Muitas tentativas. Tente novamente mais tarde";
    } else {
      mensagem = `Erro: ${error.code || error.message}`;
    }

    return {
      success: false,
      error: mensagem
    };
  }
};

// LOGOUT DE ADMINISTRADOR
export const logoutAdmin = async () => {
  try {
    await signOut(auth);
    console.log('Logout administrativo realizado');
    
    return {
      success: true,
      message: 'Logout realizado com sucesso'
    };
  } catch (error) {
    console.error('Erro ao fazer logout:', error);
    return {
      success: false,
      error: 'Erro ao fazer logout: ' + error.message
    };
  }
};

// VERIFICAR SE USUÁRIO ESTÁ LOGADO COMO ADMIN
export const getCurrentAdmin = () => {
  return new Promise((resolve) => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      unsubscribe();
      
      if (user) {
        try {
          // Verificar se é administrador (superadmin ou secundário)
          const adminDoc = await getDoc(doc(db, "administradores", user.uid));
          
          if (adminDoc.exists()) {
            const adminData = adminDoc.data();
            
            if (adminData.ativo && adminData.tipo === "admin") {
              resolve({
                success: true,
                user: user,
                admin: adminData,
                isSuperAdmin: adminData.nivel === "superadmin"
              });
            } else {
              resolve({
                success: false,
                error: "Conta administrativa desativada ou não autorizada"
              });
            }
          } else {
            resolve({
              success: false,
              error: "Usuário não é administrador"
            });
          }
        } catch (error) {
          resolve({
            success: false,
            error: "Erro ao verificar dados do administrador: " + error.message
          });
        }
      } else {
        resolve({
          success: false,
          error: "Usuário não está logado"
        });
      }
    });
  });
};

// CRIAR ADMIN SECUNDÁRIO (APENAS O SUPERADMIN PODE FAZER)
export const criarAdminSecundario = async (emailNovoAdmin, nomeAdmin, criadoPorUid) => {
  try {
    console.log('Criando admin secundário:', emailNovoAdmin);

    // 1. Verificar se quem está criando é o superadmin
    const adminAtual = await getDoc(doc(db, "administradores", criadoPorUid));
    if (!adminAtual.exists() || adminAtual.data().nivel !== "superadmin") {
      return {
        success: false,
        error: 'Apenas o administrador principal pode criar novos administradores'
      };
    }

    // 2. Validar dados
    if (!emailNovoAdmin || !emailNovoAdmin.includes('@')) {
      return {
        success: false,
        error: 'Email válido é obrigatório'
      };
    }

    if (!nomeAdmin || nomeAdmin.trim().length < 2) {
      return {
        success: false,
        error: 'Nome deve ter pelo menos 2 caracteres'
      };
    }

    // 3. Verificar se já existe admin com esse email
    const adminsQuery = query(
      collection(db, "administradores"),
      where("email", "==", emailNovoAdmin.toLowerCase())
    );
    const existingAdmins = await getDocs(adminsQuery);

    if (!existingAdmins.empty) {
      return {
        success: false,
        error: 'Já existe um administrador com este email'
      };
    }

    // 3.1 Verificar se email já existe em outras coleções (médicos, pacientes)
    const medicosQuery = query(
      collection(db, "medicos"),
      where("email", "==", emailNovoAdmin.toLowerCase())
    );
    const existingMedicos = await getDocs(medicosQuery);

    if (!existingMedicos.empty) {
      return {
        success: false,
        error: 'Este email já está sendo usado por um médico no sistema'
      };
    }

    const pacientesQuery = query(
      collection(db, "pacientes"),
      where("email", "==", emailNovoAdmin.toLowerCase())
    );
    const existingPacientes = await getDocs(pacientesQuery);

    if (!existingPacientes.empty) {
      return {
        success: false,
        error: 'Este email já está sendo usado por um paciente no sistema'
      };
    }

    // 4. Gerar senha temporária
    const senhaTemporaria = Math.random().toString(36).slice(-10);

    // 5. Criar usuário no Authentication
    const userCredential = await createUserWithEmailAndPassword(
      auth, 
      emailNovoAdmin, 
      senhaTemporaria
    );
    const user = userCredential.user;

    console.log('Admin secundário criado no Authentication:', user.uid);

    // 6. Criar documento no Firestore
    const dadosNovoAdmin = {
      nome: nomeAdmin.trim(),
      email: emailNovoAdmin.toLowerCase(),
      uid: user.uid,
      tipo: "admin",
      nivel: "admin", // Não é superadmin
      ativo: true,
      criadoEm: new Date(),
      criadoPor: criadoPorUid,
      ultimoLogin: null,
      senhaTemporaria: senhaTemporaria,
      precisaTrocarSenha: true,
      permissoes: {
        gerirMedicos: true,
        gerirPacientes: true,
        gerirEnfermarias: true,
        gerirServicos: true,
        configurarSistema: false, // Não pode configurar sistema
        gerirAdministradores: false, // Não pode gerir outros admins
        visualizarRelatorios: true
      }
    };

    await setDoc(doc(db, "administradores", user.uid), dadosNovoAdmin);
    console.log('Dados do admin secundário salvos no Firestore');

    // 7. Fazer logout para não manter logado como o novo admin
    await signOut(auth);

    return {
      success: true,
      message: 'Administrador secundário criado com sucesso',
      admin: {
        nome: dadosNovoAdmin.nome,
        email: dadosNovoAdmin.email,
        uid: user.uid,
        senhaTemporaria: senhaTemporaria
      }
    };

  } catch (error) {
    console.error('Erro ao criar admin secundário:', error);

    let mensagem = "Erro ao criar administrador";

    if (error.code === "auth/email-already-in-use") {
      mensagem = "Este email já está sendo usado no sistema. Pode ser um médico, paciente ou admin existente.";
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

// LISTAR TODOS OS ADMINISTRADORES (APENAS SUPERADMIN)
export const listarTodosAdministradores = async (solicitanteUid) => {
  try {
    // Verificar se quem está solicitando é superadmin
    const adminAtual = await getDoc(doc(db, "administradores", solicitanteUid));
    if (!adminAtual.exists() || adminAtual.data().nivel !== "superadmin") {
      return {
        success: false,
        error: 'Apenas o administrador principal pode listar administradores'
      };
    }

    const adminsQuery = query(collection(db, "administradores"));
    const snapshot = await getDocs(adminsQuery);
    
    const administradores = [];
    snapshot.forEach((doc) => {
      administradores.push({
        id: doc.id,
        ...doc.data()
      });
    });
    
    // Separar superadmin dos admins secundários
    const superadmin = administradores.find(admin => admin.nivel === "superadmin");
    const adminsSecundarios = administradores.filter(admin => admin.nivel === "admin");
    
    return {
      success: true,
      superadmin: superadmin,
      adminsSecundarios: adminsSecundarios,
      total: administradores.length
    };
    
  } catch (error) {
    console.error('Erro ao listar administradores:', error);
    return {
      success: false,
      error: 'Erro ao listar administradores: ' + error.message
    };
  }
};

// DELETAR ADMIN SECUNDÁRIO (APENAS SUPERADMIN)
export const deletarAdminSecundario = async (adminIdParaDeletar, solicitanteUid) => {
  try {
    console.log('Tentando deletar admin secundário:', adminIdParaDeletar);

    // 1. Verificar se quem está deletando é superadmin
    const adminAtual = await getDoc(doc(db, "administradores", solicitanteUid));
    if (!adminAtual.exists() || adminAtual.data().nivel !== "superadmin") {
      return {
        success: false,
        error: 'Apenas o administrador principal pode deletar administradores'
      };
    }

    // 2. Verificar se o admin a ser deletado existe e não é superadmin
    const adminParaDeletar = await getDoc(doc(db, "administradores", adminIdParaDeletar));
    if (!adminParaDeletar.exists()) {
      return {
        success: false,
        error: 'Administrador não encontrado'
      };
    }

    if (adminParaDeletar.data().nivel === "superadmin") {
      return {
        success: false,
        error: 'Não é possível deletar o administrador principal'
      };
    }

    // 3. Desativar admin (soft delete)
    await setDoc(doc(db, "administradores", adminIdParaDeletar), {
      ...adminParaDeletar.data(),
      ativo: false,
      deletadoEm: new Date(),
      deletadoPor: solicitanteUid
    });

    console.log('Admin secundário desativado com sucesso');

    return {
      success: true,
      message: 'Administrador secundário removido com sucesso'
    };

  } catch (error) {
    console.error('Erro ao deletar admin secundário:', error);
    return {
      success: false,
      error: 'Erro ao remover administrador: ' + error.message
    };
  }
};

// VERIFICAR SE É SUPERADMIN
export const isSuperAdmin = async (uid) => {
  try {
    const adminDoc = await getDoc(doc(db, "administradores", uid));
    return adminDoc.exists() && adminDoc.data().nivel === "superadmin";
  } catch (error) {
    console.error('Erro ao verificar superadmin:', error);
    return false;
  }
};

// OBTER CREDENCIAIS DO ADMIN HARDCODED (PARA EXIBIR NA INTERFACE)
export const getCredenciaisAdmin = () => {
  return {
    email: ADMIN_HARDCODED.email,
    senha: ADMIN_HARDCODED.senha,
    nome: ADMIN_HARDCODED.nome
  };
};
