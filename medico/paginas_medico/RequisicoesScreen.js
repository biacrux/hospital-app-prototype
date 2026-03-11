import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { useFonts } from 'expo-font';
import Header from './Header';
import { getCurrentMedico } from '../services/AuthService';
import { getOcorrenciasDoMedico, getOcorrenciasDoPaciente, getTodasOcorrenciasDebug, marcarComoLida, marcarComoRespondida } from '../services/OcorrenciaService';

const RequisicoesScreen = ({ navigateTo, navigation, route }) => {
  const [filtro, setFiltro] = useState('Pendentes');
  const [medicoAtual, setMedicoAtual] = useState(null);
  const [ocorrencias, setOcorrencias] = useState([]);
  const [ocorrenciasFiltradas, setOcorrenciasFiltradas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showFiltroDropdown, setShowFiltroDropdown] = useState(false);
  const [pacienteEspecifico, setPacienteEspecifico] = useState(null);

  const filtroOptions = ['Todas', 'Pendentes', 'Respondidas', 'Não Lidas'];

  const [fontsLoaded] = useFonts({
    'KronaOne-Regular': require('../imagens/KronaOne-Regular.ttf'),
  });

  useEffect(() => {
    // Verificar se há parâmetros de rota para paciente específico
    const pacienteUid = route?.params?.pacienteUid;
    const pacienteNome = route?.params?.pacienteNome;
    
    if (pacienteUid && pacienteNome) {
      setPacienteEspecifico({ uid: pacienteUid, nome: pacienteNome });
      setFiltro('Todas'); // Mostrar todas as requisições do paciente específico
    }
    
    carregarDados();
  }, [route?.params]);

  useEffect(() => {
    filtrarOcorrencias();
  }, [ocorrencias, filtro]);

  const carregarDados = async () => {
    setLoading(true);
    try {
      // Carregar dados do médico
      const medicoResult = await getCurrentMedico();
      if (medicoResult.success) {
        setMedicoAtual(medicoResult.medico);
        
        // Verificar se é para buscar requisições de paciente específico
        const pacienteUid = route?.params?.pacienteUid;
        
        let ocorrenciasResult;
        if (pacienteUid) {
          // Buscar apenas ocorrências do paciente específico
          ocorrenciasResult = await getOcorrenciasDoPaciente(pacienteUid, medicoResult.user.uid);
        } else {
          // TEMPORÁRIO: Buscar todas as ocorrências para debug
          console.log('=== MODO DEBUG: Mostrando todas as ocorrências ===');
          ocorrenciasResult = await getTodasOcorrenciasDebug();
          
          // Comentado temporariamente para debug:
          // ocorrenciasResult = await getOcorrenciasDoMedico(medicoResult.user.uid);
        }
        
        if (ocorrenciasResult.success) {
          setOcorrencias(ocorrenciasResult.ocorrencias);
          console.log(`${ocorrenciasResult.ocorrencias.length} requisições encontradas`);
        } else {
          Alert.alert('Erro', 'Não foi possível carregar as requisições: ' + ocorrenciasResult.error);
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

  const filtrarOcorrencias = () => {
    let filtradas = [...ocorrencias];
    
    switch (filtro) {
      case 'Pendentes':
        filtradas = filtradas.filter(o => o.status === 'pendente');
        break;
      case 'Respondidas':
        filtradas = filtradas.filter(o => o.status === 'respondida');
        break;
      case 'Não Lidas':
        filtradas = filtradas.filter(o => !o.lida);
        break;
      case 'Todas':
      default:
        // Mostrar todas
        break;
    }
    
    setOcorrenciasFiltradas(filtradas);
  };

  const handleMarcarComoLida = async (ocorrenciaId) => {
    try {
      const result = await marcarComoLida(ocorrenciaId);
      if (result.success) {
        // Atualizar estado local
        setOcorrencias(prev => prev.map(o => 
          o.id === ocorrenciaId ? { ...o, lida: true, dataLeitura: new Date() } : o
        ));
        console.log('Ocorrência marcada como lida');
      } else {
        Alert.alert('Erro', 'Não foi possível marcar como lida');
      }
    } catch (error) {
      console.error('Erro ao marcar como lida:', error);
    }
  };

  const handleMarcarComoRespondida = async (ocorrenciaId, ocorrenciaNome) => {
    try {
      Alert.alert(
        'Marcar como Respondida',
        `Deseja marcar a requisição de ${ocorrenciaNome} como respondida?`,
        [
          {
            text: 'Cancelar',
            style: 'cancel'
          },
          {
            text: 'Confirmar',
            onPress: async () => {
              const result = await marcarComoRespondida(ocorrenciaId);
              if (result.success) {
                // Atualizar estado local
                setOcorrencias(prev => prev.map(o => 
                  o.id === ocorrenciaId ? { 
                    ...o, 
                    status: 'respondida', 
                    dataResposta: new Date(),
                    lida: true 
                  } : o
                ));
                Alert.alert('Sucesso', 'Requisição marcada como respondida!');
              } else {
                Alert.alert('Erro', 'Não foi possível marcar como respondida');
              }
            }
          }
        ]
      );
    } catch (error) {
      console.error('Erro ao marcar como respondida:', error);
    }
  };

  const handleVerDetalhes = async (ocorrencia) => {
    // Marcar como lida automaticamente ao visualizar
    if (!ocorrencia.lida) {
      await handleMarcarComoLida(ocorrencia.id);
    }
    
    // Navegar para tela de detalhes
    if (navigation) {
      navigation.navigate('VerRequisicao', { 
        ocorrenciaId: ocorrencia.id,
        ocorrenciaInfo: ocorrencia 
      });
    } else {
      navigateTo('VerRequisicao');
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

  const getStatusColor = (ocorrencia) => {
    if (!ocorrencia.lida) return '#FFB6C1'; // Rosa para não lida
    if (ocorrencia.status === 'respondida') return '#90EE90'; // Verde para respondida
    return '#FFE4B5'; // Bege para lida mas não respondida
  };

  const getStatusText = (ocorrencia) => {
    if (!ocorrencia.lida) return 'NOVA';
    if (ocorrencia.status === 'respondida') return 'RESP';
    return 'LIDA';
  };

  if (!fontsLoaded || loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#AFF2E0" />
        <Text style={styles.loadingText}>Carregando requisições...</Text>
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
          {pacienteEspecifico ? `Requisições - ${pacienteEspecifico.nome}` : 'Requisições'}
        </Text>
        <Text style={styles.subtitle}>
          {ocorrenciasFiltradas.length} requisições • Filtro: {filtro}
          {pacienteEspecifico && ' • Paciente específico'}
        </Text>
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

        <View style={styles.requestsList}>
          {ocorrenciasFiltradas.length > 0 ? (
            ocorrenciasFiltradas.map((ocorrencia) => (
              <View key={ocorrencia.id} style={styles.requestItem}>
                <View style={styles.requestInfo}>
                  <Text style={styles.requestText}>Paciente:</Text>
                  <Text style={styles.requestValue}>{ocorrencia.pacienteNome}</Text>
                  
                  <Text style={styles.requestText}>Data:</Text>
                  <Text style={styles.requestValue}>{formatarData(ocorrencia.data)}</Text>
                  
                  <Text style={styles.requestText}>Mensagem:</Text>
                  <Text style={[styles.requestValue, styles.mensagemPreview]} numberOfLines={2}>
                    {ocorrencia.mensagem}
                  </Text>
                  
                  <Text style={styles.requestText}>Status:</Text>
                  <Text style={[styles.requestValue, { color: ocorrencia.status === 'respondida' ? '#4CAF50' : '#FF9800' }]}>
                    {ocorrencia.status === 'respondida' ? 'Respondida' : 'Pendente'}
                  </Text>
                </View>
                
                <View style={styles.requestButtons}>
                  <TouchableOpacity 
                    style={[styles.statusButton, { backgroundColor: getStatusColor(ocorrencia) }]}
                  >
                    <Text style={styles.statusButtonText}>{getStatusText(ocorrencia)}</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    style={styles.verButton}
                    onPress={() => handleVerDetalhes(ocorrencia)}
                  >
                    <Text style={styles.verButtonText}>Ver</Text>
                  </TouchableOpacity>
                  
                  {ocorrencia.status === 'pendente' && (
                    <TouchableOpacity 
                      style={styles.responderButton}
                      onPress={() => handleMarcarComoRespondida(ocorrencia.id, ocorrencia.pacienteNome)}
                    >
                      <Text style={styles.responderButtonText}>Responder</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            ))
          ) : (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>
                {filtro === 'Todas' ? 'Nenhuma requisição encontrada' : `Nenhuma requisição ${filtro.toLowerCase()}`}
              </Text>
            </View>
          )}
        </View>

        <TouchableOpacity 
          style={styles.refreshButton}
          onPress={carregarDados}
        >
          <Text style={styles.refreshButtonText}>Atualizar Requisições</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.refreshButton, { backgroundColor: '#FF9800', marginTop: 10 }]}
          onPress={async () => {
            console.log('=== BOTÃO DEBUG CLICADO ===');
            const debugResult = await getTodasOcorrenciasDebug();
            console.log('Resultado debug completo:', debugResult);
            Alert.alert(
              'DEBUG: Ocorrências', 
              `Encontradas ${debugResult.ocorrencias?.length || 0} ocorrências no total.\n\nVeja o console para detalhes.`
            );
          }}
        >
          <Text style={styles.refreshButtonText}>🔍 DEBUG: Ver Todas</Text>
        </TouchableOpacity>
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
  requestsList: {
    marginBottom: 20,
  },
  requestItem: {
    borderWidth: 2,
    borderColor: '#1A2253',
    borderRadius: 8,
    padding: 15,
    marginBottom: 15,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  requestInfo: {
    flex: 2,
  },
  requestText: {
    fontSize: 11,
    color: '#666',
    fontFamily: 'KronaOne-Regular',
    marginTop: 5,
  },
  requestValue: {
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
  requestButtons: {
    flex: 1,
    justifyContent: 'space-between',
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
  verButton: {
    backgroundColor: '#AFF2E0',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 5,
    marginBottom: 8,
    minWidth: 60,
  },
  verButtonText: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 12,
    color: '#1A2253',
    textAlign: 'center',
  },
  responderButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 5,
    minWidth: 60,
  },
  responderButtonText: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 10,
    color: '#FFFFFF',
    textAlign: 'center',
    fontWeight: 'bold',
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
  emptyContainer: {
    padding: 30,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: '#666',
    fontFamily: 'KronaOne-Regular',
    textAlign: 'center',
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
});

export default RequisicoesScreen;