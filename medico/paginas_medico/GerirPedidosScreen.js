import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, TextInput, ActivityIndicator } from 'react-native';
import { useFonts } from 'expo-font';
import Header from './Header';
import { getCurrentMedico } from '../services/AuthService';
import { getPedidosDoMedico, marcarPedidoComoLido, responderPedido, atualizarStatusPedido, getEstatisticasPedidosMedico } from '../services/PedidosService';

const GerirPedidosScreen = ({ navigateTo, navigation }) => {
  const [medicoAtual, setMedicoAtual] = useState(null);
  const [pedidos, setPedidos] = useState([]);
  const [pedidosFiltrados, setPedidosFiltrados] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtroStatus, setFiltroStatus] = useState('todos');
  const [filtroTexto, setFiltroTexto] = useState('');
  const [estatisticas, setEstatisticas] = useState(null);

  // Estados para resposta
  const [pedidoSelecionado, setPedidoSelecionado] = useState(null);
  const [textoResposta, setTextoResposta] = useState('');
  const [statusResposta, setStatusResposta] = useState('atendido');
  const [respondendo, setRespondendo] = useState(false);

  const [fontsLoaded] = useFonts({
    'KronaOne-Regular': require('../imagens/KronaOne-Regular.ttf'),
  });

  const statusOptions = [
    { value: 'todos', label: 'Todos', count: 0 },
    { value: 'pendente', label: 'Pendentes', count: 0 },
    { value: 'em_andamento', label: 'Em Andamento', count: 0 },
    { value: 'atendido', label: 'Atendidos', count: 0 },
    { value: 'rejeitado', label: 'Rejeitados', count: 0 }
  ];

  const statusRespostaOptions = [
    { value: 'atendido', label: 'Atendido' },
    { value: 'em_andamento', label: 'Em Andamento' },
    { value: 'rejeitado', label: 'Rejeitado' }
  ];

  useEffect(() => {
    carregarDados();
  }, []);

  useEffect(() => {
    filtrarPedidos();
  }, [pedidos, filtroStatus, filtroTexto]);

  const carregarDados = async () => {
    try {
      setLoading(true);
      
      const medicoResult = await getCurrentMedico();
      if (medicoResult.success) {
        setMedicoAtual(medicoResult.medico);
        await carregarPedidos(medicoResult.user.uid);
        await carregarEstatisticas(medicoResult.user.uid);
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

  const carregarPedidos = async (medicoUid) => {
    try {
      console.log('Carregando pedidos do médico:', medicoUid);
      
      const resultado = await getPedidosDoMedico(medicoUid);
      
      if (resultado.success) {
        console.log(`${resultado.pedidos.length} pedidos carregados`);
        setPedidos(resultado.pedidos);
      } else {
        console.error('Erro ao carregar pedidos:', resultado.error);
        setPedidos([]);
      }
    } catch (error) {
      console.error('Erro inesperado ao carregar pedidos:', error);
      setPedidos([]);
    }
  };

  const carregarEstatisticas = async (medicoUid) => {
    try {
      const resultado = await getEstatisticasPedidosMedico(medicoUid);
      if (resultado.success) {
        setEstatisticas(resultado.estatisticas);
      }
    } catch (error) {
      console.error('Erro ao carregar estatísticas:', error);
    }
  };

  const filtrarPedidos = () => {
    let pedidosFiltrados = [...pedidos];

    // Filtrar por status
    if (filtroStatus !== 'todos') {
      pedidosFiltrados = pedidosFiltrados.filter(pedido => pedido.status === filtroStatus);
    }

    // Filtrar por texto
    if (filtroTexto.trim()) {
      const texto = filtroTexto.toLowerCase().trim();
      pedidosFiltrados = pedidosFiltrados.filter(pedido => 
        pedido.titulo.toLowerCase().includes(texto) ||
        pedido.descricao.toLowerCase().includes(texto) ||
        pedido.nomePaciente.toLowerCase().includes(texto) ||
        pedido.tipoPedido.toLowerCase().includes(texto)
      );
    }

    setPedidosFiltrados(pedidosFiltrados);
  };

  const handleMarcarComoLido = async (pedidoId) => {
    try {
      const resultado = await marcarPedidoComoLido(pedidoId);
      if (resultado.success) {
        await carregarDados();
      }
    } catch (error) {
      console.error('Erro ao marcar como lido:', error);
    }
  };

  const handleResponderPedido = async () => {
    if (!textoResposta.trim()) {
      Alert.alert('Erro', 'Por favor, digite uma resposta.');
      return;
    }

    setRespondendo(true);

    try {
      const resultado = await responderPedido(
        pedidoSelecionado.id, 
        textoResposta.trim(), 
        medicoAtual?.nome || 'Médico', 
        statusResposta
      );

      if (resultado.success) {
        Alert.alert('Sucesso', 'Resposta enviada com sucesso!');
        setPedidoSelecionado(null);
        setTextoResposta('');
        setStatusResposta('atendido');
        await carregarDados();
      } else {
        Alert.alert('Erro', 'Erro ao enviar resposta: ' + resultado.error);
      }
    } catch (error) {
      console.error('Erro ao responder pedido:', error);
      Alert.alert('Erro', 'Erro inesperado ao enviar resposta.');
    } finally {
      setRespondendo(false);
    }
  };

  const handleAtualizarStatus = async (pedidoId, novoStatus) => {
    try {
      const resultado = await atualizarStatusPedido(pedidoId, novoStatus);
      if (resultado.success) {
        await carregarDados();
      }
    } catch (error) {
      console.error('Erro ao atualizar status:', error);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pendente': return '#f59e0b';
      case 'em_andamento': return '#3b82f6';
      case 'atendido': return '#10b981';
      case 'rejeitado': return '#ef4444';
      default: return '#6b7280';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'pendente': return 'Pendente';
      case 'em_andamento': return 'Em Andamento';
      case 'atendido': return 'Atendido';
      case 'rejeitado': return 'Rejeitado';
      default: return status;
    }
  };

  const getPrioridadeColor = (prioridade) => {
    switch (prioridade) {
      case 'urgente': return '#dc2626';
      case 'alta': return '#ea580c';
      case 'normal': return '#059669';
      case 'baixa': return '#6b7280';
      default: return '#6b7280';
    }
  };

  const getTipoLabel = (tipo) => {
    const tipos = {
      'alimentacao': 'Alimentação',
      'medicamento': 'Medicamento',
      'conforto': 'Conforto',
      'higiene': 'Higiene',
      'visita': 'Visita',
      'outro': 'Outro'
    };
    return tipos[tipo] || tipo;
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
        <Text style={styles.pageTitle}>Gerir Pedidos</Text>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#AFF2E0" />
          <Text style={styles.loadingText}>Carregando pedidos...</Text>
        </View>
      ) : (
        <>
          {/* Estatísticas */}
          {estatisticas && (
            <View style={styles.estatisticasContainer}>
              <Text style={styles.estatisticasTitulo}>Estatísticas</Text>
              <View style={styles.estatisticasGrid}>
                <View style={styles.estatisticaItem}>
                  <Text style={styles.estatisticaNumero}>{estatisticas.total}</Text>
                  <Text style={styles.estatisticaLabel}>Total</Text>
                </View>
                <View style={styles.estatisticaItem}>
                  <Text style={[styles.estatisticaNumero, { color: '#f59e0b' }]}>{estatisticas.pendentes}</Text>
                  <Text style={styles.estatisticaLabel}>Pendentes</Text>
                </View>
                <View style={styles.estatisticaItem}>
                  <Text style={[styles.estatisticaNumero, { color: '#dc2626' }]}>{estatisticas.urgentes}</Text>
                  <Text style={styles.estatisticaLabel}>Urgentes</Text>
                </View>
                <View style={styles.estatisticaItem}>
                  <Text style={[styles.estatisticaNumero, { color: '#10b981' }]}>{estatisticas.atendidos}</Text>
                  <Text style={styles.estatisticaLabel}>Atendidos</Text>
                </View>
              </View>
            </View>
          )}

          {/* Filtros */}
          <View style={styles.filtrosContainer}>
            <TextInput
              style={styles.inputPesquisa}
              placeholder="Pesquisar pedidos..."
              placeholderTextColor="#999"
              value={filtroTexto}
              onChangeText={setFiltroTexto}
            />

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filtrosScroll}>
              {statusOptions.map((status) => (
                <TouchableOpacity
                  key={status.value}
                  style={[
                    styles.filtroItem,
                    filtroStatus === status.value && styles.filtroItemAtivo
                  ]}
                  onPress={() => setFiltroStatus(status.value)}
                >
                  <Text style={[
                    styles.filtroTexto,
                    filtroStatus === status.value && styles.filtroTextoAtivo
                  ]}>
                    {status.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Lista de Pedidos */}
          <View style={styles.pedidosContainer}>
            <View style={styles.pedidosHeader}>
              <Text style={styles.pedidosTitulo}>
                Pedidos ({pedidosFiltrados.length})
              </Text>
              <TouchableOpacity 
                style={styles.botaoAtualizar}
                onPress={carregarDados}
              >
                <Text style={styles.botaoAtualizarTexto}>Atualizar</Text>
              </TouchableOpacity>
            </View>

            {pedidosFiltrados.length === 0 ? (
              <View style={styles.semPedidosContainer}>
                <Text style={styles.semPedidosTexto}>
                  {pedidos.length === 0 
                    ? 'Nenhum pedido encontrado.' 
                    : 'Nenhum pedido corresponde aos filtros aplicados.'
                  }
                </Text>
              </View>
            ) : (
              pedidosFiltrados.map((pedido) => (
                <View key={pedido.id} style={styles.pedidoItem}>
                  <View style={styles.pedidoHeader}>
                    <View style={styles.pedidoTituloContainer}>
                      <Text style={styles.pedidoTitulo}>{pedido.titulo}</Text>
                      {!pedido.lido && <View style={styles.indicadorNaoLido} />}
                    </View>
                    <View style={styles.pedidoStatusContainer}>
                      <Text style={[
                        styles.pedidoStatus,
                        { color: getStatusColor(pedido.status) }
                      ]}>
                        {getStatusText(pedido.status)}
                      </Text>
                      <Text style={[
                        styles.pedidoPrioridade,
                        { color: getPrioridadeColor(pedido.prioridade) }
                      ]}>
                        {pedido.prioridade.toUpperCase()}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.pedidoInfo}>
                    <Text style={styles.pedidoPaciente}>Paciente: {pedido.nomePaciente}</Text>
                    <Text style={styles.pedidoTipo}>Tipo: {getTipoLabel(pedido.tipoPedido)}</Text>
                    <Text style={styles.pedidoLeito}>
                      {pedido.leitoAtual} - {pedido.secaoAtual}
                    </Text>
                  </View>

                  <Text style={styles.pedidoDescricao}>{pedido.descricao}</Text>

                  <View style={styles.pedidoFooter}>
                    <Text style={styles.pedidoData}>
                      {pedido.dataCriacao ? 
                        new Date(pedido.dataCriacao.toDate()).toLocaleString('pt-BR', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        }) : 'Data não disponível'
                      }
                    </Text>
                  </View>

                  {pedido.respostaTexto && (
                    <View style={styles.respostaContainer}>
                      <Text style={styles.respostaTitulo}>Sua Resposta:</Text>
                      <Text style={styles.respostaTexto}>{pedido.respostaTexto}</Text>
                      <Text style={styles.respostaData}>
                        Respondido por: {pedido.respondidoPor} em{' '}
                        {pedido.dataResposta ? 
                          new Date(pedido.dataResposta.toDate()).toLocaleString('pt-BR') : 
                          'Data não disponível'
                        }
                      </Text>
                    </View>
                  )}

                  <View style={styles.pedidoAcoes}>
                    {!pedido.lido && (
                      <TouchableOpacity
                        style={[styles.botaoAcao, styles.botaoLido]}
                        onPress={() => handleMarcarComoLido(pedido.id)}
                      >
                        <Text style={styles.botaoTexto}>Marcar como Lido</Text>
                      </TouchableOpacity>
                    )}

                    {!pedido.respondido && (
                      <TouchableOpacity
                        style={[styles.botaoAcao, styles.botaoResponder]}
                        onPress={() => setPedidoSelecionado(pedido)}
                      >
                        <Text style={styles.botaoTexto}>Responder</Text>
                      </TouchableOpacity>
                    )}

                    {pedido.status === 'pendente' && (
                      <TouchableOpacity
                        style={[styles.botaoAcao, styles.botaoAndamento]}
                        onPress={() => handleAtualizarStatus(pedido.id, 'em_andamento')}
                      >
                        <Text style={styles.botaoTexto}>Em Andamento</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              ))
            )}
          </View>

          {/* Modal de Resposta */}
          {pedidoSelecionado && (
            <View style={styles.modalOverlay}>
              <View style={styles.modalContainer}>
                <Text style={styles.modalTitulo}>Responder Pedido</Text>
                <Text style={styles.modalSubtitulo}>{pedidoSelecionado.titulo}</Text>

                <Text style={styles.label}>Status da Resposta:</Text>
                <View style={styles.statusContainer}>
                  {statusRespostaOptions.map((option) => (
                    <TouchableOpacity
                      key={option.value}
                      style={[
                        styles.statusOption,
                        statusResposta === option.value && styles.statusOptionAtivo
                      ]}
                      onPress={() => setStatusResposta(option.value)}
                    >
                      <Text style={[
                        styles.statusOptionTexto,
                        statusResposta === option.value && styles.statusOptionTextoAtivo
                      ]}>
                        {option.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={styles.label}>Sua Resposta:</Text>
                <TextInput
                  style={styles.inputResposta}
                  value={textoResposta}
                  onChangeText={setTextoResposta}
                  placeholder="Digite sua resposta..."
                  placeholderTextColor="#999"
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                  editable={!respondendo}
                />

                <View style={styles.modalAcoes}>
                  <TouchableOpacity
                    style={[styles.botaoModal, styles.botaoCancelar]}
                    onPress={() => {
                      setPedidoSelecionado(null);
                      setTextoResposta('');
                      setStatusResposta('atendido');
                    }}
                    disabled={respondendo}
                  >
                    <Text style={styles.botaoModalTexto}>Cancelar</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.botaoModal, styles.botaoEnviar, respondendo && styles.botaoDesabilitado]}
                    onPress={handleResponderPedido}
                    disabled={respondendo}
                  >
                    {respondendo ? (
                      <ActivityIndicator size="small" color="white" />
                    ) : (
                      <Text style={styles.botaoModalTexto}>Enviar Resposta</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}
        </>
      )}

      <TouchableOpacity 
        style={styles.backButton}
        onPress={() => navigateTo('Home')}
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

  // Loading
  loadingContainer: {
    padding: 50,
    alignItems: 'center',
  },
  loadingText: {
    color: '#FFFFFF',
    fontSize: 16,
    marginTop: 10,
  },

  // Estatísticas
  estatisticasContainer: {
    backgroundColor: '#FFFFFF',
    margin: 15,
    borderRadius: 10,
    padding: 15,
  },
  estatisticasTitulo: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 16,
    color: '#1A2253',
    textAlign: 'center',
    marginBottom: 15,
  },
  estatisticasGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  estatisticaItem: {
    alignItems: 'center',
  },
  estatisticaNumero: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1A2253',
  },
  estatisticaLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 5,
  },

  // Filtros
  filtrosContainer: {
    backgroundColor: '#FFFFFF',
    margin: 15,
    borderRadius: 10,
    padding: 15,
  },
  inputPesquisa: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 15,
    paddingVertical: 10,
    fontSize: 14,
    color: '#333',
    marginBottom: 15,
  },
  filtrosScroll: {
    flexDirection: 'row',
  },
  filtroItem: {
    backgroundColor: '#f0f0f0',
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 20,
    marginRight: 10,
  },
  filtroItemAtivo: {
    backgroundColor: '#AFF2E0',
  },
  filtroTexto: {
    fontSize: 12,
    color: '#666',
    fontWeight: '600',
  },
  filtroTextoAtivo: {
    color: '#1A2253',
  },

  // Pedidos
  pedidosContainer: {
    margin: 15,
  },
  pedidosHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  pedidosTitulo: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 18,
    color: '#FFFFFF',
  },
  botaoAtualizar: {
    backgroundColor: '#AFF2E0',
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 20,
  },
  botaoAtualizarTexto: {
    fontSize: 12,
    color: '#1A2253',
    fontWeight: '600',
  },
  semPedidosContainer: {
    backgroundColor: '#FFFFFF',
    padding: 30,
    borderRadius: 10,
    alignItems: 'center',
  },
  semPedidosTexto: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },

  // Item de pedido
  pedidoItem: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
  },
  pedidoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  pedidoTituloContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  pedidoTitulo: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1A2253',
    flex: 1,
  },
  indicadorNaoLido: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ef4444',
    marginLeft: 8,
  },
  pedidoStatusContainer: {
    alignItems: 'flex-end',
  },
  pedidoStatus: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  pedidoPrioridade: {
    fontSize: 10,
    fontWeight: 'bold',
    marginTop: 2,
  },
  pedidoInfo: {
    marginBottom: 10,
  },
  pedidoPaciente: {
    fontSize: 14,
    color: '#1A2253',
    fontWeight: '600',
  },
  pedidoTipo: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  pedidoLeito: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  pedidoDescricao: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
    marginBottom: 10,
  },
  pedidoFooter: {
    borderTopWidth: 1,
    borderTopColor: '#eee',
    paddingTop: 10,
    marginBottom: 10,
  },
  pedidoData: {
    fontSize: 12,
    color: '#999',
  },

  // Resposta
  respostaContainer: {
    backgroundColor: '#f8f9fa',
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#4A90E2',
  },
  respostaTitulo: {
    fontSize: 12,
    color: '#4A90E2',
    fontWeight: 'bold',
    marginBottom: 5,
  },
  respostaTexto: {
    fontSize: 13,
    color: '#333',
    lineHeight: 18,
    marginBottom: 5,
  },
  respostaData: {
    fontSize: 11,
    color: '#666',
  },

  // Ações do pedido
  pedidoAcoes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  botaoAcao: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 15,
    minWidth: 80,
    alignItems: 'center',
  },
  botaoLido: {
    backgroundColor: '#e5e7eb',
  },
  botaoResponder: {
    backgroundColor: '#4A90E2',
  },
  botaoAndamento: {
    backgroundColor: '#f59e0b',
  },
  botaoTexto: {
    fontSize: 12,
    color: 'white',
    fontWeight: '600',
  },

  // Modal
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  modalContainer: {
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 20,
    margin: 20,
    maxWidth: 400,
    width: '90%',
  },
  modalTitulo: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1A2253',
    textAlign: 'center',
    marginBottom: 10,
  },
  modalSubtitulo: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    color: '#333',
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 10,
  },
  statusContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 15,
  },
  statusOption: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 15,
  },
  statusOptionAtivo: {
    backgroundColor: '#4A90E2',
    borderColor: '#4A90E2',
  },
  statusOptionTexto: {
    fontSize: 12,
    color: '#666',
  },
  statusOptionTextoAtivo: {
    color: 'white',
  },
  inputResposta: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 15,
    paddingVertical: 10,
    fontSize: 14,
    color: '#333',
    minHeight: 100,
    textAlignVertical: 'top',
  },
  modalAcoes: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  botaoModal: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  botaoCancelar: {
    backgroundColor: '#e5e7eb',
  },
  botaoEnviar: {
    backgroundColor: '#4A90E2',
  },
  botaoDesabilitado: {
    opacity: 0.6,
  },
  botaoModalTexto: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },

  // Back button
  backButton: {
    backgroundColor: '#AFF2E0',
    paddingVertical: 15,
    paddingHorizontal: 40,
    borderRadius: 10,
    alignSelf: 'center',
    margin: 20,
  },
  backText: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 16,
    color: '#1A2253',
    textAlign: 'center',
  },
});

export default GerirPedidosScreen;



