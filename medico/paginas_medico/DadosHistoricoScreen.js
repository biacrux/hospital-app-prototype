import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { useFonts } from 'expo-font';
import Header from './Header';
import { getHistoricoPacienteCompleto } from '../services/ConsultaService';
import { getCurrentMedico } from '../services/AuthService';

const DadosHistoricoScreen = ({ navigateTo, navigation, tipo = 'validar', route }) => {
  const [fontsLoaded] = useFonts({
    'KronaOne-Regular': require('../imagens/KronaOne-Regular.ttf'),
  });
  
  const [historico, setHistorico] = useState([]);
  const [loading, setLoading] = useState(true);
  const [medicoAtual, setMedicoAtual] = useState(null);
  const [pacienteInfo, setPacienteInfo] = useState(null);
  
  const pacienteUid = route?.params?.pacienteUid;

  useEffect(() => {
    if (pacienteUid) {
      carregarHistorico();
    } else {
      Alert.alert('Erro', 'ID do paciente não fornecido');
    }
  }, [pacienteUid]);

  const carregarHistorico = async () => {
    try {
      setLoading(true);
      
      // Buscar médico atual
      const medicoResult = await getCurrentMedico();
      if (medicoResult.success) {
        setMedicoAtual(medicoResult.medico);
      }
      
      // Buscar histórico do paciente
      const historicoResult = await getHistoricoPacienteCompleto(pacienteUid);
      if (historicoResult.success) {
        setHistorico(historicoResult.historico);
        
        // Extrair informações básicas do paciente do primeiro registro
        if (historicoResult.historico.length > 0) {
          const primeiraConsulta = historicoResult.historico[0];
          setPacienteInfo({
            nome: primeiraConsulta.nomeCompleto,
            email: primeiraConsulta.email,
            telefone: primeiraConsulta.telefone,
            cpf: primeiraConsulta.cpf,
            dataNascimento: primeiraConsulta.dataNascimento
          });
        }
      } else {
        Alert.alert('Erro', 'Não foi possível carregar o histórico do paciente');
      }
    } catch (error) {
      console.error('Erro ao carregar histórico:', error);
      Alert.alert('Erro', 'Erro inesperado ao carregar histórico');
    } finally {
      setLoading(false);
    }
  };

  const formatarData = (timestamp) => {
    if (!timestamp) return 'N/A';
    const data = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return data.toLocaleDateString('pt-BR') + ' ' + data.toLocaleTimeString('pt-BR', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <ScrollView style={styles.container}>
      <Header 
        userName={medicoAtual?.nome || "Médico"} 
        onMenuPress={() => navigation ? navigation.navigate('Home') : navigateTo('Home')} 
        onLogoPress={() => navigation ? navigation.navigate('Home') : navigateTo('Home')}
        onUserPress={() => navigation ? navigation.navigate('EditarPerfil') : navigateTo('EditarPerfil')}
      />

      <View style={styles.titleContainer}>
        <Text style={styles.pageTitle}>Dados e Histórico</Text>
      </View>

      <View style={styles.mainCard}>
        <View style={styles.patientInfo}>
          {loading ? (
            <Text style={styles.infoText}>Carregando dados do paciente...</Text>
          ) : pacienteInfo ? (
            <>
              <Text style={styles.infoText}>Nome:</Text>
              <Text style={styles.infoValue}>{pacienteInfo.nome}</Text>
              <Text style={styles.infoText}>CPF: {pacienteInfo.cpf}</Text>
              <Text style={styles.infoText}>Telefone: {pacienteInfo.telefone}</Text>
              <Text style={styles.infoText}>Email: {pacienteInfo.email}</Text>
              {pacienteInfo.dataNascimento && (
                <Text style={styles.infoText}>Data de Nascimento: {pacienteInfo.dataNascimento}</Text>
              )}
            </>
          ) : (
            <Text style={styles.infoText}>Nenhum dado do paciente encontrado</Text>
          )}
        </View>

        {pacienteInfo && historico.length > 0 && (
          <View style={styles.currentStatusSection}>
            <Text style={styles.currentStatusTitle}>Status Atual</Text>
            <Text style={styles.currentStatusText}>
              Status: <Text style={styles.statusHighlight}>{historico[0]?.status?.toUpperCase() || 'N/A'}</Text>
            </Text>
            {historico[0]?.secaoAtual && (
              <Text style={styles.currentStatusText}>
                Seção: <Text style={styles.statusValue}>{historico[0].secaoAtual}</Text>
              </Text>
            )}
            {historico[0]?.leitoAtual && (
              <Text style={styles.currentStatusText}>
                Leito: <Text style={styles.statusValue}>{historico[0].leitoAtual}</Text>
              </Text>
            )}
            {historico[0]?.dataInternamento && (
              <Text style={styles.currentStatusText}>
                Internado desde: <Text style={styles.statusValue}>{formatarData(historico[0].dataInternamento)}</Text>
              </Text>
            )}
          </View>
        )}

        <TouchableOpacity 
          style={styles.insertButton}
          onPress={() => {
            if (navigation) {
              navigation.navigate('InserirDadosHistorico', { pacienteUid });
            } else {
              navigateTo('InserirDadosHistorico', { pacienteUid });
            }
          }}
        >
          <Text style={styles.insertText}> Adicionar Nova Entrada no Histórico</Text>
        </TouchableOpacity>

        <View style={styles.historySection}>
          <Text style={styles.historyTitle}>Histórico de Internações e Consultas</Text>
          
          {loading ? (
            <View style={styles.loadingContainer}>
              <Text style={styles.loadingText}>Carregando histórico...</Text>
            </View>
          ) : historico.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>Nenhum histórico encontrado para este paciente</Text>
              <Text style={styles.emptySubtext}>As consultas e internações aparecerão aqui quando criadas</Text>
            </View>
          ) : (
            historico.map((consulta, index) => (
              <React.Fragment key={consulta.id || index}>
                <View style={[styles.historyEntry, 
                  consulta.status === 'internado' && styles.currentEntry]}>
                  
                  {/* Cabeçalho da entrada */}
                  <View style={styles.historyHeader}>
                    <Text style={styles.historyDate}>
                      {consulta.tipo === 'internamento' ? 'INTERNAMENTO' : 'CONSULTA'}
                    </Text>
                    <Text style={[styles.historyStatus, 
                      consulta.status === 'internado' && styles.statusInternado,
                      consulta.status === 'finalizada' && styles.statusFinalizada]}>
                      {consulta.status?.toUpperCase()}
                    </Text>
                  </View>
                  
                  {/* Datas importantes */}
                  <View style={styles.datesSection}>
                    {consulta.dataEntrada && (
                      <Text style={styles.historyInfo}>
                         Entrada: <Text style={styles.dateValue}>{formatarData(consulta.dataEntrada)}</Text>
                      </Text>
                    )}
                    {consulta.dataInternamento && (
                      <Text style={styles.historyInfo}>
                         Internamento: <Text style={styles.dateValue}>{formatarData(consulta.dataInternamento)}</Text>
                      </Text>
                    )}
                    {consulta.dataValidacao && (
                      <Text style={styles.historyInfo}>
                         Validação: <Text style={styles.dateValue}>{formatarData(consulta.dataValidacao)}</Text>
                      </Text>
                    )}
                  </View>
                  
                  {/* Informações do internamento */}
                  <View style={styles.internamentoInfo}>
                    {consulta.secaoAtual && (
                      <Text style={styles.historyInfo}>
                         Seção: <Text style={styles.infoValue}>{consulta.secaoAtual}</Text>
                      </Text>
                    )}
                    {consulta.leitoAtual && (
                      <Text style={styles.historyInfo}>
                         Leito: <Text style={styles.infoValue}>{consulta.leitoAtual}</Text>
                      </Text>
                    )}
                    {consulta.enfermaria && consulta.enfermaria !== consulta.secaoAtual && (
                      <Text style={styles.historyInfo}>
                         Enfermaria: <Text style={styles.infoValue}>{consulta.enfermaria}</Text>
                      </Text>
                    )}
                  </View>
                  
                  {/* Dados clínicos */}
                  <View style={styles.clinicalData}>
                    {consulta.peso && (
                      <Text style={styles.historyInfo}>
                         Peso: <Text style={styles.infoValue}>{consulta.peso}kg</Text>
                      </Text>
                    )}
                    {consulta.pressaoArterial && (
                      <Text style={styles.historyInfo}>
                         Pressão: <Text style={styles.infoValue}>{consulta.pressaoArterial}</Text>
                      </Text>
                    )}
                    {consulta.servicoNecessario && (
                      <Text style={styles.historyInfo}>
                         Serviço: <Text style={styles.infoValue}>{consulta.servicoNecessario}</Text>
                      </Text>
                    )}
                  </View>
                  
                  {/* Observações */}
                  {consulta.observacoes && (
                    <View style={styles.observationsSection}>
                      <Text style={styles.observationsTitle}> Observações Iniciais:</Text>
                      <Text style={styles.observationsText}>{consulta.observacoes}</Text>
                    </View>
                  )}
                  
                  {/* Observações da validação */}
                  {consulta.observacoesValidacao && consulta.observacoesValidacao !== consulta.observacoes && (
                    <View style={styles.observationsSection}>
                      <Text style={styles.observationsTitle}> Observações da Validação:</Text>
                      <Text style={styles.observationsText}>{consulta.observacoesValidacao}</Text>
                    </View>
                  )}
                  
                  {/* Histórico de ações */}
                  {consulta.historico && consulta.historico.length > 0 && (
                    <View style={styles.actionsSection}>
                      <Text style={styles.actionsTitle}> Histórico de Ações:</Text>
                      {consulta.historico.map((entrada, idx) => (
                        <View key={idx} style={styles.actionItem}>
                          <Text style={styles.actionDate}>{formatarData(entrada.data)}</Text>
                          <Text style={styles.actionText}>
                            🔹 {entrada.acao.replace('_', ' ').toUpperCase()}
                          </Text>
                          {entrada.observacoes && (
                            <Text style={styles.actionObs}>{entrada.observacoes}</Text>
                          )}
                        </View>
                      ))}
                    </View>
                  )}
                  
                  {/* Dados de finalização */}
                  {consulta.dataFinalizacao && (
                    <View style={styles.finalizationSection}>
                      <Text style={styles.finalizationTitle}>Finalização:</Text>
                      <Text style={styles.historyInfo}>
                        Data: <Text style={styles.dateValue}>{formatarData(consulta.dataFinalizacao)}</Text>
                      </Text>
                      {consulta.resultadoFinal && (
                        <Text style={styles.finalizationText}>{consulta.resultadoFinal}</Text>
                      )}
                    </View>
                  )}
                </View>
                
                {index < historico.length - 1 && <View style={styles.separator} />}
              </React.Fragment>
            ))
          )}
        </View>

        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation ? navigation.goBack() : navigateTo('GerirEntradasComplexa')}
        >
          <Text style={styles.backText}>← Voltar</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1A2253',
  },
  titleContainer: {
    padding: 20,
  },
  pageTitle: {
    fontFamily: 'KronaOne-Regular, Arial, sans-serif',
    fontSize: 20,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  mainCard: {
    backgroundColor: '#FFFFFF',
    margin: 15,
    borderRadius: 10,
    padding: 20,
    flex: 1,
  },
  patientInfo: {
    marginBottom: 20,
    backgroundColor: '#F8F9FA',
    padding: 15,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#1A2253',
  },
  infoText: {
    fontSize: 14,
    color: '#000000',
    fontFamily: 'KronaOne-Regular, Arial, sans-serif',
    marginVertical: 2,
  },
  infoValue: {
    fontSize: 14,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular, Arial, sans-serif',
    fontWeight: 'bold',
    marginBottom: 5,
  },
  currentStatusSection: {
    backgroundColor: '#E8F5E8',
    borderWidth: 2,
    borderColor: '#4CAF50',
    borderRadius: 8,
    padding: 15,
    marginVertical: 15,
  },
  currentStatusTitle: {
    fontSize: 16,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular, Arial, sans-serif',
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  currentStatusText: {
    fontSize: 13,
    color: '#000000',
    fontFamily: 'KronaOne-Regular, Arial, sans-serif',
    marginVertical: 3,
  },
  statusHighlight: {
    color: '#4CAF50',
    fontWeight: 'bold',
  },
  statusValue: {
    color: '#1A2253',
    fontWeight: 'bold',
  },
  insertButton: {
    backgroundColor: '#AFF2E0',
    paddingVertical: 12,
    borderRadius: 5,
    marginVertical: 15,
  },
  insertText: {
    fontFamily: 'KronaOne-Regular, Arial, sans-serif',
    fontSize: 12,
    color: '#1A2253',
    textAlign: 'center',
  },
  historySection: {
    marginVertical: 10,
  },
  historyTitle: {
    fontSize: 12,
    color: '#000000',
    fontFamily: 'KronaOne-Regular, Arial, sans-serif',
    fontWeight: 'bold',
    marginBottom: 10,
  },
  historyEntry: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 15,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  currentEntry: {
    borderLeftWidth: 4,
    borderLeftColor: '#4CAF50',
    backgroundColor: '#F9FFF9',
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  historyDate: {
    fontSize: 14,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular, Arial, sans-serif',
    fontWeight: 'bold',
  },
  historyStatus: {
    fontSize: 12,
    color: '#666',
    fontFamily: 'KronaOne-Regular, Arial, sans-serif',
    backgroundColor: '#F0F0F0',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 4,
  },
  statusInternado: {
    color: '#FFFFFF',
    backgroundColor: '#4CAF50',
  },
  statusFinalizada: {
    color: '#FFFFFF',
    backgroundColor: '#757575',
  },
  datesSection: {
    marginBottom: 10,
  },
  dateValue: {
    color: '#1A2253',
    fontWeight: 'bold',
  },
  internamentoInfo: {
    backgroundColor: '#F0F7FF',
    padding: 10,
    borderRadius: 6,
    marginBottom: 10,
  },
  clinicalData: {
    backgroundColor: '#FFF8F0',
    padding: 10,
    borderRadius: 6,
    marginBottom: 10,
  },
  historyInfo: {
    fontSize: 12,
    color: '#333',
    fontFamily: 'KronaOne-Regular, Arial, sans-serif',
    marginVertical: 2,
    lineHeight: 16,
  },
  observationsSection: {
    backgroundColor: '#F8F8F8',
    padding: 10,
    borderRadius: 6,
    marginBottom: 10,
  },
  observationsTitle: {
    fontSize: 12,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular, Arial, sans-serif',
    fontWeight: 'bold',
    marginBottom: 5,
  },
  observationsText: {
    fontSize: 11,
    color: '#555',
    lineHeight: 15,
  },
  actionsSection: {
    backgroundColor: '#F5F5F5',
    padding: 10,
    borderRadius: 6,
    marginBottom: 10,
  },
  actionsTitle: {
    fontSize: 12,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular, Arial, sans-serif',
    fontWeight: 'bold',
    marginBottom: 8,
  },
  actionItem: {
    marginBottom: 8,
    paddingLeft: 10,
  },
  actionDate: {
    fontSize: 10,
    color: '#666',
    marginBottom: 2,
  },
  actionText: {
    fontSize: 11,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular, Arial, sans-serif',
    fontWeight: 'bold',
    marginBottom: 2,
  },
  actionObs: {
    fontSize: 10,
    color: '#555',
    fontStyle: 'italic',
    lineHeight: 14,
  },
  finalizationSection: {
    backgroundColor: '#FFF0F0',
    padding: 10,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#FFD0D0',
  },
  finalizationTitle: {
    fontSize: 12,
    color: '#D32F2F',
    fontFamily: 'KronaOne-Regular, Arial, sans-serif',
    fontWeight: 'bold',
    marginBottom: 5,
  },
  finalizationText: {
    fontSize: 11,
    color: '#555',
    fontStyle: 'italic',
  },
  separator: {
    height: 2,
    backgroundColor: '#1A2253',
    marginVertical: 15,
  },
  backButton: {
    backgroundColor: '#1A2253',
    paddingVertical: 12,
    borderRadius: 5,
    marginTop: 20,
  },
  backText: {
    fontFamily: 'KronaOne-Regular, Arial, sans-serif',
    fontSize: 16,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  loadingContainer: {
    padding: 20,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 14,
    color: '#000000',
    fontFamily: 'KronaOne-Regular, Arial, sans-serif',
  },
  emptyContainer: {
    padding: 20,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: '#666',
    fontFamily: 'KronaOne-Regular, Arial, sans-serif',
    textAlign: 'center',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    lineHeight: 16,
  },
});

export default DadosHistoricoScreen;
