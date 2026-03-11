import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, Alert, ActivityIndicator } from 'react-native';
import { useFonts } from 'expo-font';
import Header from './Header';
import { getCurrentMedico } from '../services/AuthService';
import { getDetalhesOcorrencia, marcarComoLida, marcarComoRespondida } from '../services/OcorrenciaService';

const VerRequisicaoScreen = ({ navigateTo, navigation, route }) => {
  const [ocorrencia, setOcorrencia] = useState(null);
  const [medicoAtual, setMedicoAtual] = useState(null);
  const [loading, setLoading] = useState(true);
  const [respondendo, setRespondendo] = useState(false);
  const [respostaTexto, setRespostaTexto] = useState('');
  const [modoResposta, setModoResposta] = useState(false);

  const ocorrenciaId = route?.params?.ocorrenciaId;
  const ocorrenciaInfo = route?.params?.ocorrenciaInfo;

  const [fontsLoaded] = useFonts({
    'KronaOne-Regular': require('../imagens/KronaOne-Regular.ttf'),
  });

  useEffect(() => {
    carregarDados();
  }, [ocorrenciaId]);

  const carregarDados = async () => {
    setLoading(true);
    try {
      // Carregar dados do médico
      const medicoResult = await getCurrentMedico();
      if (medicoResult.success) {
        setMedicoAtual(medicoResult.medico);
      }

      // Carregar detalhes da ocorrência
      if (ocorrenciaId) {
        const ocorrenciaResult = await getDetalhesOcorrencia(ocorrenciaId);
        if (ocorrenciaResult.success) {
          setOcorrencia(ocorrenciaResult.ocorrencia);
          
          // Marcar como lida automaticamente ao visualizar
          if (!ocorrenciaResult.ocorrencia.lida) {
            await marcarComoLida(ocorrenciaId);
            setOcorrencia(prev => ({ ...prev, lida: true, dataLeitura: new Date() }));
          }
        } else {
          Alert.alert('Erro', 'Não foi possível carregar os detalhes da requisição');
          if (navigation) {
            navigation.goBack();
          }
        }
      } else if (ocorrenciaInfo) {
        // Usar dados passados via route params
        setOcorrencia(ocorrenciaInfo);
        
        // Marcar como lida se não estiver
        if (!ocorrenciaInfo.lida) {
          await marcarComoLida(ocorrenciaInfo.id);
          setOcorrencia(prev => ({ ...prev, lida: true, dataLeitura: new Date() }));
        }
      } else {
        Alert.alert('Erro', 'Dados da requisição não encontrados');
        if (navigation) {
          navigation.goBack();
        }
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      Alert.alert('Erro', 'Erro inesperado ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const handleMarcarComoRespondida = async () => {
    if (!ocorrencia?.id) {
      Alert.alert('Erro', 'ID da requisição não encontrado');
      return;
    }

    setRespondendo(true);
    try {
      const resposta = respostaTexto.trim() || "Requisição atendida pelo médico";
      const result = await marcarComoRespondida(ocorrencia.id, resposta);
      
      if (result.success) {
        setOcorrencia(prev => ({
          ...prev,
          status: 'respondida',
          resposta: resposta,
          dataResposta: new Date(),
          lida: true
        }));
        
        Alert.alert(
          'Sucesso', 
          'Requisição marcada como respondida!',
          [
            {
              text: 'OK',
              onPress: () => {
                if (navigation) {
                  navigation.goBack();
                } else {
                  navigateTo('Requisicoes');
                }
              }
            }
          ]
        );
      } else {
        Alert.alert('Erro', 'Não foi possível marcar como respondida: ' + result.error);
      }
    } catch (error) {
      console.error('Erro ao marcar como respondida:', error);
      Alert.alert('Erro', 'Erro inesperado ao processar resposta');
    } finally {
      setRespondendo(false);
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

  const getStatusColor = () => {
    if (!ocorrencia) return '#FFB6C1';
    if (!ocorrencia.lida) return '#FFB6C1'; // Rosa para não lida
    if (ocorrencia.status === 'respondida') return '#90EE90'; // Verde para respondida
    return '#FFE4B5'; // Bege para lida mas não respondida
  };

  const getStatusText = () => {
    if (!ocorrencia) return 'Carregando...';
    if (!ocorrencia.lida) return 'NÃO LIDA';
    if (ocorrencia.status === 'respondida') return 'RESPONDIDA';
    return 'LIDA - PENDENTE';
  };

  if (!fontsLoaded || loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#AFF2E0" />
        <Text style={styles.loadingText}>Carregando requisição...</Text>
      </View>
    );
  }

  if (!ocorrencia) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Requisição não encontrada</Text>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation ? navigation.goBack() : navigateTo('Requisicoes')}
        >
          <Text style={styles.backText}>Voltar</Text>
        </TouchableOpacity>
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
        <Text style={styles.pageTitle}>Detalhes da Requisição</Text>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor() }]}>
          <Text style={styles.statusBadgeText}>{getStatusText()}</Text>
        </View>
      </View>

      <View style={styles.mainCard}>
        {/* Informações do Paciente */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>PACIENTE</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Nome:</Text>
            <Text style={styles.infoValue}>{ocorrencia.pacienteNome}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Email:</Text>
            <Text style={styles.infoValue}>{ocorrencia.pacienteEmail}</Text>
          </View>
        </View>

        {/* Detalhes da Requisição */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>REQUISIÇÃO</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Data de Envio:</Text>
            <Text style={styles.infoValue}>{formatarData(ocorrencia.data)}</Text>
          </View>
          
          {ocorrencia.dataLeitura && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Data de Leitura:</Text>
              <Text style={styles.infoValue}>{formatarData(ocorrencia.dataLeitura)}</Text>
            </View>
          )}
          
          {ocorrencia.dataResposta && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Data de Resposta:</Text>
              <Text style={styles.infoValue}>{formatarData(ocorrencia.dataResposta)}</Text>
            </View>
          )}
        </View>

        {/* Mensagem */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>MENSAGEM DO PACIENTE</Text>
          <View style={styles.mensagemContainer}>
            <Text style={styles.mensagemTexto}>{ocorrencia.mensagem}</Text>
          </View>
        </View>

        {/* Resposta do Médico */}
        {ocorrencia.status === 'respondida' && ocorrencia.resposta && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>RESPOSTA DO MÉDICO</Text>
            <View style={[styles.mensagemContainer, styles.respostaContainer]}>
              <Text style={styles.mensagemTexto}>{ocorrencia.resposta}</Text>
            </View>
          </View>
        )}

        {/* Área de Resposta */}
        {ocorrencia.status === 'pendente' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>RESPONDER REQUISIÇÃO</Text>
            
            {!modoResposta ? (
              <TouchableOpacity
                style={styles.responderButton}
                onPress={() => setModoResposta(true)}
              >
                <Text style={styles.responderButtonText}>Escrever Resposta</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.respostaArea}>
                <TextInput
                  style={styles.respostaInput}
                  value={respostaTexto}
                  onChangeText={setRespostaTexto}
                  placeholder="Digite sua resposta para o paciente (opcional - será marcada como 'Requisição atendida pelo médico' se vazio)"
                  multiline={true}
                  numberOfLines={4}
                  textAlignVertical="top"
                />
                
                <View style={styles.respostaButtons}>
                  <TouchableOpacity
                    style={styles.cancelarButton}
                    onPress={() => {
                      setModoResposta(false);
                      setRespostaTexto('');
                    }}
                  >
                    <Text style={styles.cancelarButtonText}>Cancelar</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={[styles.enviarButton, respondendo && styles.enviarButtonDisabled]}
                    onPress={handleMarcarComoRespondida}
                    disabled={respondendo}
                  >
                    <Text style={styles.enviarButtonText}>
                      {respondendo ? 'Processando...' : 'Marcar como Respondida'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        )}

        {/* Botão de Resposta Rápida */}
        {ocorrencia.status === 'pendente' && !modoResposta && (
          <TouchableOpacity
            style={[styles.respostaRapidaButton, respondendo && styles.respostaRapidaButtonDisabled]}
            onPress={handleMarcarComoRespondida}
            disabled={respondendo}
          >
            <Text style={styles.respostaRapidaButtonText}>
              {respondendo ? 'Processando...' : 'Marcar como Respondida (Sem Mensagem)'}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      <TouchableOpacity 
        style={styles.backButton}
        onPress={() => navigation ? navigation.goBack() : navigateTo('Requisicoes')}
      >
        <Text style={styles.backText}>Voltar às Requisições</Text>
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
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1A2253',
    padding: 20,
  },
  errorText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontFamily: 'KronaOne-Regular',
    textAlign: 'center',
    marginBottom: 30,
  },
  titleContainer: {
    padding: 20,
    alignItems: 'center',
  },
  pageTitle: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 20,
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 10,
  },
  statusBadge: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 15,
  },
  statusBadgeText: {
    fontSize: 12,
    fontFamily: 'KronaOne-Regular',
    color: '#000000',
    fontWeight: 'bold',
  },
  mainCard: {
    backgroundColor: '#FFFFFF',
    margin: 15,
    borderRadius: 10,
    padding: 20,
    flex: 1,
  },
  section: {
    marginBottom: 25,
  },
  sectionTitle: {
    fontSize: 14,
    fontFamily: 'KronaOne-Regular',
    color: '#1A2253',
    fontWeight: 'bold',
    marginBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
    paddingBottom: 5,
  },
  infoRow: {
    flexDirection: 'row',
    marginBottom: 8,
    flexWrap: 'wrap',
  },
  infoLabel: {
    fontSize: 12,
    fontFamily: 'KronaOne-Regular',
    color: '#666',
    marginRight: 10,
    minWidth: '30%',
  },
  infoValue: {
    fontSize: 12,
    fontFamily: 'KronaOne-Regular',
    color: '#1A2253',
    fontWeight: 'bold',
    flex: 1,
  },
  mensagemContainer: {
    backgroundColor: '#F8F9FA',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 15,
    minHeight: 80,
  },
  respostaContainer: {
    backgroundColor: '#E8F5E8',
    borderColor: '#4CAF50',
  },
  mensagemTexto: {
    fontSize: 14,
    fontFamily: 'KronaOne-Regular',
    color: '#333',
    lineHeight: 20,
  },
  responderButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  responderButtonText: {
    fontSize: 14,
    fontFamily: 'KronaOne-Regular',
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  respostaArea: {
    marginTop: 10,
  },
  respostaInput: {
    borderWidth: 2,
    borderColor: '#1A2253',
    borderRadius: 8,
    padding: 15,
    fontSize: 14,
    fontFamily: 'KronaOne-Regular',
    color: '#1A2253',
    minHeight: 100,
    textAlignVertical: 'top',
    marginBottom: 15,
  },
  respostaButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  cancelarButton: {
    backgroundColor: '#FF6B6B',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    flex: 1,
  },
  cancelarButtonText: {
    fontSize: 12,
    fontFamily: 'KronaOne-Regular',
    color: '#FFFFFF',
    textAlign: 'center',
    fontWeight: 'bold',
  },
  enviarButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    flex: 2,
  },
  enviarButtonDisabled: {
    backgroundColor: '#B0C4DE',
  },
  enviarButtonText: {
    fontSize: 12,
    fontFamily: 'KronaOne-Regular',
    color: '#FFFFFF',
    textAlign: 'center',
    fontWeight: 'bold',
  },
  respostaRapidaButton: {
    backgroundColor: '#FF9800',
    paddingVertical: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  respostaRapidaButtonDisabled: {
    backgroundColor: '#B0C4DE',
  },
  respostaRapidaButtonText: {
    fontSize: 12,
    fontFamily: 'KronaOne-Regular',
    color: '#FFFFFF',
    fontWeight: 'bold',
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
    fontSize: 16,
    color: '#FFFFFF',
    textAlign: 'center',
  },
});

export default VerRequisicaoScreen;