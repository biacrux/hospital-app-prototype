import {
  collection,
  getDocs,
  query,
  where
} from "firebase/firestore";
import { db } from "../../firebase";

/**
 * ====== SISTEMA DE CONTROLE DE LEITOS ======
 * 
 * Este serviço gerencia a ocupação de leitos no hospital,
 * evitando conflitos e garantindo que cada leito seja 
 * ocupado por apenas um paciente por vez.
 */

// VERIFICAR SE UM LEITO ESPECÍFICO ESTÁ OCUPADO
export const verificarLeitoOcupado = async (secao, leito) => {
  try {
    console.log(` Verificando ocupação: ${secao} - ${leito}`);
    
    // Buscar consultas ativas (internados) nesse leito
    const consultasQuery = query(
      collection(db, "consultas"),
      where("status", "==", "internado"),
      where("secaoAtual", "==", secao),
      where("leitoAtual", "==", leito)
    );
    
    const querySnapshot = await getDocs(consultasQuery);
    
    if (querySnapshot.empty) {
      console.log(` ${secao} - ${leito} está DISPONÍVEL`);
      return {
        ocupado: false,
        disponivel: true
      };
    }
    
    // Se há documentos, o leito está ocupado
    const pacienteOcupante = querySnapshot.docs[0].data();
    console.log(` ${secao} - ${leito} está OCUPADO por:`, pacienteOcupante.nomeCompleto);
    
    return {
      ocupado: true,
      disponivel: false,
      paciente: {
        nome: pacienteOcupante.nomeCompleto,
        uid: pacienteOcupante.pacienteUid,
        dataInternamento: pacienteOcupante.dataInternamento,
        consultaId: querySnapshot.docs[0].id
      }
    };
    
  } catch (error) {
    console.error("Erro ao verificar leito:", error);
    return {
      ocupado: null, // Erro - não sabemos o status
      disponivel: false,
      error: error.message
    };
  }
};

// BUSCAR TODOS OS LEITOS OCUPADOS DE UMA SEÇÃO
export const getLeitosOcupadosPorSecao = async (secao) => {
  try {
    console.log(` Buscando leitos ocupados na ${secao}`);
    
    const consultasQuery = query(
      collection(db, "consultas"),
      where("status", "==", "internado"),
      where("secaoAtual", "==", secao)
    );
    
    const querySnapshot = await getDocs(consultasQuery);
    const leitosOcupados = [];
    
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      leitosOcupados.push({
        leito: data.leitoAtual,
        paciente: data.nomeCompleto,
        pacienteUid: data.pacienteUid,
        dataInternamento: data.dataInternamento,
        consultaId: doc.id,
        medicoResponsavel: data.medicoResponsavel
      });
    });
    
    // Ordenar por leito
    leitosOcupados.sort((a, b) => {
      const leitoA = parseInt(a.leito.replace('Leito ', ''));
      const leitoB = parseInt(b.leito.replace('Leito ', ''));
      return leitoA - leitoB;
    });
    
    console.log(` ${leitosOcupados.length} leitos ocupados na ${secao}`);
    
    return {
      success: true,
      secao: secao,
      leitosOcupados: leitosOcupados,
      totalOcupados: leitosOcupados.length
    };
    
  } catch (error) {
    console.error("Erro ao buscar leitos ocupados:", error);
    return {
      success: false,
      error: error.message,
      leitosOcupados: []
    };
  }
};

// BUSCAR LEITOS DISPONÍVEIS DE UMA SEÇÃO
export const getLeitosDisponiveisPorSecao = async (secao) => {
  try {
    console.log(`🔍 Buscando leitos disponíveis na ${secao}`);
    
    // Lista de todos os leitos possíveis (1-20)
    const todosLeitos = [];
    for (let i = 1; i <= 20; i++) {
      const numeroFormatado = i.toString().padStart(2, '0');
      todosLeitos.push(`Leito ${numeroFormatado}`);
    }
    
    // Buscar leitos ocupados
    const resultadoOcupados = await getLeitosOcupadosPorSecao(secao);
    
    if (!resultadoOcupados.success) {
      return {
        success: false,
        error: "Erro ao verificar leitos ocupados"
      };
    }
    
    // Extrair apenas os nomes dos leitos ocupados
    const leitosOcupadosNomes = resultadoOcupados.leitosOcupados.map(l => l.leito);
    
    // Filtrar leitos disponíveis
    const leitosDisponiveis = todosLeitos.filter(leito => 
      !leitosOcupadosNomes.includes(leito)
    );
    
    console.log(` ${leitosDisponiveis.length} leitos disponíveis na ${secao}`);
    console.log('Leitos disponíveis:', leitosDisponiveis.slice(0, 5), '...');
    
    return {
      success: true,
      secao: secao,
      leitosDisponiveis: leitosDisponiveis,
      totalDisponiveis: leitosDisponiveis.length,
      totalOcupados: leitosOcupadosNomes.length,
      capacidadeTotal: todosLeitos.length,
      ocupacao: `${leitosOcupadosNomes.length}/${todosLeitos.length}`
    };
    
  } catch (error) {
    console.error("Erro ao buscar leitos disponíveis:", error);
    return {
      success: false,
      error: error.message,
      leitosDisponiveis: []
    };
  }
};

// OBTER MAPA COMPLETO DE OCUPAÇÃO (TODAS AS SEÇÕES)
export const getMapaOcupacaoCompleto = async () => {
  try {
    console.log(' Gerando mapa completo de ocupação do hospital');
    
    const secoes = [
      'Seção 01 - Cardiologia',
      'Seção 02 - Neurologia', 
      'Seção 03 - Ortopedia',
      'Seção 04 - Pediatria',
      'Seção 05 - Ginecologia',
      'Seção 06 - Cirurgia Geral',
      'Seção 07 - UTI',
      'Seção 08 - Emergência'
    ];
    
    const mapaCompleto = {};
    let totalOcupados = 0;
    let totalDisponiveis = 0;
    
    // Processar cada seção
    for (const secao of secoes) {
      const resultado = await getLeitosDisponiveisPorSecao(secao);
      
      if (resultado.success) {
        mapaCompleto[secao] = {
          disponiveis: resultado.leitosDisponiveis,
          totalDisponiveis: resultado.totalDisponiveis,
          totalOcupados: resultado.totalOcupados,
          capacidadeTotal: resultado.capacidadeTotal,
          ocupacao: resultado.ocupacao,
          status: resultado.totalDisponiveis > 0 ? 'disponivel' : 'lotada'
        };
        
        totalOcupados += resultado.totalOcupados;
        totalDisponiveis += resultado.totalDisponiveis;
      } else {
        mapaCompleto[secao] = {
          erro: resultado.error,
          status: 'erro'
        };
      }
    }
    
    console.log(` Mapa completo gerado: ${totalOcupados} ocupados, ${totalDisponiveis} disponíveis`);
    
    return {
      success: true,
      mapaOcupacao: mapaCompleto,
      resumo: {
        totalOcupados: totalOcupados,
        totalDisponiveis: totalDisponiveis,
        capacidadeTotal: totalOcupados + totalDisponiveis,
        percentualOcupacao: Math.round((totalOcupados / (totalOcupados + totalDisponiveis)) * 100)
      },
      dataGeracao: new Date()
    };
    
  } catch (error) {
    console.error("Erro ao gerar mapa de ocupação:", error);
    return {
      success: false,
      error: error.message
    };
  }
};

// SUGERIR PRÓXIMO LEITO DISPONÍVEL EM UMA SEÇÃO
export const sugerirProximoLeito = async (secao) => {
  try {
    console.log(` Sugerindo próximo leito disponível na ${secao}`);
    
    const resultado = await getLeitosDisponiveisPorSecao(secao);
    
    if (!resultado.success) {
      return {
        success: false,
        error: "Erro ao buscar leitos disponíveis"
      };
    }
    
    if (resultado.leitosDisponiveis.length === 0) {
      return {
        success: false,
        error: `Seção ${secao} está lotada`,
        sugestao: null
      };
    }
    
    // Sugerir o primeiro leito disponível (menor número)
    const leitoSugerido = resultado.leitosDisponiveis[0];
    
    console.log(` Leito sugerido: ${leitoSugerido}`);
    
    return {
      success: true,
      leitoSugerido: leitoSugerido,
      alternativas: resultado.leitosDisponiveis.slice(1, 4), // Até 3 alternativas
      totalDisponiveis: resultado.totalDisponiveis,
      ocupacao: resultado.ocupacao
    };
    
  } catch (error) {
    console.error("Erro ao sugerir leito:", error);
    return {
      success: false,
      error: error.message
    };
  }
};

// VALIDAR SE INTERNAMENTO É POSSÍVEL (USADO ANTES DA VALIDAÇÃO)
export const validarInternamentoPossivel = async (secao, leito) => {
  try {
    console.log(` Validando internamento possível: ${secao} - ${leito}`);
    
    // 1. Verificar se o leito está ocupado
    const verificacao = await verificarLeitoOcupado(secao, leito);
    
    if (verificacao.error) {
      return {
        valido: false,
        erro: `Erro ao verificar leito: ${verificacao.error}`,
        tipo: 'erro_sistema'
      };
    }
    
    if (verificacao.ocupado) {
      return {
        valido: false,
        erro: `O leito ${leito} na ${secao} já está ocupado pelo paciente: ${verificacao.paciente.nome}`,
        tipo: 'leito_ocupado',
        pacienteOcupante: verificacao.paciente
      };
    }
    
    // 2. Sugerir alternativas se necessário
    const sugestao = await sugerirProximoLeito(secao);
    
    return {
      valido: true,
      leitoDisponivel: true,
      sugestoesAlternativas: sugestao.success ? {
        proximoLeito: sugestao.leitoSugerido,
        alternativas: sugestao.alternativas,
        totalDisponiveis: sugestao.totalDisponiveis
      } : null
    };
    
  } catch (error) {
    console.error("Erro na validação de internamento:", error);
    return {
      valido: false,
      erro: `Erro inesperado: ${error.message}`,
      tipo: 'erro_inesperado'
    };
  }
};

export default {
  verificarLeitoOcupado,
  getLeitosOcupadosPorSecao,
  getLeitosDisponiveisPorSecao,
  getMapaOcupacaoCompleto,
  sugerirProximoLeito,
  validarInternamentoPossivel
};
