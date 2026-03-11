import {
  collection,
  getDocs,
  doc,
  getDoc,
  query,
  where,
  limit,
} from "firebase/firestore";
import { db } from "../../firebase";

// BUSCAR PACIENTES DISPONÍVEIS PARA PRÉ-ENTRADA (NÃO INTERNADOS)
export const buscarPacientesDisponiveis = async (termoBusca = '', limitResults = 10) => {
  try {
    console.log('Buscando pacientes disponíveis com termo:', termoBusca);

    // Se não há termo de busca, retorna array vazio
    if (!termoBusca || termoBusca.length < 2) {
      return { success: true, pacientes: [] };
    }

    // 1. Buscar todos os pacientes nas coleções pacientes e usuarios
    const pacientesEncontrados = [];
    
    // Buscar na coleção "pacientes"
    console.log('Buscando na coleção "pacientes"...');
    const pacientesSnapshot = await getDocs(collection(db, "pacientes"));
    
    pacientesSnapshot.forEach((doc) => {
      const data = doc.data();
      const nome = data.nome || data.nomeCompleto || '';
      
      // Filtrar por termo de busca (case-insensitive)
      if (nome.toLowerCase().includes(termoBusca.toLowerCase())) {
        pacientesEncontrados.push({
          id: doc.id,
          ...data,
          fonte: 'pacientes',
          nomeCompleto: nome
        });
      }
    });

    // Buscar na coleção "usuarios" (tipo paciente)
    console.log('Buscando na coleção "usuarios"...');
    const usuariosQuery = query(
      collection(db, "usuarios"),
      where("tipo", "==", "paciente")
    );
    const usuariosSnapshot = await getDocs(usuariosQuery);
    
    usuariosSnapshot.forEach((doc) => {
      const data = doc.data();
      const nome = data.nome || data.nomeCompleto || '';
      
      // Filtrar por termo de busca e evitar duplicatas
      if (nome.toLowerCase().includes(termoBusca.toLowerCase())) {
        // Verificar se já existe (mesmo UID)
        const jaExiste = pacientesEncontrados.some(p => p.uid === data.uid);
        if (!jaExiste) {
          pacientesEncontrados.push({
            id: doc.id,
            ...data,
            fonte: 'usuarios',
            nomeCompleto: nome
          });
        }
      }
    });

    // 2. Verificar quais pacientes estão atualmente internados
    console.log('Verificando status de internamento...');
    const consultasSnapshot = await getDocs(
      query(collection(db, "consultas"), where("status", "==", "internado"))
    );
    
    const pacientesInternados = new Set();
    consultasSnapshot.forEach((doc) => {
      const consultaData = doc.data();
      if (consultaData.pacienteUid) {
        pacientesInternados.add(consultaData.pacienteUid);
      }
    });

    // 3. Filtrar apenas pacientes NÃO internados
    const pacientesDisponiveis = pacientesEncontrados.filter(paciente => {
      return !pacientesInternados.has(paciente.uid);
    });

    // 4. Ordenar por relevância (nome mais próximo primeiro) e limitar resultados
    pacientesDisponiveis.sort((a, b) => {
      const nomeA = a.nomeCompleto.toLowerCase();
      const nomeB = b.nomeCompleto.toLowerCase();
      const termo = termoBusca.toLowerCase();
      
      // Priorizar quem começa com o termo
      const aComeca = nomeA.startsWith(termo);
      const bComeca = nomeB.startsWith(termo);
      
      if (aComeca && !bComeca) return -1;
      if (!aComeca && bComeca) return 1;
      
      // Se ambos começam ou não começam, ordenar alfabeticamente
      return nomeA.localeCompare(nomeB);
    });

    const resultados = pacientesDisponiveis.slice(0, limitResults);

    console.log(`Encontrados ${resultados.length} pacientes disponíveis`);

    return {
      success: true,
      pacientes: resultados,
      totalEncontrados: pacientesEncontrados.length,
      totalInternados: pacientesInternados.size
    };

  } catch (error) {
    console.error('Erro ao buscar pacientes disponíveis:', error);
    return {
      success: false,
      error: 'Erro ao buscar pacientes: ' + error.message,
      pacientes: []
    };
  }
};

// BUSCAR DADOS COMPLETOS DO PACIENTE
export const getDadosCompletosPaciente = async (pacienteUid, pacienteId = null) => {
  try {
    console.log('Buscando dados completos do paciente:', { pacienteUid, pacienteId });

    let dadosPaciente = null;

    // 1. Tentar buscar por UID na coleção "pacientes"
    if (pacienteUid) {
      const pacienteDoc = await getDoc(doc(db, "pacientes", pacienteUid));
      if (pacienteDoc.exists()) {
        dadosPaciente = { id: pacienteDoc.id, ...pacienteDoc.data(), fonte: 'pacientes' };
      }
    }

    // 2. Se não encontrou, tentar por UID na coleção "usuarios"
    if (!dadosPaciente && pacienteUid) {
      const usuarioDoc = await getDoc(doc(db, "usuarios", pacienteUid));
      if (usuarioDoc.exists() && usuarioDoc.data().tipo === 'paciente') {
        dadosPaciente = { id: usuarioDoc.id, ...usuarioDoc.data(), fonte: 'usuarios' };
      }
    }

    // 3. Se ainda não encontrou e tem pacienteId, tentar por ID
    if (!dadosPaciente && pacienteId) {
      const pacienteDocById = await getDoc(doc(db, "pacientes", pacienteId));
      if (pacienteDocById.exists()) {
        dadosPaciente = { id: pacienteDocById.id, ...pacienteDocById.data(), fonte: 'pacientes_por_id' };
      }
    }

    if (!dadosPaciente) {
      return {
        success: false,
        error: 'Dados do paciente não encontrados'
      };
    }

    // 4. Buscar histórico de consultas/internamentos
    console.log('Buscando histórico de consultas...');
    const consultasQuery = query(
      collection(db, "consultas"),
      where("pacienteUid", "==", dadosPaciente.uid || pacienteUid)
    );
    const consultasSnapshot = await getDocs(consultasQuery);
    
    const historicoConsultas = [];
    consultasSnapshot.forEach((doc) => {
      historicoConsultas.push({
        id: doc.id,
        ...doc.data()
      });
    });

    // Ordenar por data mais recente
    historicoConsultas.sort((a, b) => {
      const dataA = a.dataInternamento?.toDate?.() || a.dataEntrada?.toDate?.() || new Date(0);
      const dataB = b.dataInternamento?.toDate?.() || b.dataEntrada?.toDate?.() || new Date(0);
      return dataB - dataA;
    });

    return {
      success: true,
      paciente: dadosPaciente,
      historicoConsultas: historicoConsultas,
      ultimaConsulta: historicoConsultas[0] || null
    };

  } catch (error) {
    console.error('Erro ao buscar dados completos do paciente:', error);
    return {
      success: false,
      error: 'Erro ao buscar dados do paciente: ' + error.message
    };
  }
};

// FORMATAR DADOS DO PACIENTE PARA O FORMULÁRIO
export const formatarDadosParaFormulario = (paciente) => {
  try {
    // Função para formatar data
    const formatarData = (data) => {
      if (!data) return '';
      
      if (data.toDate) {
        // É um Timestamp do Firebase
        return data.toDate().toLocaleDateString('pt-BR');
      }
      
      if (typeof data === 'string') {
        // Se já é string, tentar converter
        const date = new Date(data);
        if (!isNaN(date.getTime())) {
          return date.toLocaleDateString('pt-BR');
        }
        return data; // Retornar como está se não conseguir converter
      }
      
      return '';
    };

    // Função para formatar telefone
    const formatarTelefone = (telefone) => {
      if (!telefone) return '';
      
      // Remover tudo que não é número
      const numeros = telefone.replace(/\D/g, '');
      
      // Aplicar máscara (00) 00000-0000
      if (numeros.length === 11) {
        return `(${numeros.slice(0, 2)}) ${numeros.slice(2, 7)}-${numeros.slice(7)}`;
      } else if (numeros.length === 10) {
        return `(${numeros.slice(0, 2)}) ${numeros.slice(2, 6)}-${numeros.slice(6)}`;
      }
      
      return telefone;
    };

    return {
      nomeCompleto: paciente.nome || paciente.nomeCompleto || '',
      cpf: paciente.cpf || '',
      email: paciente.email || '',
      dataNascimento: formatarData(paciente.dataNascimento),
      telefone: formatarTelefone(paciente.telefone),
      peso: paciente.peso ? String(paciente.peso) : '',
      pressaoArterial: paciente.pressaoArterial || '',
      // Campos que geralmente não estão no cadastro do paciente (serão preenchidos pelo médico)
      enfermaria: '',
      servicoNecessario: '',
      observacoes: `Paciente já cadastrado no sistema (${paciente.fonte})`
    };

  } catch (error) {
    console.error('Erro ao formatar dados para formulário:', error);
    return {};
  }
};

// VERIFICAR SE PACIENTE JÁ ESTÁ INTERNADO
export const verificarSeEstaInternado = async (pacienteUid) => {
  try {
    const consultasQuery = query(
      collection(db, "consultas"),
      where("pacienteUid", "==", pacienteUid),
      where("status", "==", "internado")
    );
    
    const consultasSnapshot = await getDocs(consultasQuery);
    
    if (consultasSnapshot.empty) {
      return { internado: false };
    }

    const consultaAtiva = consultasSnapshot.docs[0].data();
    return {
      internado: true,
      consultaAtiva: {
        id: consultasSnapshot.docs[0].id,
        ...consultaAtiva
      }
    };

  } catch (error) {
    console.error('Erro ao verificar internamento:', error);
    return { internado: false, error: error.message };
  }
};



