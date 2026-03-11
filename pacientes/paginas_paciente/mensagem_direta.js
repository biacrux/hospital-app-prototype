import React, { useState, useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View, Image, TouchableOpacity, Text, TextInput, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { auth, db } from '../../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { getCurrentPaciente } from '../services/PacienteAuthService';
import { verificarAcessoFuncionalidade, getDadosInternamento } from '../services/InternamentoService';
import { getConversaPaciente } from '../../medico/services/MensagemService';

export default function MensagemDireta({ navigation }) {
  const [mensagem, setMensagem] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [verificandoAcesso, setVerificandoAcesso] = useState(true);
  const [acessoPermitido, setAcessoPermitido] = useState(false);
  const [pacienteLogado, setPacienteLogado] = useState(null);
  const [dadosInternamento, setDadosInternamento] = useState(null);
  const [mensagemRestricao, setMensagemRestricao] = useState('');
  
  // Estados para o histórico de mensagens
  const [mensagensHistorico, setMensagensHistorico] = useState([]);
  const [carregandoMensagens, setCarregandoMensagens] = useState(false);
  const [medicoUid, setMedicoUid] = useState(null);
  const [mensagemEnviada, setMensagemEnviada] = useState(false);

  // Verificar acesso ao carregar a tela
  useEffect(() => {
    verificarAcessoMensagens();
  }, []);

  // Carregar histórico quando acesso for permitido
  useEffect(() => {
    if (acessoPermitido && auth.currentUser && medicoUid) {
      carregarHistoricoMensagens();
    }
  }, [acessoPermitido, auth.currentUser, medicoUid]);

  const verificarAcessoMensagens = async () => {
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

      // Verificar se paciente está internado e pode enviar mensagens
      const acessoVerificacao = await verificarAcessoFuncionalidade(pacienteAtual.user.uid, 'mensagens');
      
      if (!acessoVerificacao.permitido) {
        setAcessoPermitido(false);
        setMensagemRestricao(acessoVerificacao.message || 'Esta funcionalidade está disponível apenas para pacientes internados.');
        return;
      }

      // Buscar dados do internamento atual
      const dadosInternamentoResult = await getDadosInternamento(pacienteAtual.user.uid);
      
      if (dadosInternamentoResult.success) {
        setDadosInternamento(dadosInternamentoResult);
        
        // Definir o UID do médico responsável para carregar mensagens
        const medicoResponsavelUid = dadosInternamentoResult.dadosInternamento?.medicoResponsavel;
        if (medicoResponsavelUid) {
          setMedicoUid(medicoResponsavelUid);
          console.log('Médico responsável definido:', medicoResponsavelUid);
        }
      }

      setAcessoPermitido(true);

    } catch (error) {
      console.error('Erro ao verificar acesso:', error);
      setAcessoPermitido(false);
      setMensagemRestricao('Erro ao verificar permissões. Tente novamente.');
    } finally {
      setVerificandoAcesso(false);
    }
  };

  // Função para carregar histórico de mensagens
  const carregarHistoricoMensagens = async () => {
    try {
      setCarregandoMensagens(true);
      console.log('Carregando histórico de mensagens...');
      const user = auth.currentUser;
      console.log('PacienteUID:', user.uid);
      console.log('MedicoUID:', medicoUid);
      
      const resultado = await getConversaPaciente(user.uid, medicoUid);
      
      if (resultado.success) {
        console.log(`${resultado.mensagens.length} mensagens carregadas`);
        setMensagensHistorico(resultado.mensagens);
      } else {
        console.error('Erro ao carregar mensagens:', resultado.error);
        setMensagensHistorico([]);
      }
      
    } catch (error) {
      console.error('Erro inesperado ao carregar mensagens:', error);
      setMensagensHistorico([]);
    } finally {
      setCarregandoMensagens(false);
    }
  };

  const handleEnviarMensagem = async () => {
    // Verificar novamente o acesso antes de enviar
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
      
      // Dados mais completos para a mensagem
      const dadosMensagem = {
        pacienteUid: user.uid,
        remetente: 'paciente',
        remetenteUid: user.uid,
        destinatarioUid: dadosInternamento?.dadosInternamento?.medicoResponsavel || null,
        mensagem: mensagem.trim(),
        data: serverTimestamp(),
        status: 'enviada',
        lida: false,
        // Dados do contexto do internamento
        consultaId: dadosInternamento?.consultaId || null,
        leitoAtual: dadosInternamento?.dadosInternamento?.leitoAtual || null,
        secaoAtual: dadosInternamento?.dadosInternamento?.secaoAtual || null,
        // Dados do remetente
        nomeRemetente: pacienteLogado.nome || pacienteLogado.nomeCompleto,
        emailRemetente: pacienteLogado.email
      };

      console.log('Enviando mensagem com dados:', dadosMensagem);

      await addDoc(collection(db, 'mensagemDireta'), dadosMensagem);

      setMensagem('');
      setMensagemEnviada(true);
      
      // Recarregar histórico após enviar mensagem
      if (medicoUid) {
        await carregarHistoricoMensagens();
      }
      
      console.log('Mensagem enviada com sucesso para:', dadosInternamento?.medicoResponsavel?.nome || 'equipe médica');
      
      // Remover indicador após 3 segundos
      setTimeout(() => {
        setMensagemEnviada(false);
      }, 3000);

    } catch (error) {
      console.error('Erro ao enviar mensagem:', error);
      alert('Erro ao enviar mensagem: ' + error.message);
    } finally {
      setEnviando(false);
    }
  };

  // Renderizar tela de carregamento durante verificação
  if (verificandoAcesso) {
    return (
      <View style={styles.container}>
        <View style={styles.navbar}>
          <TouchableOpacity onPress={() => navigation.navigate('Inicial')}>
            <Image 
              source={require('../../medico/imagens/SIS consulta Pixelart V2 1.png')}
              style={styles.logo}
            />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.navigate('Navbar2')}>
            <Text style={styles.menuButton}>☰</Text>
          </TouchableOpacity>
        </View>
        
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#b5f4e3ff" />
          <Text style={styles.loadingText}>Verificando permissões...</Text>
        </View>
        
        <StatusBar style="light" />
      </View>
    );
  }

  // Renderizar tela de acesso negado
  if (!acessoPermitido) {
    return (
      <View style={styles.container}>
        <View style={styles.navbar}>
          <TouchableOpacity onPress={() => navigation.navigate('Inicial')}>
            <Image 
              source={require('../../medico/imagens/SIS consulta Pixelart V2 1.png')}
              style={styles.logo}
            />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.navigate('Navbar2')}>
            <Text style={styles.menuButton}>☰</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <Text style={styles.text}>Mensagem direta</Text>
          
          <View style={styles.acessoNegadoContainer}>
            <Text style={styles.acessoNegadoTitulo}>Acesso Restrito</Text>
            <Text style={styles.acessoNegadoTexto}>{mensagemRestricao}</Text>
            
            <TouchableOpacity 
              style={styles.botaoTentarNovamente}
              onPress={verificarAcessoMensagens}
            >
              <Text style={styles.botaoTentarNovamenteTexto}>Verificar Novamente</Text>
            </TouchableOpacity>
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

  // Renderizar tela principal (acesso permitido)
  return (
    <View style={styles.container}>
      <View style={styles.navbar}>
        <TouchableOpacity onPress={() => navigation.navigate('Inicial')}>
          <Image 
            source={require('../../medico/imagens/SIS consulta Pixelart V2 1.png')}
            style={styles.logo}
          />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => navigation.navigate('Navbar2')}>
          <Text style={styles.menuButton}>☰</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.text}>Mensagem direta</Text>
        <Text style={styles.texto2}>
          Deixe aqui a sua mensagem para a equipe médica. Retornaremos o contato dentro de 24 horas.
          Para emergências, ligue: 242491231
        </Text>

        {dadosInternamento && (
          <View style={styles.infoInternamento}>
            <Text style={styles.infoInternamentoTitulo}>Informações do Internamento</Text>
            <Text style={styles.infoInternamentoTexto}>
              Leito: {dadosInternamento.dadosInternamento?.leitoAtual || 'N/A'}
            </Text>
            <Text style={styles.infoInternamentoTexto}>
              Seção: {dadosInternamento.dadosInternamento?.secaoAtual || 'N/A'}
            </Text>
            {dadosInternamento.medicoResponsavel && (
              <Text style={styles.infoInternamentoTexto}>
                Médico: Dr. {dadosInternamento.medicoResponsavel.nome}
              </Text>
            )}
          </View>
        )}

        {/* Seção do Histórico de Mensagens */}
        <View style={styles.historicoContainer}>
          <View style={styles.historicoHeader}>
            <Text style={styles.historicoTitulo}>Conversa com a Equipe Médica</Text>
            <TouchableOpacity 
              style={styles.botaoAtualizar}
              onPress={carregarHistoricoMensagens}
              disabled={carregandoMensagens}
            >
              {carregandoMensagens ? (
                <ActivityIndicator size="small" color="#b5f4e3ff" />
              ) : (
                <Text style={styles.botaoAtualizarTexto}>Atualizar</Text>
              )}
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.historicoScroll} showsVerticalScrollIndicator={false}>
            {carregandoMensagens ? (
              <View style={styles.carregandoContainer}>
                <ActivityIndicator size="large" color="#b5f4e3ff" />
                <Text style={styles.carregandoTexto}>Carregando mensagens...</Text>
              </View>
            ) : mensagensHistorico.length === 0 ? (
              <View style={styles.semMensagensContainer}>
                <Text style={styles.semMensagensTexto}>
                  Nenhuma mensagem ainda.{'\n'}
                  Envie sua primeira mensagem abaixo!
                </Text>
              </View>
            ) : (
              mensagensHistorico.map((msg, index) => (
                <View 
                  key={msg.id || index}
                  style={[
                    styles.mensagemItem,
                    msg.remetente === 'paciente' ? styles.mensagemPaciente : styles.mensagemMedico
                  ]}
                >
                  <View style={styles.mensagemHeader}>
                    <Text style={[
                      styles.mensagemRemetente,
                      msg.remetente === 'paciente' ? styles.remetentePaciente : styles.remetenteMedico
                    ]}>
                      {msg.remetente === 'paciente' ? 'Você' : `Dr. ${dadosInternamento?.medicoResponsavel?.nome || 'Médico'}`}
                    </Text>
                    <Text style={styles.mensagemData}>
                      {msg.data ? new Date(msg.data.toDate()).toLocaleString('pt-BR', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      }) : 'Data não disponível'}
                    </Text>
                  </View>
                  <Text style={[
                    styles.mensagemTexto,
                    msg.remetente === 'paciente' ? styles.textoMensagemPaciente : styles.textoMensagemMedico
                  ]}>
                    {msg.mensagem}
                  </Text>
                  {msg.remetente === 'medico' && !msg.lida && (
                    <Text style={styles.mensagemNovaTag}>Nova</Text>
                  )}
                </View>
              ))
            )}
          </ScrollView>
        </View>

        {/* Feedback discreto de mensagem enviada */}
        {mensagemEnviada && (
          <View style={styles.feedbackEnviada}>
            <Text style={styles.feedbackEnviadaTexto}>
              ✓ Mensagem enviada com sucesso
            </Text>
          </View>
        )}

        <View style={styles.quadrado}>
          <TextInput 
            style={styles.input} 
            placeholder='Digite aqui a sua mensagem' 
            placeholderTextColor="#060606ff"
            value={mensagem}
            onChangeText={setMensagem}
            editable={!enviando}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        
          <TouchableOpacity 
            style={[
              styles.botao_criarConta, 
              enviando && styles.botaoDesabilitado,
              mensagemEnviada && styles.botaoSucesso
            ]}
            onPress={handleEnviarMensagem}
            disabled={enviando}
          >
            {enviando ? (
              <ActivityIndicator size="small" color="white" />
            ) : mensagemEnviada ? (
              <Text style={styles.botao_criarConta_text}>✓ Enviado</Text>
            ) : (
              <Text style={styles.botao_criarConta_text}>Enviar</Text>
            )}
          </TouchableOpacity>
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
  container: { flex: 1, alignItems: 'stretch', justifyContent: 'flex-start', backgroundColor: "#1A2253" },
  navbar: { width: '100%', backgroundColor: '#b5f4e3ff', height: 70, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20 },
  logo: { width: 80, height: 50, resizeMode: 'contain' },
  menuButton: { fontSize: 24, color: '#1A2253', fontWeight: 'bold', padding: 10 },
  text: { color: 'white', fontSize: 44, fontWeight: '680', textAlign: 'center', padding: 25 },
  texto2: { color: 'white', fontSize: 14, fontWeight: '400', textAlign: 'center', paddingHorizontal: 25 },
  quadrado: { flex: 1, width: '100%', justifyContent: 'flex-start', backgroundColor: 'rgba(235, 235, 243, 0.66)', paddingVertical: 20, paddingHorizontal: 15, borderRadius: 10 },
  input: { backgroundColor: '#b5f4e3ff', paddingVertical: 10, paddingHorizontal: 30, marginBottom: 15, color: 'black', fontSize: 14, borderRadius: 5, minHeight: 100 },
  scroll: { flexGrow: 1, paddingBottom: 30, paddingHorizontal: 15 },
  botao_criarConta: { backgroundColor: '#1A2253', paddingVertical: 8, paddingHorizontal: 20, borderRadius: 10, marginTop: 10, alignSelf: 'flex-end', marginRight: 10, borderColor: 'white' },
  botaoDesabilitado: { opacity: 0.6 },
  botao_criarConta_text: { color: 'white', fontSize: 12 },
  footer: { width: '100%', backgroundColor: '#1A2253', height: 100, justifyContent: 'center', alignItems: 'center' },
  botao_voltar: { backgroundColor: 'transparent', paddingVertical: 10, paddingHorizontal: 4 },
  botao_voltar_text: { color: 'white', fontSize: 30, fontWeight: '600' },

  // Novos estilos para verificação de acesso
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20
  },
  loadingText: {
    color: 'white',
    fontSize: 16,
    marginTop: 15,
    textAlign: 'center'
  },
  acessoNegadoContainer: {
    backgroundColor: 'rgba(235, 235, 243, 0.1)',
    padding: 20,
    marginHorizontal: 15,
    marginVertical: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#ff6b6b'
  },
  acessoNegadoTitulo: {
    color: '#ff6b6b',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10
  },
  acessoNegadoTexto: {
    color: 'white',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20
  },
  botaoTentarNovamente: {
    backgroundColor: '#b5f4e3ff',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center'
  },
  botaoTentarNovamenteTexto: {
    color: '#1A2253',
    fontSize: 14,
    fontWeight: '600'
  },

  // Estilos para informações de internamento
  infoInternamento: {
    backgroundColor: 'rgba(181, 244, 227, 0.1)',
    padding: 15,
    marginHorizontal: 15,
    marginVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#b5f4e3ff'
  },
  infoInternamentoTitulo: {
    color: '#b5f4e3ff',
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center'
  },
  infoInternamentoTexto: {
    color: 'white',
    fontSize: 12,
    marginBottom: 4,
    textAlign: 'center'
  },

  // Estilos para o histórico de mensagens
  historicoContainer: {
    backgroundColor: 'rgba(235, 235, 243, 0.1)',
    marginHorizontal: 15,
    marginVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#b5f4e3ff',
    maxHeight: 400
  },
  historicoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(181, 244, 227, 0.3)'
  },
  historicoTitulo: {
    color: '#b5f4e3ff',
    fontSize: 16,
    fontWeight: 'bold'
  },
  botaoAtualizar: {
    backgroundColor: 'rgba(181, 244, 227, 0.2)',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#b5f4e3ff'
  },
  botaoAtualizarTexto: {
    color: '#b5f4e3ff',
    fontSize: 12,
    fontWeight: '600'
  },
  historicoScroll: {
    maxHeight: 300,
    padding: 10
  },
  carregandoContainer: {
    padding: 30,
    alignItems: 'center'
  },
  carregandoTexto: {
    color: '#b5f4e3ff',
    fontSize: 14,
    marginTop: 10,
    textAlign: 'center'
  },
  semMensagensContainer: {
    padding: 30,
    alignItems: 'center'
  },
  semMensagensTexto: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20
  },
  mensagemItem: {
    marginBottom: 15,
    padding: 12,
    borderRadius: 10
  },
  mensagemPaciente: {
    backgroundColor: 'rgba(181, 244, 227, 0.1)',
    borderLeftWidth: 3,
    borderLeftColor: '#b5f4e3ff',
    alignSelf: 'flex-end',
    maxWidth: '85%'
  },
  mensagemMedico: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderLeftWidth: 3,
    borderLeftColor: '#4A90E2',
    alignSelf: 'flex-start',
    maxWidth: '85%'
  },
  mensagemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8
  },
  mensagemRemetente: {
    fontSize: 12,
    fontWeight: 'bold'
  },
  remetentePaciente: {
    color: '#b5f4e3ff'
  },
  remetenteMedico: {
    color: '#4A90E2'
  },
  mensagemData: {
    fontSize: 10,
    color: 'rgba(255, 255, 255, 0.6)'
  },
  mensagemTexto: {
    fontSize: 14,
    lineHeight: 20
  },
  textoMensagemPaciente: {
    color: 'white'
  },
  textoMensagemMedico: {
    color: 'white'
  },
  mensagemNovaTag: {
    fontSize: 10,
    color: '#4A90E2',
    fontWeight: 'bold',
    backgroundColor: 'rgba(74, 144, 226, 0.2)',
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginTop: 5
  },

  // Estilos para feedback discreto
  feedbackEnviada: {
    backgroundColor: 'rgba(34, 197, 94, 0.2)',
    marginHorizontal: 15,
    marginVertical: 5,
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#22c55e',
    alignItems: 'center'
  },
  feedbackEnviadaTexto: {
    color: '#22c55e',
    fontSize: 14,
    fontWeight: '600'
  },
  botaoSucesso: {
    backgroundColor: '#22c55e'
  }
});
