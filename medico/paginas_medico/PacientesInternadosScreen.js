import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { useFonts } from 'expo-font';
import Header from './Header';
import { getPacientesInternadosDoMedico, darAltaMedica } from '../services/ConsultaService';
import { getCurrentMedico } from '../services/AuthService';

const PacientesInternadosScreen = ({ navigateTo, navigation }) => {
  const [pacientesInternados, setPacientesInternados] = useState([]);
  const [loading, setLoading] = useState(true);
  const [medicoAtual, setMedicoAtual] = useState(null);
  const [error, setError] = useState(null);

  const [fontsLoaded] = useFonts({
    'KronaOne-Regular': require('../imagens/KronaOne-Regular.ttf'),
  });

  useEffect(() => {
    carregarDados();
  }, []);

  const carregarDados = async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('Carregando dados do médico e pacientes internados...');
      
      // Buscar médico logado
      const medicoResult = await getCurrentMedico();
      if (medicoResult.success && medicoResult.user) {
        setMedicoAtual(medicoResult.medico);
        console.log('Médico encontrado:', medicoResult.medico.nome);
        
        // Buscar pacientes internados
        const internadosResult = await getPacientesInternadosDoMedico(medicoResult.user.uid);
        console.log('Resultado pacientes internados:', internadosResult);
        
        if (internadosResult.success) {
          setPacientesInternados(internadosResult.internados || []);
          console.log(`${internadosResult.internados?.length || 0} pacientes internados encontrados`);
        } else {
          console.error('Erro ao buscar pacientes internados:', internadosResult.error);
          setError('Erro ao carregar pacientes internados');
        }
      } else {
        console.error('Erro ao buscar médico logado');
        setError('Erro ao identificar o médico logado');
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      setError('Erro inesperado ao carregar dados');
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

  const agruparPorSecao = (pacientes) => {
    const grupos = {};
    
    pacientes.forEach(paciente => {
      const secao = paciente.secaoAtual || paciente.enfermaria || 'Sem Seção';
      if (!grupos[secao]) {
        grupos[secao] = [];
      }
      grupos[secao].push(paciente);
    });

    // Ordenar por leito dentro de cada seção
    Object.keys(grupos).forEach(secao => {
      grupos[secao].sort((a, b) => {
        const leitoA = a.leitoAtual || 'Z';
        const leitoB = b.leitoAtual || 'Z';
        return leitoA.localeCompare(leitoB);
      });
    });

    return grupos;
  };

  const handleVerPaciente = (paciente) => {
    navigation.navigate('PerfilPaciente', { 
      pacienteInfo: paciente,
      pacienteUid: paciente.pacienteUid
    });
  };

  const handleVerHistorico = (paciente) => {
    if (paciente.pacienteUid) {
      navigation.navigate('DadosHistorico', { pacienteUid: paciente.pacienteUid });
    } else {
      alert('ERRO: Dados do paciente não encontrados');
    }
  };

  const handleVerRequisicoes = (paciente) => {
    if (paciente.pacienteUid) {
      // Navegar para tela de Requisições filtrada por este paciente específico
      navigation.navigate('Requisicoes', { 
        pacienteUid: paciente.pacienteUid,
        pacienteNome: paciente.nomeCompleto
      });
    } else {
      alert('UID do paciente não encontrado para ver requisições.');
    }
  };

  const handleVerMensagens = (paciente) => {
    if (paciente.pacienteUid) {
      // Navegar DIRETO para tela de conversa com o paciente
      navigation.navigate('ConversaMensagem', { 
        pacienteUid: paciente.pacienteUid,
        pacienteNome: paciente.nomeCompleto,
        medicoUid: medicoAtual?.uid || medicoAtual?.user?.uid
      });
    } else {
      alert('UID do paciente não encontrado para ver mensagens.');
    }
  };

  const handleDarAlta = (paciente) => {
    console.log('PacientesInternados - handleDarAlta chamado para:', paciente?.nomeCompleto);
    console.log('Dados do paciente recebido:', paciente);
    
    console.log('PacientesInternados - Tentando mostrar confirmação de alta...');
    
    // Usar confirm() nativo do browser para melhor compatibilidade web
    const confirmacao = confirm(
      `CONFIRMAR ALTA MÉDICA\n\n` +
      `Deseja realmente dar alta para: ${paciente.nomeCompleto}?\n\n` +
      `Esta ação irá:\n` +
      `• Alterar o status para "Alta Médica"\n` +
      `• Liberar o leito ocupado: ${paciente.leitoAtual}\n` +
      `• Finalizar o internamento\n\n` +
      `Clique OK para confirmar ou Cancelar para voltar.`
    );
    
    console.log('Confirmação do usuário:', confirmacao);
    
    if (confirmacao) {
      console.log('Usuário confirmou alta - chamando confirmarAlta()');
      confirmarAlta(paciente);
    } else {
      console.log('Usuário cancelou a alta');
    }
  };

  const confirmarAlta = async (paciente) => {
    try {
      console.log('Iniciando processo de alta para paciente:', paciente);
      
      // Buscar o ID da consulta ativa para este paciente
      if (!paciente.id && !paciente.consultaId) {
        alert('ERRO: ID da consulta não encontrado. Não é possível processar a alta.');
        return;
      }

      const consultaId = paciente.consultaId || paciente.id;
      console.log('ID da consulta para alta:', consultaId);

      // Buscar dados do médico atual
      const medicoResult = await getCurrentMedico();
      if (!medicoResult.success) {
        alert('ERRO: Não foi possível identificar o médico para processar a alta.');
        return;
      }

      // Preparar dados da alta
      const dadosAlta = {
        motivo: "Alta médica por melhora do quadro clínico",
        observacoes: `Alta médica concedida pelo Dr. ${medicoResult.medico.nome} em ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR')}. Paciente ${paciente.nomeCompleto} recebeu alta do leito ${paciente.leitoAtual} da ${paciente.secaoAtual}.`,
        medicoUid: medicoResult.user.uid,
        pacienteNome: paciente.nomeCompleto,
        leitoLiberado: paciente.leitoAtual,
        secaoLiberada: paciente.secaoAtual
      };

      console.log('Processando alta médica...');
      
      // Processar alta no Firebase
      const resultadoAlta = await darAltaMedica(consultaId, dadosAlta);
      
      if (resultadoAlta.success) {
        console.log('Alta processada com sucesso:', resultadoAlta);
        
        const mensagem = `ALTA MÉDICA CONFIRMADA!\n\n` +
          `Alta médica processada com sucesso!\n\n` +
          `Paciente: ${paciente.nomeCompleto}\n` +
          `Leito: ${paciente.leitoAtual}\n` +
          `Seção: ${paciente.secaoAtual}\n` +
          `Data/Hora: ${resultadoAlta.dataAlta.toLocaleDateString('pt-BR')} às ${resultadoAlta.dataAlta.toLocaleTimeString('pt-BR')}\n\n` +
          `O leito foi liberado e está disponível para novo paciente.`;
        
        alert(mensagem);
        console.log('Recarregando dados após alta...');
        carregarDados(); // Recarregar lista para atualizar
      } else {
        console.error('Erro ao processar alta:', resultadoAlta.error);
        alert(`ERRO NA ALTA MÉDICA\n\nErro ao processar alta médica:\n\n${resultadoAlta.error}\n\nTente novamente ou contate o suporte técnico.`);
      }
      
    } catch (error) {
      console.error('Erro completo ao dar alta:', error);
      alert(`ERRO INESPERADO\n\nErro inesperado ao processar alta médica:\n\n${error.message}\n\nTente novamente ou contate o suporte técnico.`);
    }
  };

  if (!fontsLoaded) {
    return null;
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
        <Text style={styles.pageTitle}>Pacientes Internados</Text>
      </View>

      <View style={styles.mainCard}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#1A2253" />
            <Text style={styles.loadingText}>Carregando pacientes internados...</Text>
          </View>
        ) : error ? (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={carregarDados}>
              <Text style={styles.retryText}>Tentar Novamente</Text>
            </TouchableOpacity>
          </View>
        ) : pacientesInternados.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>Nenhum paciente internado encontrado</Text>
            <Text style={styles.emptySubtext}>
              Quando você validar internamentos, os pacientes aparecerão aqui organizados por seção e leito.
            </Text>
          </View>
        ) : (
          <>
            <View style={styles.statsContainer}>
              <Text style={styles.statsText}>
                Total de Pacientes Internados: {pacientesInternados.length}
              </Text>
            </View>

            {Object.entries(agruparPorSecao(pacientesInternados)).map(([secao, pacientesSecao]) => (
              <View key={secao} style={styles.sectionContainer}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>{secao}</Text>
                  <Text style={styles.sectionCount}>({pacientesSecao.length} pacientes)</Text>
                </View>

                {pacientesSecao.map((paciente, index) => (
                  <View key={paciente.id || index} style={styles.patientCard}>
                    <View style={styles.patientHeader}>
                      <Text style={styles.patientName}>{paciente.nomeCompleto}</Text>
                      <View style={styles.bedInfo}>
                        <Text style={styles.bedText}>{paciente.leitoAtual || 'Sem Leito'}</Text>
                      </View>
                    </View>

                    <View style={styles.patientDetails}>
                      <Text style={styles.detailLabel}>Internado em:</Text>
                      <Text style={styles.detailValue}>
                        {formatarData(paciente.dataInternamento || paciente.dataEntrada)}
                      </Text>

                      {paciente.cpf && (
                        <>
                          <Text style={styles.detailLabel}>CPF:</Text>
                          <Text style={styles.detailValue}>{paciente.cpf}</Text>
                        </>
                      )}

                      {paciente.servicoNecessario && (
                        <>
                          <Text style={styles.detailLabel}>Serviço:</Text>
                          <Text style={styles.detailValue}>{paciente.servicoNecessario}</Text>
                        </>
                      )}

                      {paciente.peso && (
                        <>
                          <Text style={styles.detailLabel}>Peso:</Text>
                          <Text style={styles.detailValue}>{paciente.peso} kg</Text>
                        </>
                      )}

                      {paciente.pressaoArterial && (
                        <>
                          <Text style={styles.detailLabel}>Pressão:</Text>
                          <Text style={styles.detailValue}>{paciente.pressaoArterial}</Text>
                        </>
                      )}
                    </View>

                    <View style={styles.patientActions}>
                      <TouchableOpacity 
                        style={styles.perfilButton}
                        onPress={() => handleVerPaciente(paciente)}
                      >
                        <Text style={styles.perfilText}>Ver Perfil</Text>
                      </TouchableOpacity>

                      <TouchableOpacity 
                        style={styles.historicoButton}
                        onPress={() => handleVerHistorico(paciente)}
                      >
                        <Text style={styles.historicoText}>Histórico</Text>
                      </TouchableOpacity>
                    </View>

                    <View style={styles.patientSecondaryActions}>
                      <TouchableOpacity 
                        style={styles.requisicoesButton}
                        onPress={() => handleVerRequisicoes(paciente)}
                      >
                        <Text style={styles.requisicoesText}>Requisições</Text>
                      </TouchableOpacity>

                      <TouchableOpacity 
                        style={styles.mensagensButton}
                        onPress={() => handleVerMensagens(paciente)}
                      >
                        <Text style={styles.mensagensText}>Mensagens</Text>
                      </TouchableOpacity>

                      <TouchableOpacity 
                        style={styles.altaButton}
                        onPress={() => {
                          console.log('BOTÃO DAR ALTA CLICADO - PacientesInternados');
                          console.log('Paciente:', paciente);
                          handleDarAlta(paciente);
                        }}
                      >
                        <Text style={styles.altaText}>Dar Alta</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            ))}
          </>
        )}
      </View>

      <TouchableOpacity 
        style={styles.backButton}
        onPress={() => navigation.navigate('Home')}
      >
        <Text style={styles.backText}>← Voltar ao Início</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1A2253',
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
  loadingContainer: {
    alignItems: 'center',
    padding: 40,
  },
  loadingText: {
    fontSize: 16,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
    marginTop: 15,
    textAlign: 'center',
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
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: '#AFF2E0',
    paddingVertical: 12,
    paddingHorizontal: 25,
    borderRadius: 5,
  },
  retryText: {
    fontSize: 14,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
  },
  emptyContainer: {
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 18,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
    textAlign: 'center',
    marginBottom: 15,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
  statsContainer: {
    backgroundColor: '#E8F5E8',
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
    alignItems: 'center',
  },
  statsText: {
    fontSize: 16,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
  },
  sectionContainer: {
    marginBottom: 25,
  },
  sectionHeader: {
    backgroundColor: '#1A2253',
    padding: 12,
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 18,
    color: '#FFFFFF',
    fontFamily: 'KronaOne-Regular',
  },
  sectionCount: {
    fontSize: 14,
    color: '#AFF2E0',
    fontFamily: 'KronaOne-Regular',
  },
  patientCard: {
    backgroundColor: '#F8F9FA',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 15,
    marginBottom: 10,
  },
  patientHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  patientName: {
    fontSize: 16,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
    flex: 1,
  },
  bedInfo: {
    backgroundColor: '#AFF2E0',
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 15,
  },
  bedText: {
    fontSize: 14,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
  },
  patientDetails: {
    marginBottom: 15,
  },
  detailLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 8,
    marginBottom: 2,
  },
  detailValue: {
    fontSize: 14,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
    marginBottom: 5,
  },
  patientActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
    marginBottom: 10,
  },
  patientSecondaryActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 5,
  },
  perfilButton: {
    backgroundColor: '#AFF2E0',
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 5,
    flex: 0.48,
  },
  perfilText: {
    fontSize: 11,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
    textAlign: 'center',
  },
  historicoButton: {
    backgroundColor: '#E3F2FD',
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 5,
    flex: 0.48,
  },
  historicoText: {
    fontSize: 11,
    color: '#1976D2',
    fontFamily: 'KronaOne-Regular',
    textAlign: 'center',
  },
  requisicoesButton: {
    backgroundColor: '#FFF3E0',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 5,
    flex: 0.32,
  },
  requisicoesText: {
    fontSize: 10,
    color: '#F57C00',
    fontFamily: 'KronaOne-Regular',
    textAlign: 'center',
  },
  mensagensButton: {
    backgroundColor: '#F3E5F5',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 5,
    flex: 0.32,
  },
  mensagensText: {
    fontSize: 10,
    color: '#8E24AA',
    fontFamily: 'KronaOne-Regular',
    textAlign: 'center',
  },
  altaButton: {
    backgroundColor: '#FFEBEE',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 5,
    flex: 0.32,
  },
  altaText: {
    fontSize: 10,
    color: '#D32F2F',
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

export default PacientesInternadosScreen;
