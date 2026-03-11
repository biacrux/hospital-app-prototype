import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, ActivityIndicator, Alert } from 'react-native';
import { useFonts } from 'expo-font';
import Header from './Header';
import { getPacientesInternadosDoMedico } from '../services/ConsultaService';
import { getCurrentMedico } from '../services/AuthService';

const PesquisarPacienteScreen = ({ navigateTo, navigation }) => {
  const [pacientesInternados, setPacientesInternados] = useState([]);
  const [pacientesFiltrados, setPacientesFiltrados] = useState([]);
  const [loading, setLoading] = useState(true);
  const [medicoAtual, setMedicoAtual] = useState(null);
  
  // Filtros
  const [termoBusca, setTermoBusca] = useState('');
  const [secaoSelecionada, setSecaoSelecionada] = useState('Todas');
  const [showSecaoDropdown, setShowSecaoDropdown] = useState(false);

  const [fontsLoaded] = useFonts({
    'KronaOne-Regular': require('../imagens/KronaOne-Regular.ttf'),
  });

  // Obter seções únicas dos pacientes
  const secoes = ['Todas', ...new Set(pacientesInternados.map(p => p.secaoAtual || 'Sem Seção'))];

  useEffect(() => {
    carregarPacientesInternados();
  }, []);

  useEffect(() => {
    aplicarFiltros();
  }, [termoBusca, secaoSelecionada, pacientesInternados]);

  const carregarPacientesInternados = async () => {
    try {
      setLoading(true);
      console.log('Carregando pacientes internados para pesquisa...');

      const medicoResult = await getCurrentMedico();
      if (medicoResult.success && medicoResult.user) {
        setMedicoAtual(medicoResult.medico);
        
        const internadosResult = await getPacientesInternadosDoMedico(medicoResult.user.uid);
        if (internadosResult.success) {
          setPacientesInternados(internadosResult.internados || []);
          console.log(`${internadosResult.internados?.length || 0} pacientes internados carregados`);
        } else {
          Alert.alert('Erro', 'Não foi possível carregar os pacientes internados: ' + internadosResult.error);
        }
      } else {
        Alert.alert('Erro', 'Não foi possível identificar o médico logado');
      }
    } catch (error) {
      console.error('Erro ao carregar pacientes internados:', error);
      Alert.alert('Erro', 'Erro inesperado ao carregar pacientes');
    } finally {
      setLoading(false);
    }
  };

  const aplicarFiltros = () => {
    let filtrados = [...pacientesInternados];

    // Filtro por termo de busca (nome)
    if (termoBusca.trim()) {
      filtrados = filtrados.filter(paciente =>
        paciente.nomeCompleto?.toLowerCase().includes(termoBusca.toLowerCase())
      );
    }

    // Filtro por seção
    if (secaoSelecionada !== 'Todas') {
      filtrados = filtrados.filter(paciente =>
        (paciente.secaoAtual || 'Sem Seção') === secaoSelecionada
      );
    }

    // Ordenar por nome
    filtrados.sort((a, b) => (a.nomeCompleto || '').localeCompare(b.nomeCompleto || ''));

    setPacientesFiltrados(filtrados);
  };

  const formatarData = (timestamp) => {
    if (!timestamp) return 'N/A';
    const data = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return data.toLocaleDateString('pt-BR');
  };

  const handleVerPaciente = (paciente) => {
    if (navigation) {
      navigation.navigate('PerfilPaciente', { 
        pacienteInfo: paciente,
        pacienteUid: paciente.pacienteUid
      });
    } else {
      navigateTo('DadosHistorico', { 
        pacienteUid: paciente.pacienteUid,
        pacienteInfo: paciente
      });
    }
  };

  if (!fontsLoaded) {
    return null;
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
        <Text style={styles.pageTitle}>Pesquisar Pacientes Internados</Text>
      </View>

      <View style={styles.mainCard}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#1A2253" />
            <Text style={styles.loadingText}>Carregando pacientes internados...</Text>
          </View>
        ) : (
          <>
            {/* Campo de busca por nome */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Buscar por Nome:</Text>
              <TextInput
                style={styles.searchInput}
                placeholder="Digite o nome do paciente..."
                placeholderTextColor="#999"
                value={termoBusca}
                onChangeText={setTermoBusca}
              />
            </View>

            {/* Filtro por seção */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Filtrar por Seção:</Text>
              <TouchableOpacity 
                style={styles.dropdown}
                onPress={() => setShowSecaoDropdown(!showSecaoDropdown)}
              >
                <Text style={styles.dropdownText}>{secaoSelecionada}</Text>
                <Text style={styles.dropdownArrow}>▼</Text>
              </TouchableOpacity>
              
              {showSecaoDropdown && (
                <View style={styles.dropdownList}>
                  <ScrollView style={styles.dropdownScroll}>
                    {secoes.map((secao, index) => (
                      <TouchableOpacity
                        key={index}
                        style={styles.dropdownItem}
                        onPress={() => {
                          setSecaoSelecionada(secao);
                          setShowSecaoDropdown(false);
                        }}
                      >
                        <Text style={styles.dropdownItemText}>{secao}</Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              )}
            </View>

            {/* Contador de resultados */}
            <View style={styles.resultsHeader}>
              <Text style={styles.resultsCount}>
                {pacientesFiltrados.length} paciente(s) encontrado(s)
              </Text>
            </View>

            {/* Lista de pacientes */}
            <View style={styles.resultsList}>
              {pacientesFiltrados.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <Text style={styles.emptyText}>Nenhum paciente encontrado</Text>
                  <Text style={styles.emptySubtext}>
                    {pacientesInternados.length === 0 
                      ? 'Você não possui pacientes internados no momento'
                      : 'Tente alterar os filtros de busca'}
                  </Text>
                </View>
              ) : (
                pacientesFiltrados.map((paciente, index) => (
                  <View key={paciente.id || index} style={styles.resultItem}>
                    <View style={styles.patientInfo}>
                      <Text style={styles.patientName}>{paciente.nomeCompleto}</Text>
                      <Text style={styles.patientDetails}>
                        {paciente.secaoAtual || 'Sem Seção'} • {paciente.leitoAtual || 'Sem Leito'}
                      </Text>
                      <Text style={styles.patientDate}>
                        Internado em: {formatarData(paciente.dataInternamento || paciente.dataEntrada)}
                      </Text>
                      {paciente.servicoNecessario && (
                        <Text style={styles.patientService}>
                          Serviço: {paciente.servicoNecessario}
                        </Text>
                      )}
                    </View>
                    <View style={styles.buttonGroup}>
                      <TouchableOpacity 
                        style={styles.verButton}
                        onPress={() => handleVerPaciente(paciente)}
                      >
                        <Text style={styles.verButtonText}>Ver Perfil</Text>
                      </TouchableOpacity>
                      <TouchableOpacity 
                        style={styles.historicoButton}
                        onPress={() => {
                          if (navigation) {
                            navigation.navigate('DadosHistorico', { pacienteUid: paciente.pacienteUid });
                          } else {
                            navigateTo('DadosHistorico', { pacienteUid: paciente.pacienteUid });
                          }
                        }}
                      >
                        <Text style={styles.historicoButtonText}>Histórico</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))
              )}
            </View>
          </>
        )}
      </View>

      <TouchableOpacity 
        style={styles.backButton}
        onPress={() => navigation ? navigation.navigate('Home') : navigateTo('Home')}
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
    padding: 20,
  },
  pageTitle: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 22,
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
  inputGroup: {
    marginBottom: 20,
    position: 'relative',
    zIndex: 1,
  },
  inputLabel: {
    fontSize: 14,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
    marginBottom: 8,
  },
  searchInput: {
    borderWidth: 2,
    borderColor: '#1A2253',
    borderRadius: 5,
    paddingVertical: 12,
    paddingHorizontal: 15,
    fontSize: 14,
    color: '#1A2253',
    backgroundColor: '#FFFFFF',
  },
  dropdown: {
    borderWidth: 2,
    borderColor: '#1A2253',
    borderRadius: 5,
    paddingVertical: 12,
    paddingHorizontal: 15,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  dropdownText: {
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
    borderWidth: 2,
    borderColor: '#1A2253',
    borderTopWidth: 0,
    borderRadius: 5,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    maxHeight: 150,
    zIndex: 1000,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  dropdownScroll: {
    maxHeight: 150,
  },
  dropdownItem: {
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  dropdownItemText: {
    fontSize: 14,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
  },
  resultsHeader: {
    marginBottom: 15,
    paddingVertical: 10,
    paddingHorizontal: 15,
    backgroundColor: '#E8F5E8',
    borderRadius: 5,
  },
  resultsCount: {
    fontSize: 14,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
    textAlign: 'center',
  },
  resultsList: {
    marginTop: 10,
  },
  resultItem: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 15,
    marginBottom: 10,
    backgroundColor: '#F8F9FA',
  },
  patientInfo: {
    marginBottom: 15,
  },
  patientName: {
    fontSize: 16,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
    marginBottom: 5,
  },
  patientDetails: {
    fontSize: 12,
    color: '#666',
    marginBottom: 3,
  },
  patientDate: {
    fontSize: 12,
    color: '#666',
    marginBottom: 3,
  },
  patientService: {
    fontSize: 12,
    color: '#666',
  },
  buttonGroup: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  verButton: {
    backgroundColor: '#AFF2E0',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 5,
    flex: 0.48,
  },
  verButtonText: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 12,
    color: '#1A2253',
    textAlign: 'center',
  },
  historicoButton: {
    backgroundColor: '#E3F2FD',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 5,
    flex: 0.48,
  },
  historicoButtonText: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 12,
    color: '#1976D2',
    textAlign: 'center',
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
    marginBottom: 10,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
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

export default PesquisarPacienteScreen;
