import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, Alert } from 'react-native';
import { useFonts } from 'expo-font';
import Header from './Header';
import { getPreEntradasDoMedico } from '../services/PreEntradaService';
import { validarEntradaPaciente } from '../services/ConsultaService';
import { getCurrentMedico } from '../services/AuthService';

const GerirEntradasComplexaScreen = ({ navigateTo, navigation }) => {
  const [pesquisaNome, setPesquisaNome] = useState('');
  const [filtroSelecionado, setFiltroSelecionado] = useState('Nome');
  const [preEntradas, setPreEntradas] = useState([]);
  const [preEntradasFiltradas, setPreEntradasFiltradas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [medicoAtual, setMedicoAtual] = useState(null);

  const [fontsLoaded] = useFonts({
    'KronaOne-Regular': require('../imagens/KronaOne-Regular.ttf'),
  });

  // Carregar dados do médico e pré-entradas
  useEffect(() => {
    carregarDados();
  }, []);

  // Filtrar pré-entradas quando pesquisa ou filtro mudar
  useEffect(() => {
    filtrarPreEntradas();
  }, [preEntradas, pesquisaNome, filtroSelecionado]);

  const carregarDados = async () => {
    try {
      setLoading(true);
      
      // Buscar médico logado
      console.log('Buscando médico logado...');
      const medicoResult = await getCurrentMedico();
      console.log('Resultado getCurrentMedico:', medicoResult);
      
      if (medicoResult.success) {
        setMedicoAtual(medicoResult.medico);
        
        // Buscar pré-entradas do médico
        console.log('UID do médico:', medicoResult.user.uid);
        console.log('Buscando pré-entradas...');
        const preEntradasResult = await getPreEntradasDoMedico(medicoResult.user.uid);
        console.log('Resultado getPreEntradasDoMedico:', preEntradasResult);
        
        if (preEntradasResult.success) {
          console.log('Pré-entradas encontradas:', preEntradasResult.preEntradas);
          // Filtrar pré-entradas que aguardam validação (incluir novos status)
          const pendentes = preEntradasResult.preEntradas.filter(
            pe => pe.status === 'aguardando' || pe.status === 'pendente' || pe.status === 'aguardando_validacao'
          );
          console.log('Pré-entradas aguardando validação:', pendentes);
          console.log('Status encontrados:', preEntradasResult.preEntradas.map(pe => pe.status));
          setPreEntradas(pendentes);
        } else {
          console.log('Erro ao buscar pré-entradas:', preEntradasResult.error);
          Alert.alert('Erro', 'Não foi possível carregar as pré-entradas');
        }
      } else {
        console.log('Erro ao obter médico:', medicoResult.error);
        Alert.alert('Erro', 'Não foi possível identificar o médico logado');
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      Alert.alert('Erro', 'Erro inesperado ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const filtrarPreEntradas = () => {
    if (!pesquisaNome.trim()) {
      setPreEntradasFiltradas(preEntradas);
      return;
    }

    const termo = pesquisaNome.toLowerCase();
    const filtradas = preEntradas.filter(preEntrada => {
      switch (filtroSelecionado) {
        case 'Nome':
          return preEntrada.nomeCompleto.toLowerCase().includes(termo);
        case 'Data':
          return preEntrada.dataCriacao?.toDate().toLocaleDateString().includes(termo);
        case 'Seção':
          return preEntrada.enfermaria?.toLowerCase().includes(termo);
        case 'Serviço':
          return preEntrada.servicoNecessario?.toLowerCase().includes(termo);
        default:
          return preEntrada.nomeCompleto.toLowerCase().includes(termo);
      }
    });
    
    setPreEntradasFiltradas(filtradas);
  };

  const handleValidarEntrada = async (preEntrada) => {
    try {
      const resultado = await validarEntradaPaciente(preEntrada.id, {
        secaoDefinitiva: preEntrada.enfermaria,
        observacoesValidacao: 'Entrada validada pelo sistema'
      });
      
      if (resultado.success) {
        Alert.alert('Sucesso', 'Entrada validada com sucesso!');
        // Recarregar dados para atualizar a lista
        carregarDados();
      } else {
        Alert.alert('Erro', resultado.error);
      }
    } catch (error) {
      console.error('Erro ao validar entrada:', error);
      Alert.alert('Erro', 'Erro inesperado ao validar entrada');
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

  if (!fontsLoaded) {
    return null;
  }

  const filtros = ['Nome', 'Data', 'Seção', 'Serviço'];

  return (
    <ScrollView style={styles.container}>
      <Header 
        userName={medicoAtual?.nome || "Médico"} 
        onMenuPress={() => navigateTo('Home')} 
        onLogoPress={() => navigateTo('Home')}
        onUserPress={() => navigateTo('EditarPerfil')}
      />

      <View style={styles.titleContainer}>
        <Text style={styles.pageTitle}>Gerir Entradas</Text>
        <Text style={styles.subtitle}>Lista de Pacientes em Espera</Text>
      </View>

      <View style={styles.mainCard}>
        <View style={styles.searchSection}>
          <Text style={styles.searchTitle}>Pesquisar por...</Text>
          
          <View style={styles.radioGroup}>
            {filtros.map((filtro) => (
              <TouchableOpacity 
                key={filtro}
                style={styles.radioItem}
                onPress={() => setFiltroSelecionado(filtro)}
              >
                <View style={[
                  styles.radioCircle,
                  filtroSelecionado === filtro && styles.radioCircleSelected
                ]} />
                <Text style={styles.radioLabel}>{filtro}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.searchInputSection}>
          <Text style={styles.inputLabel}>{filtroSelecionado}:</Text>
          <TextInput
            style={styles.searchInput}
            value={pesquisaNome}
            onChangeText={setPesquisaNome}
            placeholder={`Pesquisar por ${filtroSelecionado.toLowerCase()}...`}
          />
        </View>

        <View style={styles.patientsList}>
          {loading ? (
            <View style={styles.loadingContainer}>
              <Text style={styles.loadingText}>Carregando pacientes...</Text>
            </View>
          ) : preEntradasFiltradas.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>
                {preEntradas.length === 0 
                  ? "Nenhuma pré-entrada pendente encontrada" 
                  : "Nenhuma pré-entrada encontrada com os critérios de pesquisa"
                }
              </Text>
            </View>
          ) : (
            preEntradasFiltradas.map((preEntrada, index) => (
              <View key={preEntrada.id || index} style={styles.patientItem}>
                <View style={styles.patientInfo}>
                  <Text style={styles.patientName}>Nome:</Text>
                  <Text style={styles.patientValue}>{preEntrada.nomeCompleto}</Text>
                  
                  <Text style={styles.patientDetail}>Data e hora de Início de Espera</Text>
                  <Text style={styles.patientDetail}>{formatarData(preEntrada.dataCriacao)}</Text>
                  
                  <Text style={styles.patientDetail}>CPF</Text>
                  <Text style={styles.patientDetail}>{preEntrada.cpf}</Text>
                  
                  <Text style={styles.patientDetail}>Telefone</Text>
                  <Text style={styles.patientDetail}>{preEntrada.telefone}</Text>
                  
                  <Text style={styles.patientDetail}>Seção</Text>
                  <Text style={styles.patientDetail}>{preEntrada.enfermaria || 'A definir'}</Text>
                  
                  <Text style={styles.patientDetail}>Serviço</Text>
                  <Text style={styles.patientService}>{preEntrada.servicoNecessario}</Text>
                  
                  <Text style={styles.patientDetail}>Peso</Text>
                  <Text style={styles.patientDetail}>{preEntrada.peso} kg</Text>
                  
                  <Text style={styles.patientDetail}>Pressão Arterial</Text>
                  <Text style={styles.patientDetail}>{preEntrada.pressaoArterial}</Text>
                  
                  {preEntrada.observacoes && (
                    <>
                      <Text style={styles.patientDetail}>Observações</Text>
                      <Text style={styles.patientService}>{preEntrada.observacoes}</Text>
                    </>
                  )}
                </View>
                <View style={styles.patientActions}>
                  <TouchableOpacity 
                    style={styles.historicoButton}
                    onPress={() => navigateTo('DadosHistorico', { pacienteUid: preEntrada.pacienteUid })}
                  >
                    <Text style={styles.historicoText}>Histórico</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={styles.validarButton}
                    onPress={() => navigateTo('ValidarInternamento', { 
                      preEntradaId: preEntrada.id, 
                      pacienteInfo: preEntrada 
                    })}
                  >
                    <Text style={styles.validarText}>Validar Entrada</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </View>
      </View>

      <TouchableOpacity 
        style={styles.backButton}
        onPress={() => navigateTo('GerirEntradas')}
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
  titleContainer: {
    padding: 20,
    alignItems: 'center',
  },
  pageTitle: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 24,
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 5,
  },
  subtitle: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 16,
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
  searchSection: {
    marginBottom: 20,
  },
  searchTitle: {
    fontSize: 16,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
    marginBottom: 15,
  },
  radioGroup: {
    gap: 8,
  },
  radioItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  radioCircle: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#1A2253',
    marginRight: 10,
  },
  radioCircleSelected: {
    backgroundColor: '#1A2253',
  },
  radioLabel: {
    fontSize: 14,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
  },
  searchInputSection: {
    marginBottom: 20,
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
    paddingVertical: 10,
    paddingHorizontal: 15,
    fontSize: 14,
    fontFamily: 'KronaOne-Regular',
    color: '#1A2253',
  },
  patientsList: {
    gap: 15,
  },
  patientItem: {
    borderWidth: 1,
    borderColor: '#1A2253',
    borderRadius: 5,
    padding: 15,
  },
  patientInfo: {
    marginBottom: 15,
  },
  patientName: {
    fontSize: 12,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
  },
  patientValue: {
    fontSize: 12,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
    fontWeight: 'bold',
    marginBottom: 8,
  },
  patientDetail: {
    fontSize: 10,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
    marginVertical: 1,
  },
  patientService: {
    fontSize: 10,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
    marginBottom: 8,
  },
  patientActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  historicoButton: {
    backgroundColor: '#AFF2E0',
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 5,
    flex: 1,
  },
  historicoText: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 12,
    color: '#1A2253',
    textAlign: 'center',
  },
  validarButton: {
    backgroundColor: '#AFF2E0',
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 5,
    flex: 1,
  },
  validarText: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 12,
    color: '#1A2253',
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
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 14,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 12,
    color: '#666',
    fontFamily: 'KronaOne-Regular',
    textAlign: 'center',
  },
});

export default GerirEntradasComplexaScreen;
