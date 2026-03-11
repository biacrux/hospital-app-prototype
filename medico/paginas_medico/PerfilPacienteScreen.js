import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { useFonts } from 'expo-font';
import Header from './Header';
import { getCurrentMedico } from '../services/AuthService';
import { darAltaMedica } from '../services/ConsultaService';

const PerfilPacienteScreen = ({ navigation, route }) => {
  const [pacienteInfo, setPacienteInfo] = useState(null);
  const [medicoAtual, setMedicoAtual] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('perfil');

  const [fontsLoaded] = useFonts({
    'KronaOne-Regular': require('../imagens/KronaOne-Regular.ttf'),
  });

  useEffect(() => {
    carregarDados();
  }, []);

  const carregarDados = async () => {
    try {
      setLoading(true);
      
      // Obter dados do médico logado
      const medicoResult = await getCurrentMedico();
      if (medicoResult.success) {
        // Combinar dados do médico com o UID do usuário
        const medicoCompleto = {
          ...medicoResult.medico,
          uid: medicoResult.user?.uid // Adicionar o UID do Firebase Auth
        };
        setMedicoAtual(medicoCompleto);
        console.log('Dados do médico carregados:', medicoCompleto);
      } else {
        console.error('Erro ao carregar médico:', medicoResult.error);
      }

      // Obter dados do paciente da navegação
      const { pacienteInfo: pacienteData, pacienteUid } = route.params || {};
      if (pacienteData) {
        setPacienteInfo(pacienteData);
        console.log('Dados do paciente recebidos:', pacienteData);
      } else {
        alert('ERRO: Dados do paciente não encontrados');
        navigation.goBack();
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      alert('ERRO: Erro ao carregar dados do paciente');
    } finally {
      setLoading(false);
    }
  };

  const formatarData = (timestamp) => {
    if (!timestamp) return 'N/A';
    const data = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return data.toLocaleDateString('pt-BR') + ' às ' + data.toLocaleTimeString('pt-BR', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const handleDarAlta = () => {
    console.log('PerfilPaciente - handleDarAlta chamado');
    console.log('Dados do paciente:', pacienteInfo);
    console.log('Dados do médico atual:', medicoAtual);
    
    if (!pacienteInfo) {
      console.error('PerfilPaciente - pacienteInfo é null/undefined');
      alert('Erro: Dados do paciente não disponíveis');
      return;
    }

    console.log('PerfilPaciente - Tentando mostrar confirmação de alta...');
    
    // Usar confirm() nativo do browser para melhor compatibilidade web
    const confirmacao = confirm(
      `CONFIRMAR ALTA MÉDICA\n\n` +
      `Deseja realmente dar alta médica para:\n\n` +
      `Paciente: ${pacienteInfo?.nomeCompleto}\n` +
      `Leito: ${pacienteInfo?.leitoAtual}\n` +
      `Seção: ${pacienteInfo?.secaoAtual}\n\n` +
      `Esta ação liberará o leito para outros pacientes.\n\n` +
      `Clique OK para confirmar ou Cancelar para voltar.`
    );
    
    console.log('Confirmação do usuário:', confirmacao);
    
    if (confirmacao) {
      console.log('Usuário confirmou alta - chamando processarAlta()');
      processarAlta();
    } else {
      console.log('Usuário cancelou a alta');
    }
  };

  const processarAlta = async () => {
    try {
      console.log('PerfilPaciente - processarAlta iniciado');
      console.log('Dados pacienteInfo:', pacienteInfo);
      console.log('Dados medicoAtual:', medicoAtual);
      
      if (!pacienteInfo?.id && !pacienteInfo?.consultaId) {
        console.error('PerfilPaciente - ID da consulta não encontrado');
        console.log('pacienteInfo.id:', pacienteInfo?.id);
        console.log('pacienteInfo.consultaId:', pacienteInfo?.consultaId);
        console.log('pacienteInfo completo:', JSON.stringify(pacienteInfo, null, 2));
        alert('Erro: ID da consulta não encontrado');
        return;
      }

      const consultaId = pacienteInfo.consultaId || pacienteInfo.id;
      console.log('PerfilPaciente - consultaId definido como:', consultaId);
      
      // Preparar dados da alta
      console.log('PerfilPaciente - medicoAtual antes de preparar alta:', medicoAtual);
      console.log('PerfilPaciente - medicoAtual.uid:', medicoAtual?.uid);
      console.log('PerfilPaciente - route.params?.medicoUid:', route.params?.medicoUid);

      const dadosAlta = {
        motivo: "Alta médica",
        observacoes: `Alta médica concedida pelo Dr. ${medicoAtual?.nome || 'Médico'} em ${new Date().toLocaleDateString('pt-BR')}. Paciente liberado do leito ${pacienteInfo.leitoAtual} da ${pacienteInfo.secaoAtual}.`,
        medicoUid: medicoAtual?.uid || route.params?.medicoUid,
        pacienteNome: pacienteInfo.nomeCompleto
      };

      console.log('PerfilPaciente - Processando alta com dados:', dadosAlta);
      console.log('PerfilPaciente - dadosAlta.medicoUid final:', dadosAlta.medicoUid);
      
      const resultado = await darAltaMedica(consultaId, dadosAlta);
      console.log('PerfilPaciente - Resultado da alta:', resultado);
      
      if (resultado.success) {
        const mensagem = `ALTA MÉDICA CONFIRMADA!\n\n` +
          `Alta processada com sucesso!\n\n` +
          `Paciente: ${pacienteInfo.nomeCompleto}\n` +
          `Data: ${resultado.dataAlta.toLocaleDateString('pt-BR')}\n` +
          `Hora: ${resultado.dataAlta.toLocaleTimeString('pt-BR')}`;
        
        alert(mensagem);
        navigation.goBack();
      } else {
        console.error('PerfilPaciente - Erro no resultado da alta:', resultado.error);
        alert(`ERRO AO PROCESSAR ALTA:\n\n${resultado.error}`);
      }
      
    } catch (error) {
      console.error('PerfilPaciente - Erro completo ao processar alta:', error);
      alert(`ERRO INESPERADO:\n\n${error.message}`);
    }
  };

  const handleVerHistorico = () => {
    navigation.navigate('DadosHistorico', { 
      pacienteUid: pacienteInfo?.pacienteUid 
    });
  };

  const handleVerRequisicoes = () => {
    if (pacienteInfo?.pacienteUid) {
      // Navegar para tela de Requisições filtrada por este paciente específico
      navigation.navigate('Requisicoes', { 
        pacienteUid: pacienteInfo.pacienteUid,
        pacienteNome: pacienteInfo.nomeCompleto
      });
    } else {
      // Se não tiver UID do paciente, navegar para tela geral
      navigation.navigate('Requisicoes');
      alert('UID do paciente não encontrado. Mostrando todas as requisições.');
    }
  };

  const handleVerMensagens = () => {
    if (pacienteInfo?.pacienteUid) {
      // Navegar DIRETO para tela de conversa com o paciente
      navigation.navigate('ConversaMensagem', { 
        pacienteUid: pacienteInfo.pacienteUid,
        pacienteNome: pacienteInfo.nomeCompleto,
        medicoUid: medicoAtual?.uid || medicoAtual?.user?.uid
      });
    } else {
      alert('UID do paciente não encontrado para ver mensagens.');
    }
  };

  if (!fontsLoaded || loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#1A2253" />
        <Text style={styles.loadingText}>Carregando perfil do paciente...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Header 
        userName={medicoAtual?.nome || "Médico"} 
        onMenuPress={() => navigation.navigate('Home')} 
        onLogoPress={() => navigation.navigate('Home')}
        onUserPress={() => navigation.navigate('EditarPerfil')}
      />

      <View style={styles.titleContainer}>
        <Text style={styles.pageTitle}>Perfil do Paciente</Text>
      </View>

      <View style={styles.mainCard}>
        {pacienteInfo ? (
          <>
            {/* Informações básicas do paciente */}
            <View style={styles.patientHeader}>
              <Text style={styles.patientName}>{pacienteInfo.nomeCompleto}</Text>
              <View style={styles.statusBadge}>
                <Text style={styles.statusText}>INTERNADO</Text>
              </View>
            </View>

            {/* Abas de navegação */}
            <View style={styles.tabContainer}>
              <TouchableOpacity
                style={[styles.tab, activeTab === 'perfil' && styles.activeTab]}
                onPress={() => setActiveTab('perfil')}
              >
                <Text style={[styles.tabText, activeTab === 'perfil' && styles.activeTabText]}>
                  Perfil
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tab, activeTab === 'internamento' && styles.activeTab]}
                onPress={() => setActiveTab('internamento')}
              >
                <Text style={[styles.tabText, activeTab === 'internamento' && styles.activeTabText]}>
                  Internamento
                </Text>
              </TouchableOpacity>
            </View>

            {/* Conteúdo das abas */}
            {activeTab === 'perfil' && (
              <View style={styles.tabContent}>
                <View style={styles.infoSection}>
                  <Text style={styles.sectionTitle}>Informações Pessoais</Text>
                  
                  {pacienteInfo.cpf && (
                    <View style={styles.infoRow}>
                      <Text style={styles.infoLabel}>CPF:</Text>
                      <Text style={styles.infoValue}>{pacienteInfo.cpf}</Text>
                    </View>
                  )}

                  {pacienteInfo.dataNascimento && (
                    <View style={styles.infoRow}>
                      <Text style={styles.infoLabel}>Data de Nascimento:</Text>
                      <Text style={styles.infoValue}>{pacienteInfo.dataNascimento}</Text>
                    </View>
                  )}

                  {pacienteInfo.email && (
                    <View style={styles.infoRow}>
                      <Text style={styles.infoLabel}>Email:</Text>
                      <Text style={styles.infoValue}>{pacienteInfo.email}</Text>
                    </View>
                  )}

                  {pacienteInfo.telefone && (
                    <View style={styles.infoRow}>
                      <Text style={styles.infoLabel}>Telefone:</Text>
                      <Text style={styles.infoValue}>{pacienteInfo.telefone}</Text>
                    </View>
                  )}
                </View>

                <View style={styles.infoSection}>
                  <Text style={styles.sectionTitle}>Dados Clínicos</Text>
                  
                  {pacienteInfo.peso && (
                    <View style={styles.infoRow}>
                      <Text style={styles.infoLabel}>Peso:</Text>
                      <Text style={styles.infoValue}>{pacienteInfo.peso} kg</Text>
                    </View>
                  )}

                  {pacienteInfo.pressaoArterial && (
                    <View style={styles.infoRow}>
                      <Text style={styles.infoLabel}>Pressão Arterial:</Text>
                      <Text style={styles.infoValue}>{pacienteInfo.pressaoArterial}</Text>
                    </View>
                  )}

                  {pacienteInfo.servicoNecessario && (
                    <View style={styles.infoRow}>
                      <Text style={styles.infoLabel}>Serviço Necessário:</Text>
                      <Text style={styles.infoValue}>{pacienteInfo.servicoNecessario}</Text>
                    </View>
                  )}

                  {pacienteInfo.observacoes && (
                    <View style={styles.infoRow}>
                      <Text style={styles.infoLabel}>Observações:</Text>
                      <Text style={styles.infoValue}>{pacienteInfo.observacoes}</Text>
                    </View>
                  )}
                </View>
              </View>
            )}

            {activeTab === 'internamento' && (
              <View style={styles.tabContent}>
                <View style={styles.infoSection}>
                  <Text style={styles.sectionTitle}>Dados do Internamento</Text>
                  
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Seção:</Text>
                    <Text style={styles.infoValue}>{pacienteInfo.secaoAtual || 'Não definida'}</Text>
                  </View>

                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Leito:</Text>
                    <Text style={styles.infoValue}>{pacienteInfo.leitoAtual || 'Não definido'}</Text>
                  </View>

                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Data de Internamento:</Text>
                    <Text style={styles.infoValue}>
                      {formatarData(pacienteInfo.dataInternamento || pacienteInfo.dataEntrada)}
                    </Text>
                  </View>

                  {pacienteInfo.enfermaria && (
                    <View style={styles.infoRow}>
                      <Text style={styles.infoLabel}>Enfermaria:</Text>
                      <Text style={styles.infoValue}>{pacienteInfo.enfermaria}</Text>
                    </View>
                  )}
                </View>
              </View>
            )}

            {/* Botões de ação */}
            <View style={styles.actionButtons}>
              <TouchableOpacity 
                style={styles.actionButton}
                onPress={handleVerHistorico}
              >
                <Text style={styles.actionButtonText}>Ver Histórico</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.actionButton}
                onPress={handleVerRequisicoes}
              >
                <Text style={styles.actionButtonText}>Ver Requisições</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.actionButton}
                onPress={handleVerMensagens}
              >
                <Text style={styles.actionButtonText}>Ver Mensagens</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.actionButton, styles.altaButton]}
                onPress={() => {
                  console.log('BOTÃO DAR ALTA CLICADO - PerfilPaciente');
                  handleDarAlta();
                }}
              >
                <Text style={[styles.actionButtonText, styles.altaButtonText]}>Dar Alta</Text>
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>Dados do paciente não disponíveis</Text>
          </View>
        )}
      </View>

      <TouchableOpacity 
        style={styles.backButton}
        onPress={() => navigation.goBack()}
      >
        <Text style={styles.backText}>← Voltar</Text>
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
    fontSize: 16,
    color: '#FFFFFF',
    fontFamily: 'KronaOne-Regular',
    marginTop: 15,
    textAlign: 'center',
  },
  titleContainer: {
    alignItems: 'center',
    marginVertical: 20,
  },
  pageTitle: {
    fontSize: 24,
    color: '#FFFFFF',
    fontFamily: 'KronaOne-Regular',
    textAlign: 'center',
  },
  mainCard: {
    backgroundColor: '#FFFFFF',
    margin: 15,
    borderRadius: 10,
    padding: 20,
    minHeight: 400,
  },
  patientHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  patientName: {
    fontSize: 20,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
    flex: 1,
  },
  statusBadge: {
    backgroundColor: '#4CAF50',
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 15,
  },
  statusText: {
    fontSize: 12,
    color: '#FFFFFF',
    fontFamily: 'KronaOne-Regular',
  },
  tabContainer: {
    flexDirection: 'row',
    marginBottom: 20,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 15,
    backgroundColor: '#F8F9FA',
    alignItems: 'center',
  },
  activeTab: {
    backgroundColor: '#1A2253',
  },
  tabText: {
    fontSize: 14,
    color: '#666',
    fontFamily: 'KronaOne-Regular',
  },
  activeTabText: {
    color: '#FFFFFF',
  },
  tabContent: {
    marginBottom: 20,
  },
  infoSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
    marginBottom: 15,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  infoRow: {
    flexDirection: 'row',
    marginBottom: 10,
    alignItems: 'flex-start',
  },
  infoLabel: {
    fontSize: 14,
    color: '#666',
    fontFamily: 'KronaOne-Regular',
    width: 150,
    marginRight: 10,
  },
  infoValue: {
    fontSize: 14,
    color: '#1A2253',
    flex: 1,
    lineHeight: 20,
  },
  actionButtons: {
    marginTop: 20,
    gap: 10,
  },
  actionButton: {
    backgroundColor: '#AFF2E0',
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
  },
  actionButtonText: {
    fontSize: 14,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
  },
  altaButton: {
    backgroundColor: '#FF6B6B',
    marginTop: 10,
  },
  altaButtonText: {
    color: '#FFFFFF',
  },
  errorContainer: {
    alignItems: 'center',
    padding: 40,
  },
  errorText: {
    fontSize: 16,
    color: '#FF0000',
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
    marginBottom: 30,
    marginTop: 10,
  },
  backText: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 16,
    color: '#FFFFFF',
    textAlign: 'center',
  },
});

export default PerfilPacienteScreen;
