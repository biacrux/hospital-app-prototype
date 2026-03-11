import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, Alert, ActivityIndicator } from 'react-native';
import { useFonts } from 'expo-font';
import Header from './Header';
import { getCurrentMedico } from '../services/AuthService';
import { getConversaPaciente, marcarMensagemComoLida, enviarRespostaMedico } from '../services/MensagemService';

const ConversaMensagemScreen = ({ navigateTo, navigation, route }) => {
  const [mensagens, setMensagens] = useState([]);
  const [medicoAtual, setMedicoAtual] = useState(null);
  const [loading, setLoading] = useState(true);
  const [enviandoMensagem, setEnviandoMensagem] = useState(false);
  const [novaMensagem, setNovaMensagem] = useState('');
  const [pacienteInfo, setPacienteInfo] = useState(null);
  const [autoRefreshEnabled, setAutoRefreshEnabled] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(null);

  const pacienteUid = route?.params?.pacienteUid;
  const pacienteNome = route?.params?.pacienteNome;
  const medicoUid = route?.params?.medicoUid;
  
  // Debug dos parâmetros da rota
  console.log('=== PARÂMETROS DA ROTA ===');
  console.log('Route params completos:', route?.params);
  console.log('PacienteUid extraído:', pacienteUid);
  console.log('PacienteNome extraído:', pacienteNome);
  console.log('MedicoUid extraído:', medicoUid);

  const [fontsLoaded] = useFonts({
    'KronaOne-Regular': require('../imagens/KronaOne-Regular.ttf'),
  });

  useEffect(() => {
    carregarConversa();
  }, [pacienteUid, medicoUid]);

  // Sistema de auto-refresh para mensagens instantâneas
  useEffect(() => {
    if (!autoRefreshEnabled || !pacienteUid) return;

    console.log('⚡ Iniciando auto-refresh para conversa instantânea');
    
    const interval = setInterval(async () => {
      try {
        const medicoResult = await getCurrentMedico();
        if (medicoResult.success) {
          const medicoIdFinal = medicoUid || medicoResult.user?.uid;
          
          if (medicoIdFinal) {
            const conversaResult = await getConversaPaciente(pacienteUid, medicoIdFinal);
            
            if (conversaResult.success) {
              setMensagens(prev => {
                const novasMensagensIds = conversaResult.mensagens.map(m => m.id);
                const mensagensAntigasIds = prev.map(m => m.id);
                
                const temNovasMensagens = novasMensagensIds.some(id => !mensagensAntigasIds.includes(id));
                
                if (temNovasMensagens) {
                  console.log('💬 Nova mensagem na conversa detectada!');
                  setLastUpdate(new Date());
                  
                  // Marcar novas mensagens como lidas automaticamente
                  const mensagensNaoLidas = conversaResult.mensagens.filter(m => !m.lida && m.remetente === 'paciente');
                  mensagensNaoLidas.forEach(async (mensagem) => {
                    await marcarMensagemComoLida(mensagem.id);
                  });
                }
                
                return conversaResult.mensagens;
              });
            }
          }
        }
      } catch (error) {
        console.error('Auto-refresh conversa erro:', error);
      }
    }, 3000); // Atualizar a cada 3 segundos (mais frequente na conversa)

    return () => {
      console.log('🛑 Parando auto-refresh da conversa');
      clearInterval(interval);
    };
  }, [autoRefreshEnabled, pacienteUid, medicoUid]);

  const carregarConversa = async () => {
    setLoading(true);
    try {
      // Carregar dados do médico
      console.log('Carregando dados do médico...');
      const medicoResult = await getCurrentMedico();
      console.log('Resultado getCurrentMedico:', medicoResult);
      
      if (medicoResult.success) {
        // Incluir o UID junto com os dados do médico
        const medicoCompleto = {
          ...medicoResult.medico,
          uid: medicoResult.user?.uid
        };
        setMedicoAtual(medicoCompleto);
        console.log(' Médico carregado com UID:', medicoCompleto);
        console.log(' UID extraído:', medicoResult.user?.uid);
      } else {
        console.error(' Erro ao carregar médico:', medicoResult.error);
      }

      // Carregar conversa
      if (pacienteUid && (medicoUid || medicoResult.user?.uid)) {
        const medicoIdFinal = medicoUid || medicoResult.user?.uid;
        
        const conversaResult = await getConversaPaciente(pacienteUid, medicoIdFinal);
        if (conversaResult.success) {
          setMensagens(conversaResult.mensagens);
          setPacienteInfo({
            nome: conversaResult.pacienteNome || pacienteNome,
            email: conversaResult.pacienteEmail
          });
          
          // Marcar mensagens não lidas como lidas
          const mensagensNaoLidas = conversaResult.mensagens.filter(m => !m.lida);
          for (const mensagem of mensagensNaoLidas) {
            await marcarMensagemComoLida(mensagem.id);
          }
          
          console.log(`${conversaResult.mensagens.length} mensagens carregadas na conversa`);
        } else {
          Alert.alert('Erro', 'Não foi possível carregar a conversa: ' + conversaResult.error);
        }
      } else {
        Alert.alert('Erro', 'Dados insuficientes para carregar a conversa');
        if (navigation) {
          navigation.goBack();
        }
      }
    } catch (error) {
      console.error('Erro ao carregar conversa:', error);
      Alert.alert('Erro', 'Erro inesperado ao carregar conversa');
    } finally {
      setLoading(false);
    }
  };

  const handleEnviarMensagem = async () => {
    console.log('=== BOTÃO ENVIAR MENSAGEM CLICADO ===');
    console.log('Nova mensagem:', novaMensagem);
    console.log('PacienteUid:', pacienteUid);
    console.log('MedicoAtual completo:', medicoAtual);
    console.log('MedicoAtual.uid:', medicoAtual?.uid);
    console.log('MedicoUid via route:', medicoUid);
    console.log('Todas as keys do medicoAtual:', medicoAtual ? Object.keys(medicoAtual) : 'null');
    
    if (!novaMensagem.trim()) {
      console.log(' Mensagem vazia');
      Alert.alert('Atenção', 'Digite uma mensagem antes de enviar');
      return;
    }

    if (!pacienteUid) {
      console.log('❌ PacienteUid não encontrado');
      Alert.alert('Erro', 'ID do paciente não encontrado');
      return;
    }
    
    const medicoUidFinal = medicoAtual?.uid || medicoUid;
    console.log('MedicoUID final escolhido:', medicoUidFinal);
    
    if (!medicoUidFinal) {
      console.log(' MedicoUid não encontrado em nenhuma fonte');
      Alert.alert('Erro', 'ID do médico não encontrado. Tente recarregar a página.');
      return;
    }

    console.log(' Validações passaram, enviando mensagem...');
    setEnviandoMensagem(true);
    
    try {
      console.log('Chamando enviarRespostaMedico com:', {
        pacienteUid,
        medicoUid: medicoAtual.uid,
        mensagem: novaMensagem.trim()
      });
      
      const result = await enviarRespostaMedico(
        pacienteUid,
        medicoUidFinal,
        novaMensagem.trim()
      );

      console.log('Resultado do envio:', result);

      if (result.success) {
        console.log(' Mensagem enviada com sucesso!');
        
        // Adicionar mensagem à lista local imediatamente (UX instantânea)
        const novaMensagemObj = {
          id: result.mensagemId,
          pacienteUid: pacienteUid,  // Corrigido para usar pacienteUid
          mensagem: novaMensagem.trim(),
          data: new Date(),
          status: "enviada",
          lida: false,
          remetente: "medico",
          remetenteUid: medicoUidFinal,
          destinatarioUid: pacienteUid
        };

        console.log('✨ Adicionando mensagem à lista local para UX instantânea:', novaMensagemObj);
        setMensagens(prev => {
          const novaLista = [...prev, novaMensagemObj];
          console.log(`📝 Nova lista de mensagens: ${novaLista.length} mensagens`);
          return novaLista;
        });
        setNovaMensagem('');
        setLastUpdate(new Date());
        
        // Não mostrar alert para não interromper a conversa
        console.log('✅ Mensagem enviada e adicionada instantaneamente!');
      } else {
        console.log(' Erro no resultado:', result.error);
        Alert.alert('Erro', 'Não foi possível enviar a mensagem: ' + result.error);
      }
    } catch (error) {
      console.error(' Erro completo ao enviar mensagem:', error);
      console.error('Stack trace:', error.stack);
      Alert.alert('Erro', 'Erro inesperado ao enviar mensagem: ' + error.message);
    } finally {
      setEnviandoMensagem(false);
    }
  };

  const formatarData = (timestamp) => {
    if (!timestamp) return 'Data não informada';
    const data = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return data.toLocaleDateString('pt-BR') + ' às ' + data.toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatarDataCurta = (timestamp) => {
    if (!timestamp) return '';
    const data = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    const hoje = new Date();
    
    if (data.toDateString() === hoje.toDateString()) {
      return data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    }
    
    return data.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  };

  if (!fontsLoaded || loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#AFF2E0" />
        <Text style={styles.loadingText}>Carregando conversa...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Header 
        userName={medicoAtual?.nome || "Médico"} 
        onMenuPress={() => navigation ? navigation.navigate('Home') : navigateTo('Home')} 
        onLogoPress={() => navigation ? navigation.navigate('Home') : navigateTo('Home')}
        onUserPress={() => navigation ? navigation.navigate('EditarPerfil') : navigateTo('EditarPerfil')}
      />

      <View style={styles.titleContainer}>
        <Text style={styles.pageTitle}>Conversa</Text>
        <Text style={styles.subtitle}>
          {pacienteNome || pacienteInfo?.nome || 'Paciente'} • {mensagens.length} mensagens
        </Text>
        
        {/* Indicador de Auto-refresh */}
        <View style={styles.autoRefreshIndicator}>
          <View style={styles.autoRefreshStatus}>
            <View style={[styles.statusDot, { backgroundColor: autoRefreshEnabled ? '#4CAF50' : '#FF6B6B' }]} />
            <Text style={styles.autoRefreshText}>
              {autoRefreshEnabled ? '💬 Conversa em tempo real' : '⏸️ Tempo real pausado'}
            </Text>
            
            <TouchableOpacity
              style={styles.toggleAutoRefresh}
              onPress={() => {
                setAutoRefreshEnabled(!autoRefreshEnabled);
                if (!autoRefreshEnabled) setLastUpdate(new Date());
              }}
            >
              <Text style={styles.toggleText}>
                {autoRefreshEnabled ? '⏸️' : '▶️'}
              </Text>
            </TouchableOpacity>
          </View>
          
          {lastUpdate && (
            <Text style={styles.lastUpdateText}>
              Última mensagem: {lastUpdate.toLocaleTimeString('pt-BR', { 
                hour: '2-digit', 
                minute: '2-digit',
                second: '2-digit'
              })}
            </Text>
          )}
        </View>
      </View>

      <View style={styles.mainCard}>
        {/* Lista de Mensagens */}
        <ScrollView 
          style={styles.messagesContainer}
          showsVerticalScrollIndicator={false}
        >
          {mensagens.length > 0 ? (
            mensagens.map((mensagem, index) => {
              console.log(`Mensagem ${index}:`, {
                id: mensagem.id,
                remetente: mensagem.remetente,
                remetenteUid: mensagem.remetenteUid,
                medicoId: mensagem.medicoId,
                pacienteId: mensagem.pacienteId,
                medicoAtualUid: medicoAtual?.uid
              });
              
              // Detectar remetente com lógica melhorada
              let isFromMedico = false;
              
              if (mensagem.remetente === 'medico') {
                isFromMedico = true;
              } else if (mensagem.remetente === 'paciente') {
                isFromMedico = false;
              } else if (mensagem.remetenteUid) {
                // Se tem remetenteUid, comparar com o médico atual
                const medicoUidParaComparacao = medicoAtual?.uid || medicoUid;
                isFromMedico = mensagem.remetenteUid === medicoUidParaComparacao;
              } else {
                // Lógica para mensagens antigas sem campo remetente
                // Se a mensagem tem medicoId igual ao médico atual como destinatário, foi enviada pelo paciente
                // Se a mensagem tem pacienteId como destinatário, foi enviada pelo médico
                const medicoUidParaComparacao = medicoAtual?.uid || medicoUid;
                isFromMedico = mensagem.medicoId !== medicoUidParaComparacao;
              }
              
              console.log(`Mensagem ${index} é do médico:`, isFromMedico);
              
              return (
                <View 
                  key={mensagem.id || index} 
                  style={[
                    styles.messageItem,
                    isFromMedico ? styles.messageFromMedico : styles.messageFromPaciente
                  ]}
                >
                  <View style={styles.messageHeader}>
                    <Text style={styles.messageSender}>
                      {isFromMedico ? 
                        (medicoAtual?.nome?.startsWith('Dr.') ? medicoAtual.nome : `Dr. ${medicoAtual?.nome || 'Médico'}`) 
                        : pacienteInfo?.nome || 'Paciente'}
                    </Text>
                    <Text style={styles.messageTime}>
                      {formatarDataCurta(mensagem.data)}
                    </Text>
                  </View>
                  
                  <Text style={styles.messageText}>
                    {mensagem.mensagem}
                  </Text>
                  
                  <View style={styles.messageFooter}>
                    <Text style={styles.messageStatus}>
                      {mensagem.lida ? 'Lida' : 'Enviada'} • {formatarData(mensagem.data)}
                    </Text>
                  </View>
                </View>
              );
            })
          ) : (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>Nenhuma mensagem nesta conversa</Text>
            </View>
          )}
        </ScrollView>

        {/* Área de Envio de Mensagem */}
        <View style={styles.sendMessageContainer}>
          <Text style={styles.sendMessageTitle}>Enviar Mensagem</Text>
          
          <TextInput
            style={styles.messageInput}
            value={novaMensagem}
            onChangeText={setNovaMensagem}
            placeholder="Digite sua mensagem..."
            multiline={true}
            numberOfLines={3}
            textAlignVertical="top"
            maxLength={500}
          />
          
          <View style={styles.sendButtonContainer}>
            <Text style={styles.characterCount}>
              {novaMensagem.length}/500 caracteres
            </Text>
            
            <TouchableOpacity
              style={[
                styles.sendButton, 
                (enviandoMensagem || !novaMensagem.trim()) && styles.sendButtonDisabled
              ]}
              onPress={handleEnviarMensagem}
              disabled={enviandoMensagem || !novaMensagem.trim()}
            >
              <Text style={styles.sendButtonText}>
                {enviandoMensagem ? 'Enviando...' : 'Enviar Mensagem'}
              </Text>
            </TouchableOpacity>
            
            {/* Botão para recarregar dados do médico se houver problemas */}
            {(!medicoAtual?.uid && !medicoUid) && (
              <TouchableOpacity
                style={[styles.sendButton, { backgroundColor: '#FF6B6B', marginTop: 10 }]}
                onPress={() => {
                  console.log('🔄 Recarregando dados do médico...');
                  carregarConversa();
                  Alert.alert('Recarregando', 'Tentando recarregar dados do médico...');
                }}
              >
                <Text style={styles.sendButtonText}>🔄 Recarregar Médico</Text>
              </TouchableOpacity>
            )}

            {/* Botão de Debug - Apenas em desenvolvimento */}
            {__DEV__ && (
              <TouchableOpacity
                style={[styles.sendButton, { backgroundColor: '#FF9800', marginTop: 10 }]}
                onPress={() => {
                  console.log('=== DEBUG INFO ===');
                  console.log('PacienteUid:', pacienteUid);
                  console.log('PacienteNome:', pacienteNome);
                  console.log('MedicoUid route:', medicoUid);
                  console.log('MedicoAtual:', medicoAtual);
                  console.log('MedicoAtual.uid:', medicoAtual?.uid);
                  console.log('Total mensagens:', mensagens.length);
                  console.log('Nova mensagem:', novaMensagem);
                  
                  Alert.alert(
                    'Debug Info',
                    `Paciente: ${pacienteUid}\nMédico Atual UID: ${medicoAtual?.uid}\nMédico Route UID: ${medicoUid}\nMensagens: ${mensagens.length}\nTexto: "${novaMensagem}"`
                  );
                }}
              >
                <Text style={styles.sendButtonText}>🔍 Debug</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>

      <TouchableOpacity 
        style={styles.backButton}
        onPress={() => navigation ? navigation.goBack() : navigateTo('MensagensMedico')}
      >
        <Text style={styles.backText}>Voltar às Mensagens</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1A2253',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1A2253',
  },
  loadingText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: 'KronaOne-Regular',
    marginTop: 10,
  },
  titleContainer: {
    padding: 20,
  },
  pageTitle: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 20,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 12,
    color: '#AFF2E0',
    textAlign: 'center',
    marginTop: 5,
  },
  mainCard: {
    backgroundColor: '#FFFFFF',
    margin: 15,
    borderRadius: 10,
    padding: 15,
    flex: 1,
  },
  messagesContainer: {
    flex: 1,
    maxHeight: 300,
    marginBottom: 20,
  },
  messageItem: {
    marginBottom: 15,
    padding: 12,
    borderRadius: 10,
    maxWidth: '85%',
  },
  messageFromPaciente: {
    backgroundColor: '#E3F2FD',
    alignSelf: 'flex-start',
    borderBottomLeftRadius: 3,
  },
  messageFromMedico: {
    backgroundColor: '#E8F5E8',
    alignSelf: 'flex-end',
    borderBottomRightRadius: 3,
  },
  messageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  messageSender: {
    fontSize: 11,
    fontFamily: 'KronaOne-Regular',
    color: '#1A2253',
    fontWeight: 'bold',
  },
  messageTime: {
    fontSize: 10,
    fontFamily: 'KronaOne-Regular',
    color: '#666',
  },
  messageText: {
    fontSize: 13,
    fontFamily: 'KronaOne-Regular',
    color: '#333',
    lineHeight: 18,
    marginBottom: 5,
  },
  messageFooter: {
    alignItems: 'flex-end',
  },
  messageStatus: {
    fontSize: 9,
    fontFamily: 'KronaOne-Regular',
    color: '#888',
    fontStyle: 'italic',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyText: {
    fontSize: 14,
    color: '#666',
    fontFamily: 'KronaOne-Regular',
    textAlign: 'center',
  },
  sendMessageContainer: {
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    paddingTop: 15,
  },
  sendMessageTitle: {
    fontSize: 16,
    fontFamily: 'KronaOne-Regular',
    color: '#1A2253',
    marginBottom: 10,
    fontWeight: 'bold',
  },
  messageInput: {
    borderWidth: 2,
    borderColor: '#1A2253',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    fontFamily: 'KronaOne-Regular',
    color: '#1A2253',
    minHeight: 80,
    textAlignVertical: 'top',
    marginBottom: 10,
  },
  sendButtonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  characterCount: {
    fontSize: 11,
    fontFamily: 'KronaOne-Regular',
    color: '#666',
  },
  sendButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  sendButtonDisabled: {
    backgroundColor: '#B0C4DE',
  },
  sendButtonText: {
    fontSize: 12,
    fontFamily: 'KronaOne-Regular',
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  backButton: {
    backgroundColor: 'transparent',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    borderRadius: 10,
    paddingVertical: 15,
    marginHorizontal: 20,
    marginBottom: 20,
  },
  backText: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 16,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  
  // Estilos para auto-refresh
  autoRefreshIndicator: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
    padding: 8,
    marginTop: 8,
    alignItems: 'center',
  },
  autoRefreshStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  autoRefreshText: {
    fontSize: 10,
    color: '#AFF2E0',
    fontFamily: 'KronaOne-Regular',
    fontWeight: 'bold',
    flex: 1,
  },
  toggleAutoRefresh: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 4,
    marginLeft: 8,
  },
  toggleText: {
    fontSize: 12,
    color: '#FFFFFF',
  },
  lastUpdateText: {
    fontSize: 9,
    color: '#FFFFFF',
    fontFamily: 'KronaOne-Regular',
    opacity: 0.8,
  },
});

export default ConversaMensagemScreen;
