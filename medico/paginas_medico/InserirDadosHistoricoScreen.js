import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, Alert, ActivityIndicator } from 'react-native';
import { useFonts } from 'expo-font';
import Header from './Header';
import { getCurrentMedico } from '../services/AuthService';
import { adicionarConsultaAoHistorico, getHistoricoPacienteCompleto } from '../services/ConsultaService';

const InserirDadosHistoricoScreen = ({ navigateTo, navigation, route }) => {
  const [dataEntrada, setDataEntrada] = useState('');
  const [horaEntrada, setHoraEntrada] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const [diagnostico, setDiagnostico] = useState('');
  const [tratamento, setTratamento] = useState('');
  const [medicamento, setMedicamento] = useState('');
  const [proximaConsulta, setProximaConsulta] = useState('');
  
  const [pacienteInfo, setPacienteInfo] = useState(null);
  const [medicoAtual, setMedicoAtual] = useState(null);
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);

  const pacienteUid = route?.params?.pacienteUid;
  const consultaId = route?.params?.consultaId;

  const [fontsLoaded] = useFonts({
    'KronaOne-Regular': require('../imagens/KronaOne-Regular.ttf'),
  });

  useEffect(() => {
    carregarDados();
    configurarDataHoraAtual();
  }, [pacienteUid]);

  const configurarDataHoraAtual = () => {
    const agora = new Date();
    const dataFormatada = agora.toLocaleDateString('pt-BR');
    const horaFormatada = agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    
    setDataEntrada(dataFormatada);
    setHoraEntrada(horaFormatada);
  };

  const carregarDados = async () => {
    try {
      setLoading(true);
      
      if (!pacienteUid) {
        Alert.alert('Erro', 'ID do paciente não fornecido');
        if (navigation) navigation.goBack();
        return;
      }

      // Carregar dados do médico
      const medicoResult = await getCurrentMedico();
      if (medicoResult.success) {
        setMedicoAtual(medicoResult.medico);
      }

      // Carregar dados do paciente a partir do histórico
      const historicoResult = await getHistoricoPacienteCompleto(pacienteUid);
      if (historicoResult.success && historicoResult.historico.length > 0) {
        const ultimaConsulta = historicoResult.historico[0]; // Mais recente
        setPacienteInfo({
          nome: ultimaConsulta.nomeCompleto,
          cpf: ultimaConsulta.cpf,
          uid: pacienteUid,
          consultaAtiva: ultimaConsulta
        });
        console.log('Dados do paciente carregados:', ultimaConsulta);
      } else {
        Alert.alert('Aviso', 'Não foram encontrados dados do paciente');
      }

    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      Alert.alert('Erro', 'Erro ao carregar dados: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSalvarHistorico = async () => {
    if (!observacoes.trim()) {
      Alert.alert('Atenção', 'Por favor, preencha as observações');
      return;
    }

    try {
      setSalvando(true);
      console.log('Salvando entrada no histórico...');

      const novaEntrada = {
        data: new Date(),
        tipo: 'acompanhamento',
        observacoes: observacoes.trim(),
        medico: medicoAtual?.nome || 'Médico',
        medicoUid: medicoAtual?.uid,
        diagnostico: diagnostico.trim(),
        tratamento: tratamento.trim(),
        medicamento: medicamento.trim(),
        proximaConsulta: proximaConsulta.trim()
      };

      console.log('Dados da nova entrada:', novaEntrada);

      // Se temos um consultaId específico, usar ele. Senão, usar o da consulta ativa
      const idConsulta = consultaId || pacienteInfo?.consultaAtiva?.id;
      
      if (!idConsulta) {
        Alert.alert('Erro', 'ID da consulta não encontrado');
        return;
      }

      const resultado = await adicionarConsultaAoHistorico(idConsulta, novaEntrada);
      
      if (resultado.success) {
        Alert.alert(
          'Sucesso',
          'Entrada adicionada ao histórico com sucesso!',
          [{
            text: 'OK',
            onPress: () => {
              if (navigation) {
                navigation.goBack();
              } else {
                navigateTo('DadosHistorico', { pacienteUid });
              }
            }
          }]
        );
      } else {
        Alert.alert('Erro', 'Erro ao salvar: ' + resultado.error);
      }

    } catch (error) {
      console.error('Erro ao salvar histórico:', error);
      Alert.alert('Erro', 'Erro inesperado: ' + error.message);
    } finally {
      setSalvando(false);
    }
  };

  if (!fontsLoaded || loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#1A2253" />
        <Text style={styles.loadingText}>
          {loading ? 'Carregando dados do paciente...' : 'Carregando...'}
        </Text>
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
        <Text style={styles.pageTitle}>Inserir dados no Histórico</Text>
      </View>

      <View style={styles.mainCard}>
        <View style={styles.nameContainer}>
          <Text style={styles.nameLabel}>Nome:</Text>
          <Text style={styles.nameValue}>{pacienteInfo?.nome || 'Carregando...'}</Text>
        </View>
        {pacienteInfo?.cpf && (
          <View style={styles.nameContainer}>
            <Text style={styles.nameLabel}>CPF:</Text>
            <Text style={styles.nameValue}>{pacienteInfo.cpf}</Text>
          </View>
        )}

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Data de Entrada</Text>
          <View style={styles.dateInputContainer}>
            <TextInput
              style={styles.dateInput}
              value={dataEntrada}
              onChangeText={setDataEntrada}
            />
            <TouchableOpacity style={styles.calendarButton}>
              <Text style={styles.calendarIcon}>Cal</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Hora de Entrada</Text>
          <TextInput
            style={styles.input}
            value={horaEntrada}
            onChangeText={setHoraEntrada}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Diagnóstico</Text>
          <TextInput
            style={styles.input}
            value={diagnostico}
            onChangeText={setDiagnostico}
            placeholder="Diagnóstico ou avaliação médica"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Tratamento</Text>
          <TextInput
            style={styles.input}
            value={tratamento}
            onChangeText={setTratamento}
            placeholder="Tratamento realizado"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Medicamentos</Text>
          <TextInput
            style={styles.input}
            value={medicamento}
            onChangeText={setMedicamento}
            placeholder="Medicamentos prescritos"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Observações *</Text>
          <TextInput
            style={styles.observationsInput}
            value={observacoes}
            onChangeText={setObservacoes}
            multiline={true}
            numberOfLines={6}
            textAlignVertical="top"
            placeholder="Observações importantes sobre o atendimento (obrigatório)"
          />
          <Text style={styles.requiredNote}>* Campo obrigatório</Text>
        </View>

        <TouchableOpacity 
          style={[styles.insertButton, salvando && styles.insertButtonDisabled]}
          onPress={handleSalvarHistorico}
          disabled={salvando}
        >
          <Text style={styles.insertButtonText}>
            {salvando ? 'Salvando...' : 'Salvar no Histórico'}
          </Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity 
        style={styles.backButton}
        onPress={() => {
          if (navigation) {
            navigation.goBack();
          } else {
            navigateTo('DadosHistorico', { pacienteUid });
          }
        }}
      >
        <Text style={styles.backText}>← Cancelar</Text>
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
  nameContainer: {
    marginBottom: 20,
  },
  nameLabel: {
    fontSize: 14,
    color: '#000000',
    fontFamily: 'KronaOne-Regular',
    marginBottom: 5,
  },
  nameValue: {
    fontSize: 14,
    color: '#000000',
    fontFamily: 'KronaOne-Regular',
    fontWeight: 'bold',
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    color: '#000000',
    fontFamily: 'KronaOne-Regular',
    marginBottom: 8,
  },
  dateInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateInput: {
    flex: 1,
    borderWidth: 2,
    borderColor: '#1A2253',
    borderRadius: 5,
    paddingVertical: 12,
    paddingHorizontal: 15,
    fontSize: 14,
    fontFamily: 'KronaOne-Regular',
    color: '#000000',
    textAlign: 'center',
  },
  calendarButton: {
    marginLeft: 10,
    borderWidth: 2,
    borderColor: '#1A2253',
    borderRadius: 5,
    paddingVertical: 12,
    paddingHorizontal: 15,
  },
  calendarIcon: {
    fontSize: 18,
  },
  input: {
    borderWidth: 2,
    borderColor: '#1A2253',
    borderRadius: 5,
    paddingVertical: 12,
    paddingHorizontal: 15,
    fontSize: 14,
    fontFamily: 'KronaOne-Regular',
    color: '#000000',
    textAlign: 'center',
  },
  observationsInput: {
    borderWidth: 2,
    borderColor: '#1A2253',
    borderRadius: 5,
    paddingVertical: 15,
    paddingHorizontal: 15,
    fontSize: 12,
    fontFamily: 'KronaOne-Regular',
    color: '#000000',
    minHeight: 120,
    textAlignVertical: 'top',
  },
  insertButton: {
    backgroundColor: '#AFF2E0',
    paddingVertical: 15,
    borderRadius: 5,
    marginTop: 20,
  },
  insertButtonText: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 16,
    color: '#1A2253',
    textAlign: 'center',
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
  insertButtonDisabled: {
    opacity: 0.6,
    backgroundColor: '#CCCCCC',
  },
  requiredNote: {
    fontSize: 10,
    color: '#FF6B6B',
    marginTop: 5,
    fontStyle: 'italic',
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
});

export default InserirDadosHistoricoScreen;
