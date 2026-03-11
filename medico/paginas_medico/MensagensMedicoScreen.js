import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { useFonts } from 'expo-font';
import Header from './Header';
import { getCurrentMedico } from '../services/AuthService';
import { getMensagensDoMedico, getTodasMensagensDebug, marcarMensagemComoLida, getConversaPaciente, getMensagemEspecifica } from '../services/MensagemService';

const MensagensMedicoScreen = ({ navigateTo, navigation, route }) => {
  const [filtro, setFiltro] = useState('Não Lidas');
  const [medicoAtual, setMedicoAtual] = useState(null);
  const [mensagens, setMensagens] = useState([]);
  const [mensagensFiltradas, setMensagensFiltradas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showFiltroDropdown, setShowFiltroDropdown] = useState(false);
  const [pacienteEspecifico, setPacienteEspecifico] = useState(null);
  const [autoRefreshEnabled, setAutoRefreshEnabled] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(null);

  const filtroOptions = ['Todas', 'Não Lidas', 'Lidas'];

  const [fontsLoaded] = useFonts({
    'KronaOne-Regular': require('../imagens/KronaOne-Regular.ttf'),
  });

  useEffect(() => {
    // Verificar se há parâmetros de rota para paciente específico
    const pacienteUid = route?.params?.pacienteUid;
    const pacienteNome = route?.params?.pacienteNome;
    
    if (pacienteUid && pacienteNome) {
      setPacienteEspecifico({ uid: pacienteUid, nome: pacienteNome });
      setFiltro('Todas'); // Mostrar todas as mensagens do paciente específico
    }
    
    carregarDados();
  }, [route?.params]);

  useEffect(() => {
    filtrarMensagens();
  }, [mensagens, filtro]);

  // Sistema de auto-refresh para mensagens instantâneas
  useEffect(() => {
    if (!autoRefreshEnabled) return;

    console.log('⚡ Iniciando sistema de auto-refresh para mensagens instantâneas');
    
    const interval = setInterval(async () => {
      console.log('🔄 Auto-refresh: Buscando novas mensagens...');
      
      // Carregar mensagens sem mostrar loading
      try {
        const medicoResult = await getCurrentMedico();
        if (medicoResult.success) {
          const pacienteUid = route?.params?.pacienteUid;
          
          let mensagensResult;
          if (pacienteUid) {
            mensagensResult = await getConversaPaciente(pacienteUid, medicoResult.user.uid);
            
            if (mensagensResult.success) {
              mensagensResult = {
                success: true,
                mensagens: mensagensResult.mensagens.map(m => ({
                  ...m,
                  pacienteNome: mensagensResult.pacienteNome,
                  pacienteEmail: mensagensResult.pacienteEmail
                }))
              };
            }
          } else {
            mensagensResult = await getMensagensDoMedico(medicoResult.user.uid);
          }
          
          if (mensagensResult.success) {
            const novasMensagens = mensagensResult.mensagens;
            
            // Verificar se há mensagens novas
            setMensagens(prev => {
              const novasMensagensIds = novasMensagens.map(m => m.id);
              const mensagensAntigasIds = prev.map(m => m.id);
              
              const temNovasMensagens = novasMensagensIds.some(id => !mensagensAntigasIds.includes(id));
              
              if (temNovasMensagens) {
                console.log('✨ Nova(s) mensagem(ns) detectada(s)!');
                setLastUpdate(new Date());
              }
              
              return novasMensagens;
            });
          }
        }
      } catch (error) {
        console.error('Auto-refresh erro:', error);
        // Não mostrar erro para o usuário em auto-refresh
      }
    }, 5000); // Atualizar a cada 5 segundos

    return () => {
      console.log('🛑 Parando auto-refresh');
      clearInterval(interval);
    };
  }, [autoRefreshEnabled, route?.params?.pacienteUid]);

  // Auto-scroll e notificação de novas mensagens
  useEffect(() => {
    if (lastUpdate) {
      console.log('📝 Novas mensagens carregadas:', lastUpdate.toLocaleTimeString());
    }
  }, [lastUpdate]);

  // Função DEBUG para testar mensagem específica
  const testarMensagemEspecifica = async () => {
    try {
      console.log('=== TESTANDO MENSAGEM ESPECÍFICA ===');
      const mensagemId = "RBkB6V74MHywNLF3pIsT"; // ID da mensagem problemática
      
      const resultado = await getMensagemEspecifica(mensagemId);
      
      if (resultado.success) {
        console.log('✅ Mensagem encontrada:', resultado.mensagem);
        Alert.alert(
          'Mensagem Encontrada!', 
          `ID: ${resultado.mensagem.id}\n` +
          `Remetente: ${resultado.mensagem.remetente}\n` +
          `RemetenteUid: ${resultado.mensagem.remetenteUid}\n` +
          `DestinatarioUid: ${resultado.mensagem.destinatarioUid}\n` +
          `PacienteUid: ${resultado.mensagem.pacienteUid}\n` +
          `Mensagem: ${resultado.mensagem.mensagem}\n` +
          `Lida: ${resultado.mensagem.lida ? 'Sim' : 'Não'}\n` +
          `Paciente: ${resultado.mensagem.pacienteNome}`
        );
      } else {
        console.log('❌ Mensagem não encontrada:', resultado.error);
        Alert.alert('Mensagem Não Encontrada', resultado.error);
      }
    } catch (error) {
      console.error('Erro ao testar mensagem:', error);
      Alert.alert('Erro', 'Erro ao testar mensagem: ' + error.message);
    }
  };

  const carregarDados = async () => {
    setLoading(true);
    try {
      // Carregar dados do médico
      const medicoResult = await getCurrentMedico();
      if (medicoResult.success) {
        setMedicoAtual(medicoResult.medico);
        
        // Verificar se é para filtrar por paciente específico
        const pacienteUid = route?.params?.pacienteUid;
        
        let mensagensResult;
        if (pacienteUid) {
          // Buscar mensagens de paciente específico - usar função de conversa
          mensagensResult = await getConversaPaciente(pacienteUid, medicoResult.user.uid);
          
          // Converter formato para compatibilidade
          if (mensagensResult.success) {
            mensagensResult = {
              success: true,
              mensagens: mensagensResult.mensagens.map(m => ({
                ...m,
                pacienteNome: mensagensResult.pacienteNome,
                pacienteEmail: mensagensResult.pacienteEmail
              }))
            };
          }
        } else {
          // Buscar mensagens do médico específico
          console.log('Buscando mensagens do médico:', medicoResult.user.uid);
          mensagensResult = await getMensagensDoMedico(medicoResult.user.uid);
        }
        
        if (mensagensResult.success) {
          setMensagens(mensagensResult.mensagens);
          console.log(`${mensagensResult.mensagens.length} mensagens encontradas`);
          
          // DEBUG: Log detalhado para identificar problemas
          console.log('=== DEBUG: DETALHES DAS MENSAGENS ===');
          console.log('UID do médico logado:', medicoResult.user.uid);
          mensagensResult.mensagens.forEach((msg, index) => {
            console.log(`Mensagem ${index + 1}:`, {
              id: msg.id,
              destinatarioUid: msg.destinatarioUid,
              remetenteUid: msg.remetenteUid,
              pacienteUid: msg.pacienteUid,
              remetente: msg.remetente,
              mensagem: msg.mensagem?.substring(0, 30) + '...',
              lida: msg.lida,
              data: msg.data?.toDate?.() || msg.data
            });
          });
          console.log('=====================================');
        } else {
          Alert.alert('Erro', 'Não foi possível carregar as mensagens: ' + mensagensResult.error);
        }
      } else {
        Alert.alert('Erro', 'Não foi possível identificar o médico logado');
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      Alert.alert('Erro', 'Erro inesperado ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const filtrarMensagens = () => {
    let filtradas = [...mensagens];
    
    // Filtrar por paciente específico se aplicável
    if (pacienteEspecifico) {
      filtradas = filtradas.filter(m => m.pacienteUid === pacienteEspecifico.uid);
    }
    
    // Aplicar filtro de status
    switch (filtro) {
      case 'Não Lidas':
        filtradas = filtradas.filter(m => !m.lida);
        break;
      case 'Lidas':
        filtradas = filtradas.filter(m => m.lida);
        break;
      case 'Todas':
      default:
        // Mostrar todas
        break;
    }
    
    setMensagensFiltradas(filtradas);
  };

  const handleMarcarComoLida = async (mensagemId) => {
    try {
      const result = await marcarMensagemComoLida(mensagemId);
      if (result.success) {
        // Atualizar estado local
        setMensagens(prev => prev.map(m => 
          m.id === mensagemId ? { ...m, lida: true, dataLeitura: new Date() } : m
        ));
        console.log('Mensagem marcada como lida');
      } else {
        Alert.alert('Erro', 'Não foi possível marcar como lida');
      }
    } catch (error) {
      console.error('Erro ao marcar como lida:', error);
    }
  };

  const handleVerConversa = async (mensagem) => {
    console.log('=== NAVEGANDO PARA CONVERSA ===');
    console.log('Mensagem selecionada:', mensagem);
    console.log('Parâmetros de navegação:', {
      pacienteUid: mensagem.pacienteUid,
      pacienteNome: mensagem.pacienteNome,
      medicoUid: medicoAtual?.uid
    });
    
    // Marcar como lida automaticamente ao visualizar
    if (!mensagem.lida) {
      console.log('Marcando mensagem como lida...');
      await handleMarcarComoLida(mensagem.id);
    }
    
    // Navegar para tela de conversa
    if (navigation) {
      navigation.navigate('ConversaMensagem', { 
        pacienteUid: mensagem.pacienteUid,
        pacienteNome: mensagem.pacienteNome,
        medicoUid: medicoAtual?.uid
      });
    } else {
      // Fallback para navegação simples
      navigateTo('ConversaMensagem');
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

  const getStatusColor = (mensagem) => {
    if (!mensagem.lida) return '#FFB6C1'; // Rosa para não lida
    return '#E8F5E8'; // Verde claro para lida
  };

  const getStatusText = (mensagem) => {
    if (!mensagem.lida) return 'NOVA';
    return 'LIDA';
  };

  if (!fontsLoaded || loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#AFF2E0" />
        <Text style={styles.loadingText}>Carregando mensagens...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Header 
        userName={medicoAtual?.nome || "Médico"} 
        onMenuPress={() => navigation ? navigation.navigate('Home') : navigateTo('Home')} 
        onLogoPress={() => navigation ? navigation.navigate('Home') : navigateTo('Home')}
        onUserPress={() => navigation ? navigation.navigate('EditarPerfil') : navigateTo('EditarPerfil')}
      />

      <View style={styles.titleContainer}>
        <Text style={styles.pageTitle}>
          {pacienteEspecifico ? `Mensagens - ${pacienteEspecifico.nome}` : 'Mensagens'}
        </Text>
        <Text style={styles.subtitle}>
          {mensagensFiltradas.length} mensagens • Filtro: {filtro}
          {pacienteEspecifico && ' • Paciente específico'}
        </Text>
        
        {/* Indicador de Auto-refresh */}
        <View style={styles.autoRefreshIndicator}>
          <View style={styles.autoRefreshStatus}>
            <View style={[styles.statusDot, { backgroundColor: autoRefreshEnabled ? '#4CAF50' : '#FF6B6B' }]} />
            <Text style={styles.autoRefreshText}>
              {autoRefreshEnabled ? '🔄 Auto-atualização ativa' : '⏸️ Auto-atualização pausada'}
            </Text>
          </View>
          
          {lastUpdate && (
            <Text style={styles.lastUpdateText}>
              Última atualização: {lastUpdate.toLocaleTimeString('pt-BR', { 
                hour: '2-digit', 
                minute: '2-digit',
                second: '2-digit'
              })}
            </Text>
          )}
        </View>
      </View>

      <View style={styles.mainCard}>
        <View style={styles.filterContainer}>
          <Text style={styles.filterLabel}>Filtrar por:</Text>
          <TouchableOpacity 
            style={styles.filterDropdown}
            onPress={() => setShowFiltroDropdown(!showFiltroDropdown)}
          >
            <Text style={styles.filterText}>{filtro}</Text>
            <Text style={styles.dropdownArrow}>▼</Text>
          </TouchableOpacity>
          
          {showFiltroDropdown && (
            <View style={styles.dropdownList}>
              {filtroOptions.map((opcao, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.dropdownItem}
                  onPress={() => {
                    setFiltro(opcao);
                    setShowFiltroDropdown(false);
                  }}
                >
                  <Text style={styles.dropdownItemText}>{opcao}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        <View style={styles.messagesList}>
          {mensagensFiltradas.length > 0 ? (
            mensagensFiltradas.map((mensagem) => (
              <View key={mensagem.id} style={styles.messageItem}>
                <View style={styles.messageInfo}>
                  <Text style={styles.messageText}>Paciente:</Text>
                  <Text style={styles.messageValue}>{mensagem.pacienteNome}</Text>
                  
                  <Text style={styles.messageText}>Data:</Text>
                  <Text style={styles.messageValue}>{formatarData(mensagem.data)}</Text>
                  
                  <Text style={styles.messageText}>Mensagem:</Text>
                  <Text style={[styles.messageValue, styles.mensagemPreview]} numberOfLines={2}>
                    {mensagem.mensagem}
                  </Text>
                  
                  <Text style={styles.messageText}>Status:</Text>
                  <Text style={[styles.messageValue, { color: mensagem.lida ? '#4CAF50' : '#FF9800' }]}>
                    {mensagem.lida ? 'Lida' : 'Não Lida'}
                  </Text>
                </View>
                
                <View style={styles.messageButtons}>
                  <TouchableOpacity 
                    style={[styles.statusButton, { backgroundColor: getStatusColor(mensagem) }]}
                  >
                    <Text style={styles.statusButtonText}>{getStatusText(mensagem)}</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    style={styles.conversaButton}
                    onPress={() => handleVerConversa(mensagem)}
                  >
                    <Text style={styles.conversaButtonText}>💬 Conversar</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    style={styles.verButton}
                    onPress={() => handleVerConversa(mensagem)}
                  >
                    <Text style={styles.verButtonText}>Ver Detalhes</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          ) : (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyTitle}>📭 Nenhuma Mensagem</Text>
              
              <Text style={styles.emptyText}>
                {pacienteEspecifico 
                  ? `Ainda não há conversas com ${pacienteEspecifico.nome}.`
                  : filtro === 'Todas' 
                    ? 'Você ainda não possui conversas de mensagens.' 
                    : `Nenhuma mensagem ${filtro.toLowerCase()} encontrada.`
                }
              </Text>
              
              <Text style={styles.emptySubtext}>
                💡 Para enviar uma mensagem, vá até "Pacientes Internados" e clique em "Mensagens" no paciente desejado.
              </Text>
              
              <TouchableOpacity
                style={styles.goToPatientsButton}
                onPress={() => navigation.navigate('PacientesInternados')}
              >
                <Text style={styles.goToPatientsButtonText}>👥 Ver Pacientes Internados</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        <View style={styles.actionButtonsContainer}>
          <TouchableOpacity 
            style={[styles.actionButton, { backgroundColor: '#1A2253' }]}
            onPress={() => {
              setLastUpdate(new Date());
              carregarDados();
            }}
          >
            <Text style={styles.actionButtonText}>🔄 Atualizar Agora</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.actionButton, { backgroundColor: autoRefreshEnabled ? '#FF6B6B' : '#4CAF50' }]}
            onPress={() => {
              setAutoRefreshEnabled(!autoRefreshEnabled);
              if (!autoRefreshEnabled) {
                setLastUpdate(new Date());
              }
            }}
          >
            <Text style={styles.actionButtonText}>
              {autoRefreshEnabled ? '⏸️ Pausar Auto-Refresh' : '▶️ Ativar Auto-Refresh'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.actionButton, { backgroundColor: '#FF9800' }]}
            onPress={testarMensagemEspecifica}
          >
            <Text style={styles.actionButtonText}>🐛 Debug</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.actionButton, { backgroundColor: '#4CAF50' }]}
            onPress={() => navigation.navigate('PacientesInternados')}
          >
            <Text style={styles.actionButtonText}>👥 Pacientes</Text>
          </TouchableOpacity>
        </View>
      </View>

      <TouchableOpacity 
        style={styles.backButton}
        onPress={() => navigation ? navigation.navigate('Home') : navigateTo('Home')}
      >
        <Text style={styles.backText}>Voltar</Text>
      </TouchableOpacity>
    </ScrollView>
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
    fontSize: 24,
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
    padding: 20,
    flex: 1,
  },
  filterContainer: {
    marginBottom: 20,
    position: 'relative',
    zIndex: 1000,
  },
  filterLabel: {
    fontSize: 14,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
    marginBottom: 8,
  },
  filterDropdown: {
    borderWidth: 2,
    borderColor: '#1A2253',
    borderRadius: 5,
    paddingVertical: 10,
    paddingHorizontal: 15,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  filterText: {
    fontSize: 14,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
  },
  dropdownArrow: {
    fontSize: 12,
    color: '#1A2253',
  },
  dropdownList: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 5,
    maxHeight: 200,
    zIndex: 1001,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  dropdownItem: {
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  dropdownItemText: {
    fontSize: 14,
    fontFamily: 'KronaOne-Regular',
    color: '#1A2253',
  },
  messagesList: {
    marginBottom: 20,
  },
  messageItem: {
    borderWidth: 2,
    borderColor: '#1A2253',
    borderRadius: 8,
    padding: 15,
    marginBottom: 15,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  messageInfo: {
    flex: 2,
  },
  messageText: {
    fontSize: 11,
    color: '#666',
    fontFamily: 'KronaOne-Regular',
    marginTop: 5,
  },
  messageValue: {
    fontSize: 13,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
    fontWeight: 'bold',
    marginBottom: 3,
  },
  mensagemPreview: {
    fontSize: 12,
    fontStyle: 'italic',
    color: '#555',
  },
  messageButtons: {
    flex: 1,
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    marginLeft: 10,
    minHeight: 120,
  },
  statusButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 5,
    marginBottom: 8,
    minWidth: 60,
  },
  statusButtonText: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 10,
    color: '#000000',
    textAlign: 'center',
    fontWeight: 'bold',
  },
  conversaButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderRadius: 5,
    marginBottom: 8,
    minWidth: 80,
  },
  conversaButtonText: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 11,
    color: '#FFFFFF',
    textAlign: 'center',
    fontWeight: 'bold',
  },
  verButton: {
    backgroundColor: '#AFF2E0',
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 5,
    minWidth: 60,
  },
  verButtonText: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 10,
    color: '#1A2253',
    textAlign: 'center',
  },
  refreshButton: {
    backgroundColor: '#1A2253',
    paddingVertical: 15,
    borderRadius: 5,
    marginTop: 10,
  },
  refreshButtonText: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 14,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  actionButtonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 15,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  actionButtonText: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  emptyContainer: {
    padding: 30,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 18,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
    textAlign: 'center',
    marginBottom: 15,
    fontWeight: 'bold',
  },
  emptyText: {
    fontSize: 14,
    color: '#666',
    fontFamily: 'KronaOne-Regular',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 15,
  },
  emptySubtext: {
    fontSize: 12,
    color: '#888',
    fontFamily: 'KronaOne-Regular',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
    fontStyle: 'italic',
  },
  goToPatientsButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
  },
  goToPatientsButtonText: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 12,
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
    fontSize: 18,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  
  // Estilos para auto-refresh
  autoRefreshIndicator: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
    padding: 10,
    marginTop: 10,
    alignItems: 'center',
  },
  autoRefreshStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  autoRefreshText: {
    fontSize: 11,
    color: '#AFF2E0',
    fontFamily: 'KronaOne-Regular',
    fontWeight: 'bold',
  },
  lastUpdateText: {
    fontSize: 10,
    color: '#FFFFFF',
    fontFamily: 'KronaOne-Regular',
    opacity: 0.8,
  },
});

export default MensagensMedicoScreen;