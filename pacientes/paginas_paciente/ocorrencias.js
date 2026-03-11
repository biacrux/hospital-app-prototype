import React, { useState, useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View, Image, TouchableOpacity, Text, TextInput, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { auth, db } from '../../firebase';
import { collection, addDoc, serverTimestamp, query, where, getDocs, orderBy } from 'firebase/firestore';
import { getCurrentPaciente } from '../services/PacienteAuthService';
import { verificarAcessoFuncionalidade, getDadosInternamento } from '../services/InternamentoService';

export default function Ocorrencias({ navigation }) {
  const [mensagem, setMensagem] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [ocorrencias, setOcorrencias] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [verificandoAcesso, setVerificandoAcesso] = useState(true);
  const [acessoPermitido, setAcessoPermitido] = useState(false);
  const [pacienteLogado, setPacienteLogado] = useState(null);
  const [dadosInternamento, setDadosInternamento] = useState(null);
  const [mensagemRestricao, setMensagemRestricao] = useState('');

  // Verificar acesso e carregar dados ao abrir a tela
  useEffect(() => {
    verificarAcessoOcorrencias();
  }, []);

  const verificarAcessoOcorrencias = async () => {
    try {
      setVerificandoAcesso(true);
      
      // Verificar se paciente está logado
      const pacienteAtual = await getCurrentPaciente();
      
      if (!pacienteAtual.success) {
        setAcessoPermitido(false);
        setMensagemRestricao('Você precisa estar logado para acessar esta funcionalidade.');
        return;
      }

      setPacienteLogado(pacienteAtual.paciente);

      // Verificar se paciente está internado e pode criar pedidos
      const acessoVerificacao = await verificarAcessoFuncionalidade(pacienteAtual.user.uid, 'pedidos');
      
      if (!acessoVerificacao.permitido) {
        setAcessoPermitido(false);
        setMensagemRestricao(acessoVerificacao.message || 'Esta funcionalidade está disponível apenas para pacientes internados.');
        return;
      }

      // Buscar dados do internamento atual
      const dadosInternamentoResult = await getDadosInternamento(pacienteAtual.user.uid);
      
      if (dadosInternamentoResult.success) {
        setDadosInternamento(dadosInternamentoResult);
      }

      setAcessoPermitido(true);
      
      // Carregar ocorrências apenas se o acesso for permitido
      await carregarOcorrencias();

    } catch (error) {
      console.error('Erro ao verificar acesso:', error);
      setAcessoPermitido(false);
      setMensagemRestricao('Erro ao verificar permissões. Tente novamente.');
    } finally {
      setVerificandoAcesso(false);
    }
  };

  const carregarOcorrencias = async () => {
  try {
    const user = auth.currentUser;

    if (!user) {
      setCarregando(false);
      return;
    }

    const ocorrenciasRef = collection(db, 'ocorrencias');
    const q = query(
      ocorrenciasRef,
      where('pacienteUid', '==', user.uid)
    );

    const querySnapshot = await getDocs(q);
    const ocorrenciasData = [];

    querySnapshot.forEach((doc) => {
      ocorrenciasData.push({
        id: doc.id,
        ...doc.data(),
      });
    });

    // Ordenar pelas mais recentes
    ocorrenciasData.sort((a, b) => {
      const dataA = a.data?.toDate?.() ?? 0;
      const dataB = b.data?.toDate?.() ?? 0;
      return dataB - dataA;
    });

    setOcorrencias(ocorrenciasData);

  } catch (error) {
    console.error('Erro ao carregar ocorrências:', error);
  }

  setCarregando(false);
};

  const handleEnviarOcorrencia = async () => {
    // Verificar acesso novamente antes de enviar
    if (!acessoPermitido) {
      alert('Acesso negado: ' + mensagemRestricao);
      return;
    }

    if (!mensagem.trim()) {
      alert('Por favor, digite uma mensagem antes de enviar.');
      return;
    }

    if (!pacienteLogado) {
      alert('Erro: Dados do paciente não encontrados. Faça login novamente.');
      navigation.navigate('Login2');
      return;
    }

    setEnviando(true);

    try {
      const user = auth.currentUser;

      // Dados mais completos para a ocorrência
      const dadosOcorrencia = {
        pacienteUid: user.uid,
        mensagem: mensagem.trim(),
        data: serverTimestamp(),
        status: 'pendente',
        lida: false,
        // Dados do contexto do internamento
        consultaId: dadosInternamento?.consultaId || null,
        leitoAtual: dadosInternamento?.dadosInternamento?.leitoAtual || null,
        secaoAtual: dadosInternamento?.dadosInternamento?.secaoAtual || null,
        medicoResponsavel: dadosInternamento?.dadosInternamento?.medicoResponsavel || null,
        // Dados do paciente
        nomePaciente: pacienteLogado.nome || pacienteLogado.nomeCompleto,
        emailPaciente: pacienteLogado.email
      };

      console.log('Enviando ocorrência com dados:', dadosOcorrencia);

      await addDoc(collection(db, 'ocorrencias'), dadosOcorrencia);

      // Limpar campo
      setMensagem('');

      // Recarregar lista
      await carregarOcorrencias();

      const nomeMedico = dadosInternamento?.medicoResponsavel?.nome || 'a equipe médica';
      alert(`Pedido registrado com sucesso!\n\nSeu pedido foi direcionado para ${nomeMedico}. Você será notificado sobre o status.`);

    } catch (error) {
      console.error('Erro ao enviar ocorrência:', error);
      alert('Erro ao registrar pedido: ' + error.message);
    } finally {
      setEnviando(false);
    }
  };

  const formatarData = (data) => {
  if (data && data.toDate) {
    const date = data.toDate();
    return date.toLocaleDateString('pt-PT', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  }
  return 'Dia não disponível';
  };

  const getStatusColor = (status) => {
    switch(status) {
      case 'pendente': return '#ffa500';
      case 'em_analise': return '#4169e1';
      case 'resolvida': return '#28a745';
      default: return '#999';
    }
  };

  const getStatusTexto = (status) => {
    switch(status) {
      case 'pendente': return 'Pendente';
      case 'em_analise': return 'Em Análise';
      case 'resolvida': return 'Resolvida';
      default: return status;
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.navbar}>
        <TouchableOpacity onPress={() => navigation.navigate('Inicial')}>
          <Image 
            source={require('../imagens/logo.png')}
            style={styles.logo}
          />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => navigation.navigate('Navbar2')}>
          <Image 
            source={require('../imagens/vetor.png')}
            style={styles.logo2}
          />
        </TouchableOpacity>
      </View>

      <ScrollView 
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false} 
      >
        <Text style={styles.text}>Ocorrência</Text>
      
        {/* FORMULÁRIO PARA NOVA OCORRÊNCIA */}
        <View style={styles.quadrado}>
          <TextInput 
            style={styles.input} 
            placeholder='Digite aqui a sua mensagem' 
            placeholderTextColor="#666"
            value={mensagem}
            onChangeText={setMensagem}
            editable={!enviando}
          />
        
          <TouchableOpacity 
            style={[styles.botao_enviar, enviando && styles.botaoDesabilitado]}
            onPress={handleEnviarOcorrencia}
            disabled={enviando}
          >
            {enviando ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <Text style={styles.botao_enviar_text}>Enviar</Text>
            )}
          </TouchableOpacity>

          {/* LINK PARA CENTRO DE AJUDA */}
          <View style={styles.ajudaContainer}>
            <Text style={styles.ajudaTexto}>
              Se tiver dificuldades{' '}
              <TouchableOpacity 
                onPress={() => navigation.navigate('CentroAjuda')}
                style={styles.linkInline}
              >
                <Text style={styles.texto_clique}>Clique aqui</Text>
              </TouchableOpacity>
              {' '}para falar a resposta a sua ocorrencia
            </Text>
          </View>
        </View>

        {/* HISTÓRICO DE OCORRÊNCIAS */}
        <View style={styles.historicoContainer}>
          <Text style={styles.historicoTitulo}>📋 Histórico de Ocorrências</Text>

          {carregando ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#b5f4e3ff" />
              <Text style={styles.loadingText}>Carregando...</Text>
            </View>
          ) : ocorrencias.length === 0 ? (
            <View style={styles.semOcorrencias}>
              <Text style={styles.semOcorrenciasIcon}>📭</Text>
              <Text style={styles.semOcorrenciasText}>
                Nenhuma ocorrência registrada ainda
              </Text>
            </View>
          ) : (
            ocorrencias.map((ocorrencia) => (
              <View key={ocorrencia.id} style={styles.ocorrenciaCard}>
                <View style={styles.ocorrenciaHeader}>
                  <Text style={styles.ocorrenciaData}>
                    📅 {formatarData(ocorrencia.data)}
                  </Text>
                  <View 
                    style={[
                      styles.statusBadge, 
                      { backgroundColor: getStatusColor(ocorrencia.status) }
                    ]}
                  >
                    <Text style={styles.statusText}>
                      {getStatusTexto(ocorrencia.status)}
                    </Text>
                  </View>
                </View>

                <Text style={styles.ocorrenciaMensagem}>
                  {ocorrencia.mensagem}
                </Text>

                {ocorrencia.lida && (
                  <Text style={styles.ocorrenciaLida}>✓ Lida pela equipe</Text>
                )}
              </View>
            ))
          )}
        </View>

        <View style={styles.footer}>
          <TouchableOpacity 
            style={styles.botao_voltar}
            onPress={() => navigation.navigate('Inicial')}
          >
            <Text style={styles.botao_voltar_text}>Voltar</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <StatusBar style="light" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'stretch',
    justifyContent: 'flex-start',
    backgroundColor: "#1A2253",
  },

  navbar: {
    width: '100%',
    backgroundColor: '#b5f4e3ff',
    height: 70,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
  },

  logo: {
    width: 80,
    height: 50,
    resizeMode: 'contain'
  },

  logo2: {
    width: 80,
    height: 50,
    resizeMode: 'contain'
  }, 

  text: {
    color: 'white',
    fontSize: 44,
    fontWeight: '680',
    textAlign: 'center',
    padding: 25
  }, 

  quadrado: {
    width: '100%',
    backgroundColor: 'rgba(235, 235, 243, 0.66)',
    paddingVertical: 20,
    paddingHorizontal: 15,
    borderRadius: 10,
    marginBottom: 20,
  },

  input: {
    backgroundColor: '#b5f4e3ff',
    paddingVertical: 10,
    paddingHorizontal: 15,
    marginBottom: 15,
    color: 'black',
    fontSize: 14,
    borderRadius: 5,
    minHeight: 50,
  },

  scroll: {
    flexGrow: 1,
    paddingBottom: 30,
    paddingHorizontal: 15
  }, 

  botao_enviar: {
    backgroundColor: '#1A2253',
    paddingVertical: 10,
    paddingHorizontal: 25,
    borderRadius: 10,
    alignSelf: 'flex-end',
    marginBottom: 10,
  },

  botaoDesabilitado: {
    opacity: 0.6,
  },
  
  botao_enviar_text: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },

  ajudaContainer: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.2)',
  },

  ajudaTexto: {
    color: 'white',
    fontSize: 12,
    textAlign: 'center',
    flexDirection: 'row',
    alignItems: 'center',
  },

  linkInline: {
    display: 'inline',
  },

  texto_clique: {
    color: '#e00e0eff',
    fontSize: 12,
    fontWeight: 'bold',
    textDecorationLine: 'underline',
  },

  // HISTÓRICO DE OCORRÊNCIAS
  historicoContainer: {
    width: '100%',
    marginBottom: 20,
  },

  historicoTitulo: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
  },

  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },

  loadingText: {
    color: 'white',
    marginTop: 10,
  },

  semOcorrencias: {
    backgroundColor: 'rgba(235, 235, 243, 0.3)',
    padding: 40,
    borderRadius: 10,
    alignItems: 'center',
  },

  semOcorrenciasIcon: {
    fontSize: 48,
    marginBottom: 10,
  },

  semOcorrenciasText: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 16,
    textAlign: 'center',
  },

  ocorrenciaCard: {
    backgroundColor: 'rgba(235, 235, 243, 0.66)',
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
    borderLeftWidth: 4,
    borderLeftColor: '#b5f4e3ff',
  },

  ocorrenciaHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },

  ocorrenciaData: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },

  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },

  statusText: {
    color: 'white',
    fontSize: 11,
    fontWeight: 'bold',
  },

  ocorrenciaMensagem: {
    color: 'white',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 8,
  },

  ocorrenciaLida: {
    color: '#28a745',
    fontSize: 11,
    fontStyle: 'italic',
  },

  footer: {
    width: '100%',
    backgroundColor: '#1A2253',
    height: 100,
    justifyContent: 'center',
    alignItems: 'center',
  },

  botao_voltar: {
    backgroundColor: 'transparent', 
    paddingVertical: 10,
    paddingHorizontal: 4
  },
  
  botao_voltar_text: {
    color: 'white',
    fontSize: 30,
    fontWeight: '600',
  },
});