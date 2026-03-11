import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, Alert, ActivityIndicator } from 'react-native';
import { useFonts } from 'expo-font';
import Header from './Header';
import { getCurrentMedico } from '../services/AuthService';
import { getPreEntradasSemUsuario, completarDadosPreEntrada } from '../services/PreEntradaService';

const CompletarDadosPacienteScreen = ({ navigateTo, navigation, route }) => {
  const [medicoAtual, setMedicoAtual] = useState(null);
  const [preEntradas, setPreEntradas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processando, setProcessando] = useState(false);
  const [preEntradaSelecionada, setPreEntradaSelecionada] = useState(null);
  
  // Campos do formulário
  const [email, setEmail] = useState('');
  const [cpf, setCpf] = useState('');
  const [dataNascimento, setDataNascimento] = useState('');
  const [telefone, setTelefone] = useState('');
  const [peso, setPeso] = useState('');
  const [pressaoArterial, setPressaoArterial] = useState('');

  const [fontsLoaded] = useFonts({
    'KronaOne-Regular': require('../imagens/KronaOne-Regular.ttf'),
  });

  useEffect(() => {
    carregarDados();
  }, []);

  const carregarDados = async () => {
    setLoading(true);
    try {
      const medicoResult = await getCurrentMedico();
      if (medicoResult.success) {
        setMedicoAtual(medicoResult.medico);
        
        const preEntradasResult = await getPreEntradasSemUsuario(medicoResult.user.uid);
        if (preEntradasResult.success) {
          setPreEntradas(preEntradasResult.preEntradas);
        } else {
          Alert.alert('Erro', 'Não foi possível carregar as pré-entradas: ' + preEntradasResult.error);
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

  const selecionarPreEntrada = (preEntrada) => {
    setPreEntradaSelecionada(preEntrada);
    
    // Preencher campos com dados existentes
    setEmail(preEntrada.email || '');
    setCpf(preEntrada.cpf || '');
    setDataNascimento(preEntrada.dataNascimento || '');
    setTelefone(preEntrada.telefone || '');
    setPeso(preEntrada.peso?.toString() || '');
    setPressaoArterial(preEntrada.pressaoArterial || '');
  };

  const voltarParaLista = () => {
    setPreEntradaSelecionada(null);
    limparCampos();
  };

  const limparCampos = () => {
    setEmail('');
    setCpf('');
    setDataNascimento('');
    setTelefone('');
    setPeso('');
    setPressaoArterial('');
  };

  const validarFormulario = () => {
    if (!email || !email.includes('@')) {
      Alert.alert('Erro', 'Email válido é obrigatório');
      return false;
    }
    return true;
  };

  const handleCompletarDados = async () => {
    if (!validarFormulario()) return;
    if (!preEntradaSelecionada) {
      Alert.alert('Erro', 'Selecione uma pré-entrada primeiro');
      return;
    }

    setProcessando(true);
    
    try {
      const dadosComplementares = {
        email: email.trim().toLowerCase(),
        cpf: cpf.trim(),
        dataNascimento: dataNascimento.trim(),
        telefone: telefone.trim(),
        peso: peso.trim(),
        pressaoArterial: pressaoArterial.trim(),
      };

      const resultado = await completarDadosPreEntrada(preEntradaSelecionada.id, dadosComplementares);
      
      if (resultado.success) {
        Alert.alert(
          'Sucesso!',
          `Dados completados e usuário criado!\n\nPaciente: ${preEntradaSelecionada.nomeCompleto}\nEmail: ${resultado.credenciais.email}\nSenha: ${resultado.credenciais.senha}\n\n${resultado.emailEnviado ? 'Email enviado com as credenciais!' : 'Erro ao enviar email - anote as credenciais acima'}`,
          [
            {
              text: 'OK',
              onPress: () => {
                voltarParaLista();
                carregarDados(); // Recarregar lista
              }
            }
          ]
        );
      } else {
        Alert.alert('Erro', 'Não foi possível completar os dados: ' + resultado.error);
      }
    } catch (error) {
      console.error('Erro ao completar dados:', error);
      Alert.alert('Erro', 'Erro inesperado ao completar dados');
    } finally {
      setProcessando(false);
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

  if (!fontsLoaded || loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#AFF2E0" />
        <Text style={styles.loadingText}>Carregando...</Text>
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
          {preEntradaSelecionada ? 'Completar Dados do Paciente' : 'Pacientes sem Conta de Acesso'}
        </Text>
      </View>

      <View style={styles.mainCard}>
        {!preEntradaSelecionada ? (
          // Lista de pré-entradas sem usuário
          <>
            <Text style={styles.infoText}>
              Estas pré-entradas foram criadas sem email e precisam ter os dados completados para criar a conta de acesso do paciente:
            </Text>
            
            {preEntradas.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyTitle}>Todas as pré-entradas têm contas criadas!</Text>
                <Text style={styles.emptyText}>
                  Não há pré-entradas que precisem de dados complementares.
                </Text>
              </View>
            ) : (
              preEntradas.map((preEntrada) => (
                <View key={preEntrada.id} style={styles.preEntradaItem}>
                  <View style={styles.preEntradaInfo}>
                    <Text style={styles.pacienteNome}>{preEntrada.nomeCompleto}</Text>
                    <Text style={styles.preEntradaData}>
                      Criada em: {formatarData(preEntrada.dataCriacao)}
                    </Text>
                    <Text style={styles.preEntradaServico}>
                      Serviço: {preEntrada.servicoNecessario}
                    </Text>
                    <Text style={styles.preEntradaStatus}>
                      Status: {preEntrada.status}
                    </Text>
                    {preEntrada.telefone && (
                      <Text style={styles.preEntradaTelefone}>
                        Telefone: {preEntrada.telefone}
                      </Text>
                    )}
                  </View>
                  
                  <TouchableOpacity 
                    style={styles.completarButton}
                    onPress={() => selecionarPreEntrada(preEntrada)}
                  >
                    <Text style={styles.completarButtonText}>Completar Dados</Text>
                  </TouchableOpacity>
                </View>
              ))
            )}
          </>
        ) : (
          // Formulário para completar dados
          <>
            <View style={styles.pacienteHeader}>
              <Text style={styles.pacienteHeaderText}>
                Completando dados para: {preEntradaSelecionada.nomeCompleto}
              </Text>
              <TouchableOpacity style={styles.voltarButton} onPress={voltarParaLista}>
                <Text style={styles.voltarButtonText}>← Voltar</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Email * (obrigatório)</Text>
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="paciente@email.com"
                placeholderTextColor="#999"
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>CPF (opcional)</Text>
              <TextInput
                style={styles.input}
                value={cpf}
                onChangeText={setCpf}
                placeholder="000.000.000-00"
                placeholderTextColor="#999"
                maxLength={14}
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Data de Nascimento (opcional)</Text>
              <TextInput
                style={styles.input}
                value={dataNascimento}
                onChangeText={setDataNascimento}
                placeholder="DD/MM/AAAA"
                placeholderTextColor="#999"
                maxLength={10}
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Telefone (opcional)</Text>
              <TextInput
                style={styles.input}
                value={telefone}
                onChangeText={setTelefone}
                placeholder="(00) 00000-0000"
                placeholderTextColor="#999"
                maxLength={15}
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Peso (kg) (opcional)</Text>
              <TextInput
                style={styles.input}
                value={peso}
                onChangeText={setPeso}
                placeholder="Ex: 70"
                placeholderTextColor="#999"
                keyboardType="numeric"
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Pressão Arterial (opcional)</Text>
              <TextInput
                style={styles.input}
                value={pressaoArterial}
                onChangeText={setPressaoArterial}
                placeholder="Ex: 120/80"
                placeholderTextColor="#999"
              />
            </View>

            <TouchableOpacity
              style={[styles.criarContaButton, processando && styles.criarContaButtonDisabled]}
              onPress={handleCompletarDados}
              disabled={processando}
            >
              <Text style={styles.criarContaButtonText}>
                {processando ? 'Criando Conta...' : 'Criar Conta do Paciente'}
              </Text>
            </TouchableOpacity>

            <Text style={styles.infoFooter}>
              Após criar a conta, as credenciais serão enviadas por email ao paciente e também aparecerão no console para testes.
            </Text>
          </>
        )}
      </View>

      <TouchableOpacity 
        style={styles.backButton}
        onPress={() => navigation ? navigation.navigate('Home') : navigateTo('Home')}
      >
        <Text style={styles.backText}>Voltar ao Menu</Text>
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
  infoText: {
    fontSize: 14,
    color: '#1A2253',
    marginBottom: 20,
    lineHeight: 20,
    textAlign: 'center',
  },
  preEntradaItem: {
    borderWidth: 2,
    borderColor: '#1A2253',
    borderRadius: 8,
    padding: 15,
    marginBottom: 15,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  preEntradaInfo: {
    flex: 1,
  },
  pacienteNome: {
    fontSize: 16,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
    fontWeight: 'bold',
    marginBottom: 5,
  },
  preEntradaData: {
    fontSize: 12,
    color: '#666',
    marginBottom: 3,
  },
  preEntradaServico: {
    fontSize: 12,
    color: '#666',
    marginBottom: 3,
  },
  preEntradaStatus: {
    fontSize: 12,
    color: '#4CAF50',
    fontWeight: 'bold',
    marginBottom: 3,
  },
  preEntradaTelefone: {
    fontSize: 12,
    color: '#666',
  },
  completarButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 5,
    marginLeft: 10,
  },
  completarButtonText: {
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
    fontSize: 16,
    color: '#4CAF50',
    fontFamily: 'KronaOne-Regular',
    textAlign: 'center',
    marginBottom: 10,
    fontWeight: 'bold',
  },
  emptyText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
  pacienteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 15,
    borderBottomWidth: 2,
    borderBottomColor: '#1A2253',
  },
  pacienteHeaderText: {
    fontSize: 14,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
    fontWeight: 'bold',
    flex: 1,
  },
  voltarButton: {
    backgroundColor: '#FF9800',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 5,
    marginLeft: 10,
  },
  voltarButtonText: {
    fontSize: 12,
    color: '#FFFFFF',
    fontFamily: 'KronaOne-Regular',
    fontWeight: 'bold',
  },
  inputContainer: {
    marginVertical: 10,
  },
  inputLabel: {
    fontSize: 12,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
    marginBottom: 5,
    fontWeight: 'bold',
  },
  input: {
    backgroundColor: '#F5F5F5',
    color: '#1A2253',
    fontSize: 14,
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  criarContaButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 15,
    borderRadius: 8,
    marginTop: 20,
    alignItems: 'center',
  },
  criarContaButtonDisabled: {
    backgroundColor: '#B0C4DE',
  },
  criarContaButtonText: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  infoFooter: {
    fontSize: 11,
    color: '#666',
    textAlign: 'center',
    marginTop: 15,
    lineHeight: 16,
    fontStyle: 'italic',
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

export default CompletarDadosPacienteScreen;
