import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { useFonts } from 'expo-font';
import Header from './Header';
import { validarEntradaPaciente } from '../services/ConsultaService';
import { getCurrentMedico } from '../services/AuthService';
import { getLeitosDisponiveisPorSecao, sugerirProximoLeito } from '../services/LeitoService';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../../firebase';

const ValidarInternamentoScreen = ({ navigation, route }) => {
  const [secaoSelecionada, setSecaoSelecionada] = useState('Seção 01 - Cardiologia');
  const [leitoSelecionado, setLeitoSelecionado] = useState('');
  const [preEntradaData, setPreEntradaData] = useState(null);
  const [medicoAtual, setMedicoAtual] = useState(null);
  const [validating, setValidating] = useState(false);
  const [validationSuccess, setValidationSuccess] = useState(false);
  
  // Estados para controlar dropdowns
  const [showSecaoDropdown, setShowSecaoDropdown] = useState(false);
  const [showLeitoDropdown, setShowLeitoDropdown] = useState(false);
  
  // Estados para controle de leitos
  const [leitosDisponiveis, setLeitosDisponiveis] = useState([]);
  const [carregandoLeitos, setCarregandoLeitos] = useState(false);
  const [infoOcupacao, setInfoOcupacao] = useState(null);
  const [leitoSugerido, setLeitoSugerido] = useState(null);

  // Estados para seções e leitos dinâmicos (vindos do admin)
  const [secoesAtivas, setSecoesAtivas] = useState([]);
  const [leitosAtivosPorSecao, setLeitosAtivosPorSecao] = useState({});
  const [carregandoSecoes, setCarregandoSecoes] = useState(true);
  
  // Dados recebidos pela navegação
  const preEntradaId = route?.params?.preEntradaId;
  const pacienteInfo = route?.params?.pacienteInfo;
  
  // ============ FUNÇÕES PARA BUSCAR DADOS DO ADMIN ============
  
  // Buscar seções ativas do Firebase (gerenciadas pelo admin)
  const carregarSecoesAtivas = async () => {
    try {
      console.log(' Carregando seções ativas do Firebase...');
      
      const secoesQuery = query(
        collection(db, "secoes"),
        where("ativa", "==", true)
      );
      const secoesSnapshot = await getDocs(secoesQuery);
      
      if (secoesSnapshot.empty) {
        console.log(' Nenhuma seção ativa encontrada, usando seções padrão');
        // Fallback para seções padrão se admin não configurou
        const secoesPadrao = [
          'Seção 01 - Cardiologia',
          'Seção 02 - Neurologia', 
          'Seção 03 - Ortopedia',
          'Seção 04 - Pediatria',
          'Seção 05 - Ginecologia',
          'Seção 06 - Cirurgia Geral',
          'Seção 07 - UTI',
          'Seção 08 - Emergência'
        ];
        setSecoesAtivas(secoesPadrao);
        setCarregandoSecoes(false);
        return;
      }
      
      const secoesAtivas = secoesSnapshot.docs.map(doc => doc.data().nome);
      console.log(' Seções ativas carregadas:', secoesAtivas);
      
      setSecoesAtivas(secoesAtivas);
      
      // Se a seção atualmente selecionada não está ativa, selecionar a primeira
      if (!secoesAtivas.includes(secaoSelecionada) && secoesAtivas.length > 0) {
        setSecaoSelecionada(secoesAtivas[0]);
        console.log(` Seção "${secaoSelecionada}" não está ativa, alterando para "${secoesAtivas[0]}"`);
      }
      
    } catch (error) {
      console.error(' Erro ao carregar seções ativas:', error);
      Alert.alert('Erro', 'Erro ao carregar seções disponíveis');
    } finally {
      setCarregandoSecoes(false);
    }
  };

  // Buscar leitos ativos por seção
  const carregarLeitosAtivosPorSecao = async (nomeSecao) => {
    try {
      console.log(` Carregando leitos ativos para: ${nomeSecao}`);
      
      // Primeiro, encontrar o ID da seção pelo nome
      const secoesQuery = query(
        collection(db, "secoes"),
        where("nome", "==", nomeSecao),
        where("ativa", "==", true)
      );
      const secoesSnapshot = await getDocs(secoesQuery);
      
      if (secoesSnapshot.empty) {
        console.log(' Seção não encontrada, usando leitos padrão');
        // Fallback para leitos padrão
        const leitosPadrao = [
          'Leito 01', 'Leito 02', 'Leito 03', 'Leito 04', 'Leito 05',
          'Leito 06', 'Leito 07', 'Leito 08', 'Leito 09', 'Leito 10',
          'Leito 11', 'Leito 12', 'Leito 13', 'Leito 14', 'Leito 15',
          'Leito 16', 'Leito 17', 'Leito 18', 'Leito 19', 'Leito 20'
        ];
        setLeitosAtivosPorSecao(prev => ({ ...prev, [nomeSecao]: leitosPadrao }));
        return;
      }
      
      const secaoId = secoesSnapshot.docs[0].id;
      
      // Buscar leitos ativos desta seção
      const leitosQuery = query(
        collection(db, "leitos"),
        where("secaoId", "==", secaoId),
        where("ativo", "==", true)
      );
      const leitosSnapshot = await getDocs(leitosQuery);
      
      const leitosAtivos = leitosSnapshot.docs.map(doc => doc.data().nome);
      console.log(` Leitos ativos em ${nomeSecao}:`, leitosAtivos);
      
      setLeitosAtivosPorSecao(prev => ({ ...prev, [nomeSecao]: leitosAtivos }));
      
    } catch (error) {
      console.error(' Erro ao carregar leitos ativos:', error);
      Alert.alert('Erro', `Erro ao carregar leitos para ${nomeSecao}`);
    }
  };

  const [fontsLoaded] = useFonts({
    'KronaOne-Regular': require('../imagens/KronaOne-Regular.ttf'),
  });

  useEffect(() => {
    carregarDados();
    carregarSecoesAtivas();
  }, []);

  // Carregar leitos quando seção muda
  useEffect(() => {
    if (secaoSelecionada) {
      carregarLeitosAtivosPorSecao(secaoSelecionada);
    }
  }, [secaoSelecionada]);

  // Carregar leitos quando a seção mudar
  useEffect(() => {
    if (secaoSelecionada) {
      carregarLeitosDisponiveis(secaoSelecionada);
    }
  }, [secaoSelecionada]);

  const carregarDados = async () => {
    try {
      // Buscar médico atual
      const medicoResult = await getCurrentMedico();
      if (medicoResult.success) {
        setMedicoAtual(medicoResult.medico);
      }

      // Debug: verificar dados recebidos
      console.log('ValidarInternamento - preEntradaId:', preEntradaId);
      console.log('ValidarInternamento - pacienteInfo:', pacienteInfo ? 'recebido' : 'não recebido');

      // Se temos dados do paciente passados por parâmetro
      if (pacienteInfo) {
        console.log('Definindo dados do paciente:', pacienteInfo);
        setPreEntradaData(pacienteInfo);
      } else {
        console.log('Nenhum pacienteInfo recebido');
        Alert.alert('Erro', 'Dados do paciente não foram recebidos');
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      Alert.alert('Erro', 'Erro ao carregar dados');
    }
  };

  // Nova função: Carregar leitos disponíveis para uma seção
  const carregarLeitosDisponiveis = async (secao) => {
    try {
      setCarregandoLeitos(true);
      console.log(' Carregando leitos disponíveis para:', secao);
      
      const resultado = await getLeitosDisponiveisPorSecao(secao);
      
      if (resultado.success) {
        setLeitosDisponiveis(resultado.leitosDisponiveis);
        setInfoOcupacao({
          totalDisponiveis: resultado.totalDisponiveis,
          totalOcupados: resultado.totalOcupados,
          ocupacao: resultado.ocupacao
        });
        
        // Buscar sugestão de leito
        const sugestao = await sugerirProximoLeito(secao);
        if (sugestao.success) {
          setLeitoSugerido(sugestao.leitoSugerido);
          // Auto-selecionar o leito sugerido se não há seleção
          if (!leitoSelecionado || leitoSelecionado === '') {
            setLeitoSelecionado(sugestao.leitoSugerido);
          }
        }
        
        console.log(` ${resultado.totalDisponiveis} leitos disponíveis carregados`);
      } else {
        console.error('Erro ao carregar leitos:', resultado.error);
        Alert.alert('Erro', 'Não foi possível carregar informações dos leitos');
        setLeitosDisponiveis([]);
        setInfoOcupacao(null);
      }
      
    } catch (error) {
      console.error('Erro inesperado ao carregar leitos:', error);
      Alert.alert('Erro', 'Erro inesperado ao carregar leitos');
    } finally {
      setCarregandoLeitos(false);
    }
  };

  const handleSelecionarSecao = async (secao) => {
    setSecaoSelecionada(secao);
    setShowSecaoDropdown(false);
    
    // Limpar seleção de leito atual
    setLeitoSelecionado('');
    
    // Carregar leitos disponíveis para a nova seção
    await carregarLeitosDisponiveis(secao);
  };

  const handleSelecionarLeito = (leito) => {
    setLeitoSelecionado(leito);
    setShowLeitoDropdown(false);
  };

  const handleValidarInternamento = async () => {
    if (!preEntradaId || !preEntradaData) {
      Alert.alert('Erro', 'Dados insuficientes para validação');
      return;
    }

    if (!secaoSelecionada || !leitoSelecionado) {
      Alert.alert('Erro', 'Selecione uma seção e um leito antes de validar');
      return;
    }

    try {
      setValidating(true);
      
      console.log('Validando internamento...');
      console.log('Seção:', secaoSelecionada);
      console.log('Leito:', leitoSelecionado);
      console.log('PreEntradaId:', preEntradaId);
      
      const resultado = await validarEntradaPaciente(preEntradaId, {
        secaoDefinitiva: secaoSelecionada,
        leitoDefinitivo: leitoSelecionado,
        statusFinal: 'internado', // Status específico para internamento
        observacoesValidacao: `Paciente internado com sucesso. Seção: ${secaoSelecionada}, Leito: ${leitoSelecionado}`,
        dataInternamento: new Date(),
        tipo: 'internamento'
      });
      
      console.log('Resultado completo da validação:', resultado);
      
      if (resultado.success) {
        setValidationSuccess(true);
        Alert.alert(
          ' Sucesso!', 
          `Internamento validado com sucesso!\n\n Paciente: ${preEntradaData.nomeCompleto}\n Seção: ${secaoSelecionada}\n Leito: ${leitoSelecionado}\n\nO paciente foi internado e pode ser encontrado na lista de pacientes internados.`,
          [
            {
              text: 'OK',
              style: 'default'
            }
          ]
        );
      } else {
        Alert.alert('Erro', resultado.error || 'Erro desconhecido na validação');
      }
    } catch (error) {
      console.error('Erro completo ao validar internamento:', error);
      console.error('Message:', error.message);
      console.error('Stack:', error.stack);
      Alert.alert('Erro', `Erro inesperado ao validar internamento: ${error.message}`);
    } finally {
      setValidating(false);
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

  const fecharDropdowns = () => {
    setShowSecaoDropdown(false);
    setShowLeitoDropdown(false);
  };

  return (
    <ScrollView style={styles.container}>
      <Header 
        userName={medicoAtual?.nome || "Médico"} 
        onMenuPress={() => navigation.navigate('Home')} 
        onLogoPress={() => navigation.navigate('Home')}
        onUserPress={() => navigation.navigate('EditarPerfil')}
      />

      <View style={styles.titleContainer}>
        <Text style={styles.pageTitle}>Validar Internamento</Text>
      </View>

      <View style={styles.mainCard}>
        <View style={styles.patientSection}>
          {preEntradaData ? (
            <>
              <Text style={styles.infoLabel}>Nome:</Text>
              <Text style={styles.infoValue}>{preEntradaData.nomeCompleto}</Text>
              
              <Text style={styles.infoLabel}>Data e hora de Início de Espera:</Text>
              <Text style={styles.infoValue}>{formatarData(preEntradaData.dataCriacao)}</Text>
              
              <Text style={styles.infoLabel}>CPF:</Text>
              <Text style={styles.infoValue}>{preEntradaData.cpf}</Text>
              
              <Text style={styles.infoLabel}>Telefone:</Text>
              <Text style={styles.infoValue}>{preEntradaData.telefone}</Text>
              
              <Text style={styles.infoLabel}>Serviço:</Text>
              <Text style={styles.infoValue}>{preEntradaData.servicoNecessario}</Text>
              
              <Text style={styles.infoLabel}>Peso:</Text>
              <Text style={styles.infoValue}>{preEntradaData.peso} kg</Text>
              
              <Text style={styles.infoLabel}>Pressão Arterial:</Text>
              <Text style={styles.infoValue}>{preEntradaData.pressaoArterial}</Text>
              
              {preEntradaData.observacoes && (
                <>
                  <Text style={styles.infoLabel}>Observações:</Text>
                  <Text style={styles.infoValue}>{preEntradaData.observacoes}</Text>
                </>
              )}
            </>
          ) : (
            <View style={styles.loadingContainer}>
              <Text style={styles.infoLabel}>Nenhum dado de paciente disponível para validação.</Text>
              <TouchableOpacity 
                style={styles.reloadButton}
                onPress={carregarDados}
              >
                <Text style={styles.reloadText}>Tentar Recarregar</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        <View style={[styles.selectionSection, { zIndex: showSecaoDropdown ? 1000 : 1 }]}>
          <Text style={styles.sectionTitle}>Seção</Text>
          <Text style={styles.infoIntegracao}>
            🔗 Apenas seções ativas (configuradas pelo admin)
          </Text>
          <Text style={styles.selectionLabel}>Selecione:</Text>
          
          <TouchableOpacity 
            style={styles.dropdown}
            onPress={() => {
              setShowLeitoDropdown(false); // Fechar o outro dropdown
              setShowSecaoDropdown(!showSecaoDropdown);
            }}
          >
            <Text style={styles.dropdownText}>{secaoSelecionada}</Text>
            <Text style={styles.dropdownArrow}>{showSecaoDropdown ? '▲' : '▼'}</Text>
          </TouchableOpacity>
          
          {showSecaoDropdown && (
            <View style={styles.dropdownList}>
              {carregandoSecoes ? (
                <View style={styles.dropdownItem}>
                  <Text style={styles.dropdownItemText}>Carregando seções...</Text>
                </View>
              ) : secoesAtivas.length > 0 ? (
                secoesAtivas.map((secao, index) => (
                  <TouchableOpacity
                    key={index}
                    style={styles.dropdownItem}
                    onPress={() => handleSelecionarSecao(secao)}
                  >
                    <Text style={styles.dropdownItemText}>{secao}</Text>
                  </TouchableOpacity>
                ))
              ) : (
                <View style={styles.dropdownItem}>
                  <Text style={styles.dropdownItemText}>Nenhuma seção ativa</Text>
                </View>
              )}
            </View>
          )}
        </View>

        {/* Informações de Ocupação da Seção */}
        {infoOcupacao && (
          <View style={styles.ocupacaoInfo}>
            <Text style={styles.ocupacaoTitulo}>Ocupação da Seção</Text>
            <Text style={styles.ocupacaoTexto}>
               {infoOcupacao.ocupacao} • 
               {infoOcupacao.totalDisponiveis} disponíveis • 
               {infoOcupacao.totalOcupados} ocupados
            </Text>
            {leitoSugerido && (
              <Text style={styles.sugestaoTexto}>
                 Leito sugerido: {leitoSugerido}
              </Text>
            )}
            {carregandoLeitos && (
              <Text style={styles.carregandoTexto}>
                 Carregando informações dos leitos...
              </Text>
            )}
          </View>
        )}

        <View style={[styles.selectionSection, { zIndex: showLeitoDropdown ? 999 : 1 }]}>
          <Text style={styles.sectionTitle}>Leito</Text>
          <Text style={styles.infoIntegracao}>
             Apenas leitos ativos e disponíveis
          </Text>
          <Text style={styles.selectionLabel}>Selecione:</Text>
          
          <TouchableOpacity 
            style={styles.dropdown}
            onPress={() => {
              setShowSecaoDropdown(false); // Fechar o outro dropdown
              setShowLeitoDropdown(!showLeitoDropdown);
            }}
          >
            <Text style={styles.dropdownText}>{leitoSelecionado}</Text>
            <Text style={styles.dropdownArrow}>{showLeitoDropdown ? '▲' : '▼'}</Text>
          </TouchableOpacity>
          
          {showLeitoDropdown && (
            <View style={styles.dropdownList}>
              <ScrollView style={styles.dropdownScroll} nestedScrollEnabled={true}>
                {(() => {
                  const leitosAtivosSecao = leitosAtivosPorSecao[secaoSelecionada] || [];
                  const leitosDisponiveisAtivos = leitosDisponiveis.filter(leito => 
                    leitosAtivosSecao.includes(leito)
                  );
                  
                  if (carregandoLeitos) {
                    return (
                      <View style={styles.dropdownItem}>
                        <Text style={styles.semLeitosTexto}>Carregando leitos...</Text>
                      </View>
                    );
                  }
                  
                  if (leitosDisponiveisAtivos.length > 0) {
                    return leitosDisponiveisAtivos.map((leito, index) => (
                      <TouchableOpacity
                        key={index}
                        style={[
                          styles.dropdownItem,
                          leito === leitoSugerido && styles.leitoSugeridoItem
                        ]}
                        onPress={() => handleSelecionarLeito(leito)}
                      >
                        <Text style={[
                          styles.dropdownItemText,
                          leito === leitoSugerido && styles.leitoSugeridoTexto
                        ]}>
                          {leito}
                          {leito === leitoSugerido && ' 💡'}
                        </Text>
                      </TouchableOpacity>
                    ));
                  }
                  
                  return (
                    <View style={styles.dropdownItem}>
                      <Text style={styles.semLeitosTexto}>
                        {leitosAtivosSecao.length === 0 
                          ? 'Seção sem leitos ativos configurados' 
                          : 'Todos os leitos estão ocupados'
                        }
                      </Text>
                    </View>
                  );
                })()}
              </ScrollView>
            </View>
          )}
        </View>

        <TouchableOpacity
          style={[
            styles.validateButton, 
            validating && styles.validateButtonDisabled,
            validationSuccess && styles.validateButtonSuccess
          ]}
          onPress={handleValidarInternamento}
          disabled={validating || validationSuccess}
        >
          <Text style={[
            styles.validateButtonText,
            validationSuccess && { color: '#FFFFFF' }
          ]}>
            {validating ? 'Validando Internamento...' : 
             validationSuccess ? 'Internamento Validado' : 
             'Validar Internamento'}
          </Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity 
        style={styles.backButton}
        onPress={() => navigation.navigate('GerirEntradasComplexa')}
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
  },
  pageTitle: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 24,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  mainCard: {
    backgroundColor: '#FFFFFF',
    margin: 15,
    borderRadius: 10,
    padding: 25,
    flex: 1,
  },
  patientSection: {
    marginBottom: 30,
  },
  infoLabel: {
    fontSize: 14,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
    marginTop: 10,
    marginBottom: 5,
  },
  infoValue: {
    fontSize: 14,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
    fontWeight: 'bold',
    marginBottom: 8,
  },
  selectionSection: {
    marginBottom: 25,
    position: 'relative',
    zIndex: 1,
  },
  sectionTitle: {
    fontSize: 16,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
    marginBottom: 8,
  },
  selectionLabel: {
    fontSize: 14,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
    marginBottom: 10,
  },
  dropdown: {
    borderWidth: 2,
    borderColor: '#1A2253',
    borderRadius: 5,
    paddingVertical: 15,
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dropdownText: {
    fontSize: 16,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
  },
  dropdownArrow: {
    fontSize: 14,
    color: '#1A2253',
  },
  validateButton: {
    backgroundColor: '#AFF2E0',
    paddingVertical: 18,
    borderRadius: 5,
    marginTop: 20,
  },
  validateButtonText: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 18,
    color: '#1A2253',
    textAlign: 'center',
    fontWeight: 'bold',
  },
  validateButtonDisabled: {
    backgroundColor: '#ccc',
    opacity: 0.7,
  },
  validateButtonSuccess: {
    backgroundColor: '#4CAF50',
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
  dropdownList: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#1A2253',
    borderRadius: 5,
    marginTop: 5,
    maxHeight: 200,
    position: 'absolute',
    top: 55,
    left: 0,
    right: 0,
    zIndex: 1000,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 10,
  },
  dropdownScroll: {
    maxHeight: 180,
  },
  dropdownItem: {
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
    backgroundColor: '#FFFFFF',
  },
  dropdownItemText: {
    fontSize: 14,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
  },
  loadingContainer: {
    alignItems: 'center',
    padding: 20,
  },
  reloadButton: {
    backgroundColor: '#AFF2E0',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 5,
    marginTop: 10,
  },
  reloadText: {
    fontSize: 12,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
    textAlign: 'center',
  },
  
  // Estilos para controle de ocupação de leitos
  ocupacaoInfo: {
    backgroundColor: '#f8f9fa',
    padding: 15,
    marginVertical: 10,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#AFF2E0',
  },
  ocupacaoTitulo: {
    fontSize: 14,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
    marginBottom: 8,
    textAlign: 'center',
  },
  ocupacaoTexto: {
    fontSize: 12,
    color: '#4a5568',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 5,
  },
  sugestaoTexto: {
    fontSize: 12,
    color: '#2b6cb0',
    textAlign: 'center',
    fontWeight: 'bold',
    marginTop: 5,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  carregandoTexto: {
    fontSize: 12,
    color: '#718096',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  
  // Estilos para leito sugerido no dropdown
  leitoSugeridoItem: {
    backgroundColor: '#e6f3ff',
    borderLeftWidth: 3,
    borderLeftColor: '#2b6cb0',
  },
  leitoSugeridoTexto: {
    color: '#2b6cb0',
    fontWeight: 'bold',
  },
  
  // Estilo para quando não há leitos disponíveis
  semLeitosTexto: {
    fontSize: 12,
    color: '#e53e3e',
    fontStyle: 'italic',
    textAlign: 'center',
  },
  
  // Estilo para info de integração
  infoIntegracao: {
    fontSize: 11,
    color: '#4a5568',
    fontStyle: 'italic',
    marginTop: 2,
    marginBottom: 4,
  },
});

export default ValidarInternamentoScreen;
