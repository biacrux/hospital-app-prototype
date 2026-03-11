import React, { useState, useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View, Image, TouchableOpacity, Text, ScrollView, ActivityIndicator } from 'react-native';
import { auth } from '../../firebase';
import { getCurrentPaciente } from '../services/PacienteAuthService';
import { getHistoricoPacienteCompleto } from '../../medico/services/ConsultaService';
import { getPedidosDoPaciente } from '../../medico/services/PedidosService';

export default function HistoricoClinico({ navigation }) {
  const [pacienteLogado, setPacienteLogado] = useState(null);
  const [historico, setHistorico] = useState([]);
  const [pedidosHistorico, setPedidosHistorico] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [abaAtiva, setAbaAtiva] = useState('internamentos'); // 'internamentos', 'pedidos', 'resumo'

  useEffect(() => {
    carregarDados();
  }, []);

  const carregarDados = async () => {
    try {
      setCarregando(true);
      setErro('');

      // Verificar paciente logado
      const pacienteAtual = await getCurrentPaciente();
      
      if (!pacienteAtual.success) {
        setErro('Erro ao identificar o paciente logado.');
        return;
      }

      setPacienteLogado(pacienteAtual.paciente);
      const user = auth.currentUser;

      // Carregar histórico de internamentos
      const historicoResult = await getHistoricoPacienteCompleto(user.uid);
      
      if (historicoResult.success) {
        setHistorico(historicoResult.historico);
      } else {
        console.error('Erro ao carregar histórico:', historicoResult.error);
      }

      // Carregar histórico de pedidos
      const pedidosResult = await getPedidosDoPaciente(user.uid);
      
      if (pedidosResult.success) {
        setPedidosHistorico(pedidosResult.pedidos);
      } else {
        console.error('Erro ao carregar pedidos:', pedidosResult.error);
      }

    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      setErro('Erro inesperado ao carregar dados.');
    } finally {
      setCarregando(false);
    }
  };

  const formatarData = (timestamp) => {
    if (!timestamp) return 'Data não disponível';
    
    try {
      const data = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
      return data.toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (error) {
      return 'Data inválida';
    }
  };

  const formatarDuracao = (dataInicio, dataFim) => {
    if (!dataInicio) return 'N/A';
    
    try {
      const inicio = dataInicio.toDate ? dataInicio.toDate() : new Date(dataInicio);
      const fim = dataFim ? (dataFim.toDate ? dataFim.toDate() : new Date(dataFim)) : new Date();
      
      const diferenca = fim - inicio;
      const dias = Math.floor(diferenca / (1000 * 60 * 60 * 24));
      const horas = Math.floor((diferenca % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      
      if (dias > 0) {
        return `${dias} dia${dias > 1 ? 's' : ''}${horas > 0 ? ` e ${horas}h` : ''}`;
      } else if (horas > 0) {
        return `${horas} hora${horas > 1 ? 's' : ''}`;
      } else {
        return 'Menos de 1 hora';
      }
    } catch (error) {
      return 'N/A';
    }
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'internado': return '#3b82f6';
      case 'alta': return '#10b981';
      case 'alta_medica': return '#10b981';
      case 'transferido': return '#f59e0b';
      case 'cancelado': return '#ef4444';
      default: return '#6b7280';
    }
  };

  const getStatusText = (status) => {
    switch (status?.toLowerCase()) {
      case 'internado': return 'Internado';
      case 'alta': return 'Alta';
      case 'alta_medica': return 'Alta Médica';
      case 'transferido': return 'Transferido';
      case 'cancelado': return 'Cancelado';
      default: return status || 'N/A';
    }
  };

  const renderResumo = () => {
    const totalInternamentos = historico.length;
    const internamentoAtual = historico.find(h => h.status === 'internado');
    const totalPedidos = pedidosHistorico.length;
    const pedidosPendentes = pedidosHistorico.filter(p => p.status === 'pendente').length;

    return (
      <View style={styles.resumoContainer}>
        <Text style={styles.resumoTitulo}>Resumo Médico</Text>
        
        <View style={styles.resumoGrid}>
          <View style={styles.resumoItem}>
            <Text style={styles.resumoNumero}>{totalInternamentos}</Text>
            <Text style={styles.resumoLabel}>Total de Internamentos</Text>
          </View>
          
          <View style={styles.resumoItem}>
            <Text style={[styles.resumoNumero, { color: internamentoAtual ? '#3b82f6' : '#6b7280' }]}>
              {internamentoAtual ? '1' : '0'}
            </Text>
            <Text style={styles.resumoLabel}>Internamento Atual</Text>
          </View>
          
          <View style={styles.resumoItem}>
            <Text style={styles.resumoNumero}>{totalPedidos}</Text>
            <Text style={styles.resumoLabel}>Total de Pedidos</Text>
          </View>
          
          <View style={styles.resumoItem}>
            <Text style={[styles.resumoNumero, { color: pedidosPendentes > 0 ? '#f59e0b' : '#6b7280' }]}>
              {pedidosPendentes}
            </Text>
            <Text style={styles.resumoLabel}>Pedidos Pendentes</Text>
          </View>
        </View>

        {internamentoAtual && (
          <View style={styles.internamentoAtualContainer}>
            <Text style={styles.internamentoAtualTitulo}>Internamento Atual</Text>
            <Text style={styles.internamentoAtualTexto}>
              <Text style={styles.internamentoAtualLabel}>Leito:</Text> {internamentoAtual.leitoAtual || 'N/A'}
            </Text>
            <Text style={styles.internamentoAtualTexto}>
              <Text style={styles.internamentoAtualLabel}>Seção:</Text> {internamentoAtual.secaoAtual || 'N/A'}
            </Text>
            <Text style={styles.internamentoAtualTexto}>
              <Text style={styles.internamentoAtualLabel}>Data de Entrada:</Text> {formatarData(internamentoAtual.dataInternamento)}
            </Text>
            <Text style={styles.internamentoAtualTexto}>
              <Text style={styles.internamentoAtualLabel}>Duração:</Text> {formatarDuracao(internamentoAtual.dataInternamento)}
            </Text>
          </View>
        )}
      </View>
    );
  };

  const renderInternamentos = () => {
    if (historico.length === 0) {
      return (
        <View style={styles.semDadosContainer}>
          <Text style={styles.semDadosTexto}>Nenhum internamento registrado.</Text>
        </View>
      );
    }

    return (
      <View>
        {historico.map((internamento, index) => (
          <View key={internamento.id || index} style={styles.historicoItem}>
            <View style={styles.historicoHeader}>
              <Text style={styles.historicoTitulo}>
                Internamento #{historico.length - index}
              </Text>
              <Text style={[
                styles.historicoStatus,
                { color: getStatusColor(internamento.status) }
              ]}>
                {getStatusText(internamento.status)}
              </Text>
            </View>

            <View style={styles.historicoDetalhes}>
              <View style={styles.detalheRow}>
                <Text style={styles.detalheLabel}>Data de Entrada:</Text>
                <Text style={styles.detalheValor}>
                  {formatarData(internamento.dataInternamento || internamento.dataEntrada)}
                </Text>
              </View>

              <View style={styles.detalheRow}>
                <Text style={styles.detalheLabel}>Leito:</Text>
                <Text style={styles.detalheValor}>
                  {internamento.leitoAtual || internamento.leitoDefinitivo || 'N/A'}
                </Text>
              </View>

              <View style={styles.detalheRow}>
                <Text style={styles.detalheLabel}>Seção:</Text>
                <Text style={styles.detalheValor}>
                  {internamento.secaoAtual || internamento.secaoDefinitiva || 'N/A'}
                </Text>
              </View>

              <View style={styles.detalheRow}>
                <Text style={styles.detalheLabel}>Duração:</Text>
                <Text style={styles.detalheValor}>
                  {formatarDuracao(
                    internamento.dataInternamento || internamento.dataEntrada,
                    internamento.dataFinalizacao || (internamento.status !== 'internado' ? new Date() : null)
                  )}
                </Text>
              </View>

              {internamento.servicoNecessario && (
                <View style={styles.detalheRow}>
                  <Text style={styles.detalheLabel}>Serviço:</Text>
                  <Text style={styles.detalheValor}>{internamento.servicoNecessario}</Text>
                </View>
              )}

              {internamento.observacoes && (
                <View style={styles.observacoesContainer}>
                  <Text style={styles.observacoesLabel}>Observações:</Text>
                  <Text style={styles.observacoesTexto}>{internamento.observacoes}</Text>
                </View>
              )}
            </View>

            {internamento.historico && internamento.historico.length > 0 && (
              <View style={styles.eventosContainer}>
                <Text style={styles.eventosLabel}>Histórico de Eventos:</Text>
                {internamento.historico.map((evento, eventoIndex) => (
                  <View key={eventoIndex} style={styles.eventoItem}>
                    <Text style={styles.eventoData}>{formatarData(evento.data)}</Text>
                    <Text style={styles.eventoAcao}>{evento.acao}</Text>
                    {evento.observacoes && (
                      <Text style={styles.eventoObservacoes}>{evento.observacoes}</Text>
                    )}
                  </View>
                ))}
              </View>
            )}
          </View>
        ))}
      </View>
    );
  };

  const renderPedidos = () => {
    if (pedidosHistorico.length === 0) {
      return (
        <View style={styles.semDadosContainer}>
          <Text style={styles.semDadosTexto}>Nenhum pedido registrado.</Text>
        </View>
      );
    }

    return (
      <View>
        {pedidosHistorico.map((pedido) => (
          <View key={pedido.id} style={styles.pedidoItem}>
            <View style={styles.pedidoHeader}>
              <Text style={styles.pedidoTitulo}>{pedido.titulo}</Text>
              <Text style={[
                styles.pedidoStatus,
                { color: getStatusColor(pedido.status) }
              ]}>
                {pedido.status.toUpperCase()}
              </Text>
            </View>

            <Text style={styles.pedidoTipo}>
              Tipo: {pedido.tipoPedido.charAt(0).toUpperCase() + pedido.tipoPedido.slice(1)}
            </Text>
            
            <Text style={styles.pedidoDescricao}>{pedido.descricao}</Text>
            
            <View style={styles.pedidoFooter}>
              <Text style={styles.pedidoData}>
                {formatarData(pedido.dataCriacao)}
              </Text>
              <Text style={styles.pedidoPrioridade}>
                Prioridade: {pedido.prioridade.toUpperCase()}
              </Text>
            </View>

            {pedido.respostaTexto && (
              <View style={styles.respostaContainer}>
                <Text style={styles.respostaLabel}>Resposta da Equipe:</Text>
                <Text style={styles.respostaTexto}>{pedido.respostaTexto}</Text>
              </View>
            )}
          </View>
        ))}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.navbar}>
        <TouchableOpacity onPress={() => navigation.navigate('Inicial')}>
          <Image 
            source={require('../../medico/imagens/SIS consulta Pixelart V2 1.png')}
            style={styles.logo}
          />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => navigation.navigate('Navbar2')}>
          <Text style={styles.menuButton}>☰</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.text}>Histórico Clínico</Text>

        {pacienteLogado && (
          <View style={styles.pacienteInfo}>
            <Text style={styles.pacienteNome}>
              {pacienteLogado.nome || pacienteLogado.nomeCompleto}
            </Text>
            <Text style={styles.pacienteEmail}>{pacienteLogado.email}</Text>
          </View>
        )}

        {/* Abas */}
        <View style={styles.abasContainer}>
          <TouchableOpacity 
            style={[styles.aba, abaAtiva === 'resumo' && styles.abaAtiva]}
            onPress={() => setAbaAtiva('resumo')}
          >
            <Text style={[styles.abaTexto, abaAtiva === 'resumo' && styles.abaTextoAtivo]}>
              Resumo
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.aba, abaAtiva === 'internamentos' && styles.abaAtiva]}
            onPress={() => setAbaAtiva('internamentos')}
          >
            <Text style={[styles.abaTexto, abaAtiva === 'internamentos' && styles.abaTextoAtivo]}>
              Internamentos ({historico.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.aba, abaAtiva === 'pedidos' && styles.abaAtiva]}
            onPress={() => setAbaAtiva('pedidos')}
          >
            <Text style={[styles.abaTexto, abaAtiva === 'pedidos' && styles.abaTextoAtivo]}>
              Pedidos ({pedidosHistorico.length})
            </Text>
          </TouchableOpacity>
        </View>

        {/* Conteúdo */}
        <View style={styles.conteudoContainer}>
          {carregando ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#b5f4e3ff" />
              <Text style={styles.loadingText}>Carregando histórico...</Text>
            </View>
          ) : erro ? (
            <View style={styles.erroContainer}>
              <Text style={styles.erroTexto}>{erro}</Text>
              <TouchableOpacity style={styles.botaoTentarNovamente} onPress={carregarDados}>
                <Text style={styles.botaoTentarNovamenteTexto}>Tentar Novamente</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              {abaAtiva === 'resumo' && renderResumo()}
              {abaAtiva === 'internamentos' && renderInternamentos()}
              {abaAtiva === 'pedidos' && renderPedidos()}
            </>
          )}
        </View>

        <View style={styles.footer}>
          <TouchableOpacity 
            style={styles.botao_voltar}
            onPress={() => navigation.navigate('Inicial')}
          >
            <Text style={styles.botao_voltar_text}>Voltar</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <StatusBar style="light" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1A2253'
  },
  navbar: {
    width: '100%',
    backgroundColor: '#b5f4e3ff',
    height: 70,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20
  },
  logo: {
    width: 80,
    height: 50,
    resizeMode: 'contain'
  },
  menuButton: {
    fontSize: 24,
    color: '#1A2253',
    fontWeight: 'bold',
    padding: 10
  },
  scroll: {
    flexGrow: 1,
    paddingBottom: 30,
    paddingHorizontal: 15
  },
  text: {
    color: 'white',
    fontSize: 44,
    fontWeight: '680',
    textAlign: 'center',
    padding: 25
  },

  // Info do paciente
  pacienteInfo: {
    backgroundColor: 'rgba(181, 244, 227, 0.1)',
    padding: 15,
    marginVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#b5f4e3ff',
    alignItems: 'center'
  },
  pacienteNome: {
    color: '#b5f4e3ff',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 5
  },
  pacienteEmail: {
    color: 'white',
    fontSize: 14
  },

  // Abas
  abasContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 25,
    padding: 5,
    marginVertical: 15
  },
  aba: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 20,
    alignItems: 'center'
  },
  abaAtiva: {
    backgroundColor: '#b5f4e3ff'
  },
  abaTexto: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 12,
    fontWeight: '600'
  },
  abaTextoAtivo: {
    color: '#1A2253'
  },

  // Conteúdo
  conteudoContainer: {
    minHeight: 200
  },

  // Loading e erro
  loadingContainer: {
    padding: 50,
    alignItems: 'center'
  },
  loadingText: {
    color: '#b5f4e3ff',
    fontSize: 16,
    marginTop: 15
  },
  erroContainer: {
    padding: 30,
    alignItems: 'center'
  },
  erroTexto: {
    color: '#ff6b6b',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20
  },
  botaoTentarNovamente: {
    backgroundColor: '#b5f4e3ff',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8
  },
  botaoTentarNovamenteTexto: {
    color: '#1A2253',
    fontSize: 14,
    fontWeight: '600'
  },

  semDadosContainer: {
    padding: 30,
    alignItems: 'center'
  },
  semDadosTexto: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 16,
    textAlign: 'center'
  },

  // Resumo
  resumoContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 10,
    padding: 20,
    marginBottom: 15
  },
  resumoTitulo: {
    color: '#b5f4e3ff',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20
  },
  resumoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    marginBottom: 20
  },
  resumoItem: {
    alignItems: 'center',
    minWidth: '45%',
    marginBottom: 15
  },
  resumoNumero: {
    color: '#b5f4e3ff',
    fontSize: 28,
    fontWeight: 'bold'
  },
  resumoLabel: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 5
  },
  internamentoAtualContainer: {
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    borderRadius: 8,
    padding: 15,
    borderLeftWidth: 4,
    borderLeftColor: '#3b82f6'
  },
  internamentoAtualTitulo: {
    color: '#3b82f6',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10
  },
  internamentoAtualTexto: {
    color: 'white',
    fontSize: 14,
    marginBottom: 5
  },
  internamentoAtualLabel: {
    fontWeight: 'bold'
  },

  // Histórico de internamentos
  historicoItem: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
    borderLeftWidth: 4,
    borderLeftColor: '#b5f4e3ff'
  },
  historicoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15
  },
  historicoTitulo: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold'
  },
  historicoStatus: {
    fontSize: 12,
    fontWeight: 'bold',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.1)'
  },
  historicoDetalhes: {
    marginBottom: 10
  },
  detalheRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8
  },
  detalheLabel: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 14,
    flex: 1
  },
  detalheValor: {
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
    flex: 1,
    textAlign: 'right'
  },
  observacoesContainer: {
    marginTop: 10,
    padding: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 8
  },
  observacoesLabel: {
    color: '#b5f4e3ff',
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 5
  },
  observacoesTexto: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 13,
    lineHeight: 18
  },
  eventosContainer: {
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)'
  },
  eventosLabel: {
    color: '#b5f4e3ff',
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 10
  },
  eventoItem: {
    marginBottom: 8,
    paddingLeft: 10
  },
  eventoData: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 12
  },
  eventoAcao: {
    color: 'white',
    fontSize: 13,
    fontWeight: '500'
  },
  eventoObservacoes: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 12,
    marginTop: 2
  },

  // Pedidos
  pedidoItem: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
    borderLeftWidth: 4,
    borderLeftColor: '#f59e0b'
  },
  pedidoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10
  },
  pedidoTitulo: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    flex: 1,
    marginRight: 10
  },
  pedidoStatus: {
    fontSize: 12,
    fontWeight: 'bold'
  },
  pedidoTipo: {
    color: '#b5f4e3ff',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8
  },
  pedidoDescricao: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12
  },
  pedidoFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  pedidoData: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 12
  },
  pedidoPrioridade: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 12,
    fontWeight: '600'
  },
  respostaContainer: {
    marginTop: 15,
    padding: 12,
    backgroundColor: 'rgba(74, 144, 226, 0.1)',
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#4A90E2'
  },
  respostaLabel: {
    color: '#4A90E2',
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 5
  },
  respostaTexto: {
    color: 'white',
    fontSize: 13,
    lineHeight: 18
  },

  // Footer
  footer: {
    width: '100%',
    backgroundColor: '#1A2253',
    height: 100,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20
  },
  botao_voltar: {
    backgroundColor: 'transparent',
    paddingVertical: 10,
    paddingHorizontal: 4
  },
  botao_voltar_text: {
    color: 'white',
    fontSize: 30,
    fontWeight: '600'
  }
});



