import React, { useState, useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View, Image, TouchableOpacity, Text, TextInput, ScrollView, ActivityIndicator } from 'react-native';
import { auth } from '../../firebase';
import { getCurrentPaciente } from '../services/PacienteAuthService';
import { verificarAcessoFuncionalidade, getDadosInternamento } from '../services/InternamentoService';
import { criarPedidoPaciente, getPedidosDoPaciente } from '../../medico/services/PedidosService';

export default function Pedidos({ navigation }) {
  const [verificandoAcesso, setVerificandoAcesso] = useState(true);
  const [acessoPermitido, setAcessoPermitido] = useState(false);
  const [mensagemRestricao, setMensagemRestricao] = useState('');
  const [pacienteLogado, setPacienteLogado] = useState(null);
  const [dadosInternamento, setDadosInternamento] = useState(null);

  // Estados para novo pedido
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [tipoPedido, setTipoPedido] = useState('outro');
  const [titulo, setTitulo] = useState('');
  const [descricao, setDescricao] = useState('');
  const [prioridade, setPrioridade] = useState('normal');
  const [enviando, setEnviando] = useState(false);

  // Estados para histórico
  const [pedidosHistorico, setPedidosHistorico] = useState([]);
  const [carregandoPedidos, setCarregandoPedidos] = useState(false);

  const tiposPedido = [
    { value: 'alimentacao', label: 'Alimentação' },
    { value: 'medicamento', label: 'Medicamento' },
    { value: 'conforto', label: 'Conforto' },
    { value: 'higiene', label: 'Higiene' },
    { value: 'visita', label: 'Visita' },
    { value: 'outro', label: 'Outro' }
  ];

  const prioridades = [
    { value: 'baixa', label: 'Baixa' },
    { value: 'normal', label: 'Normal' },
    { value: 'alta', label: 'Alta' },
    { value: 'urgente', label: 'Urgente' }
  ];

  useEffect(() => {
    verificarAcessoPedidos();
  }, []);

  useEffect(() => {
    if (acessoPermitido && pacienteLogado) {
      carregarPedidosHistorico();
    }
  }, [acessoPermitido, pacienteLogado]);

  const verificarAcessoPedidos = async () => {
    try {
      setVerificandoAcesso(true);
      
      const pacienteAtual = await getCurrentPaciente();
      
      if (!pacienteAtual.success) {
        setAcessoPermitido(false);
        setMensagemRestricao('Você precisa estar logado para acessar esta funcionalidade.');
        return;
      }

      setPacienteLogado(pacienteAtual.paciente);

      const acessoVerificacao = await verificarAcessoFuncionalidade(pacienteAtual.user.uid, 'pedidos');
      
      if (!acessoVerificacao.permitido) {
        setAcessoPermitido(false);
        setMensagemRestricao(acessoVerificacao.message || 'Esta funcionalidade está disponível apenas para pacientes internados.');
        return;
      }

      const dadosInternamentoResult = await getDadosInternamento(pacienteAtual.user.uid);
      
      if (dadosInternamentoResult.success) {
        setDadosInternamento(dadosInternamentoResult);
      }

      setAcessoPermitido(true);

    } catch (error) {
      console.error('Erro ao verificar acesso:', error);
      setAcessoPermitido(false);
      setMensagemRestricao('Erro ao verificar permissões. Tente novamente.');
    } finally {
      setVerificandoAcesso(false);
    }
  };

  const carregarPedidosHistorico = async () => {
    try {
      setCarregandoPedidos(true);
      const user = auth.currentUser;
      
      const resultado = await getPedidosDoPaciente(user.uid);
      
      if (resultado.success) {
        setPedidosHistorico(resultado.pedidos);
      } else {
        console.error('Erro ao carregar pedidos:', resultado.error);
        setPedidosHistorico([]);
      }
      
    } catch (error) {
      console.error('Erro inesperado ao carregar pedidos:', error);
      setPedidosHistorico([]);
    } finally {
      setCarregandoPedidos(false);
    }
  };

  const handleEnviarPedido = async () => {
    if (!titulo.trim() || !descricao.trim()) {
      alert('Por favor, preencha o título e a descrição do pedido.');
      return;
    }

    setEnviando(true);

    try {
      const user = auth.currentUser;
      
      const dadosPedido = {
        pacienteUid: user.uid,
        internamentoId: dadosInternamento?.consultaId,
        tipoPedido: tipoPedido,
        titulo: titulo.trim(),
        descricao: descricao.trim(),
        prioridade: prioridade,
        leitoAtual: dadosInternamento?.dadosInternamento?.leitoAtual,
        secaoAtual: dadosInternamento?.dadosInternamento?.secaoAtual,
        medicoResponsavel: dadosInternamento?.dadosInternamento?.medicoResponsavel,
        nomePaciente: pacienteLogado.nome || pacienteLogado.nomeCompleto,
        emailPaciente: pacienteLogado.email
      };

      console.log('Enviando pedido:', dadosPedido);
      
      const resultado = await criarPedidoPaciente(dadosPedido);
      
      if (resultado.success) {
        setTitulo('');
        setDescricao('');
        setTipoPedido('outro');
        setPrioridade('normal');
        setMostrarFormulario(false);
        
        await carregarPedidosHistorico();
        
        alert('Pedido enviado com sucesso! A equipe médica será notificada.');
      } else {
        alert('Erro ao enviar pedido: ' + resultado.error);
      }

    } catch (error) {
      console.error('Erro ao enviar pedido:', error);
      alert('Erro inesperado ao enviar pedido.');
    } finally {
      setEnviando(false);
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

  if (verificandoAcesso) {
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
        
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#b5f4e3ff" />
          <Text style={styles.loadingText}>Verificando permissões...</Text>
        </View>
        
        <StatusBar style="light" />
      </View>
    );
  }

  if (!acessoPermitido) {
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
          <Text style={styles.text}>Pedidos</Text>
          
          <View style={styles.acessoNegadoContainer}>
            <Text style={styles.acessoNegadoTitulo}>Acesso Restrito</Text>
            <Text style={styles.acessoNegadoTexto}>{mensagemRestricao}</Text>
            
            <TouchableOpacity 
              style={styles.botaoTentarNovamente}
              onPress={verificarAcessoPedidos}
            >
              <Text style={styles.botaoTentarNovamenteTexto}>Verificar Novamente</Text>
            </TouchableOpacity>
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
        <Text style={styles.text}>Pedidos</Text>

        {dadosInternamento && (
          <View style={styles.infoInternamento}>
            <Text style={styles.infoInternamentoTitulo}>Informações do Internamento</Text>
            <Text style={styles.infoInternamentoTexto}>
              Leito: {dadosInternamento.dadosInternamento?.leitoAtual || 'N/A'}
            </Text>
            <Text style={styles.infoInternamentoTexto}>
              Seção: {dadosInternamento.dadosInternamento?.secaoAtual || 'N/A'}
            </Text>
          </View>
        )}

        {/* Botão para novo pedido */}
        <View style={styles.acoesPrincipais}>
          <TouchableOpacity 
            style={styles.botaoNovoPedido}
            onPress={() => setMostrarFormulario(!mostrarFormulario)}
          >
            <Text style={styles.botaoNovoPedidoTexto}>
              {mostrarFormulario ? 'Cancelar Pedido' : 'Fazer Novo Pedido'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.botaoAtualizar}
            onPress={carregarPedidosHistorico}
            disabled={carregandoPedidos}
          >
            {carregandoPedidos ? (
              <ActivityIndicator size="small" color="#b5f4e3ff" />
            ) : (
              <Text style={styles.botaoAtualizarTexto}>Atualizar</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Formulário para novo pedido */}
        {mostrarFormulario && (
          <View style={styles.formularioContainer}>
            <Text style={styles.formularioTitulo}>Novo Pedido</Text>
            
            <Text style={styles.label}>Tipo do Pedido:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tiposContainer}>
              {tiposPedido.map((tipo) => (
                <TouchableOpacity
                  key={tipo.value}
                  style={[
                    styles.tipoItem,
                    tipoPedido === tipo.value && styles.tipoItemSelecionado
                  ]}
                  onPress={() => setTipoPedido(tipo.value)}
                >
                  <Text style={[
                    styles.tipoTexto,
                    tipoPedido === tipo.value && styles.tipoTextoSelecionado
                  ]}>
                    {tipo.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.label}>Título do Pedido:</Text>
            <TextInput
              style={styles.input}
              value={titulo}
              onChangeText={setTitulo}
              placeholder="Ex: Solicitar travesseiro extra"
              placeholderTextColor="#666"
              editable={!enviando}
            />

            <Text style={styles.label}>Descrição:</Text>
            <TextInput
              style={[styles.input, styles.inputMultiline]}
              value={descricao}
              onChangeText={setDescricao}
              placeholder="Descreva detalhadamente o que você precisa..."
              placeholderTextColor="#666"
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              editable={!enviando}
            />

            <Text style={styles.label}>Prioridade:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.prioridadesContainer}>
              {prioridades.map((prio) => (
                <TouchableOpacity
                  key={prio.value}
                  style={[
                    styles.prioridadeItem,
                    prioridade === prio.value && styles.prioridadeItemSelecionado,
                    { borderColor: getPrioridadeColor(prio.value) }
                  ]}
                  onPress={() => setPrioridade(prio.value)}
                >
                  <Text style={[
                    styles.prioridadeTexto,
                    prioridade === prio.value && { color: getPrioridadeColor(prio.value) }
                  ]}>
                    {prio.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <TouchableOpacity 
              style={[styles.botaoEnviar, enviando && styles.botaoDesabilitado]}
              onPress={handleEnviarPedido}
              disabled={enviando}
            >
              {enviando ? (
                <ActivityIndicator size="small" color="white" />
              ) : (
                <Text style={styles.botaoEnviarTexto}>Enviar Pedido</Text>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* Histórico de Pedidos */}
        <View style={styles.historicoContainer}>
          <Text style={styles.historicoTitulo}>Meus Pedidos</Text>
          
          {carregandoPedidos ? (
            <View style={styles.carregandoContainer}>
              <ActivityIndicator size="large" color="#b5f4e3ff" />
              <Text style={styles.carregandoTexto}>Carregando pedidos...</Text>
            </View>
          ) : pedidosHistorico.length === 0 ? (
            <View style={styles.semPedidosContainer}>
              <Text style={styles.semPedidosTexto}>
                Você ainda não fez nenhum pedido.{'\n'}
                Use o botão acima para fazer seu primeiro pedido!
              </Text>
            </View>
          ) : (
            pedidosHistorico.map((pedido) => (
              <View key={pedido.id} style={styles.pedidoItem}>
                <View style={styles.pedidoHeader}>
                  <Text style={styles.pedidoTitulo}>{pedido.titulo}</Text>
                  <View style={styles.pedidoStatus}>
                    <Text style={[
                      styles.statusText,
                      { color: getStatusColor(pedido.status) }
                    ]}>
                      {getStatusText(pedido.status)}
                    </Text>
                  </View>
                </View>

                <Text style={styles.pedidoTipo}>{tiposPedido.find(t => t.value === pedido.tipoPedido)?.label}</Text>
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
                  <Text style={[
                    styles.pedidoPrioridade,
                    { color: getPrioridadeColor(pedido.prioridade) }
                  ]}>
                    {prioridades.find(p => p.value === pedido.prioridade)?.label}
                  </Text>
                </View>

                {pedido.respostaTexto && (
                  <View style={styles.respostaContainer}>
                    <Text style={styles.respostaTitulo}>Resposta da Equipe:</Text>
                    <Text style={styles.respostaTexto}>{pedido.respostaTexto}</Text>
                  </View>
                )}
              </View>
            ))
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
  
  // Estilos de acesso
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  loadingText: {
    color: 'white',
    fontSize: 16,
    marginTop: 15
  },
  acessoNegadoContainer: {
    backgroundColor: 'rgba(235, 235, 243, 0.1)',
    padding: 20,
    marginVertical: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#ff6b6b'
  },
  acessoNegadoTitulo: {
    color: '#ff6b6b',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10
  },
  acessoNegadoTexto: {
    color: 'white',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20
  },
  botaoTentarNovamente: {
    backgroundColor: '#b5f4e3ff',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center'
  },
  botaoTentarNovamenteTexto: {
    color: '#1A2253',
    fontSize: 14,
    fontWeight: '600'
  },

  // Estilos de informação
  infoInternamento: {
    backgroundColor: 'rgba(181, 244, 227, 0.1)',
    padding: 15,
    marginVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#b5f4e3ff'
  },
  infoInternamentoTitulo: {
    color: '#b5f4e3ff',
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center'
  },
  infoInternamentoTexto: {
    color: 'white',
    fontSize: 12,
    marginBottom: 4,
    textAlign: 'center'
  },

  // Estilos de ações principais
  acoesPrincipais: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 15
  },
  botaoNovoPedido: {
    backgroundColor: '#b5f4e3ff',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    flex: 1,
    marginRight: 10
  },
  botaoNovoPedidoTexto: {
    color: '#1A2253',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center'
  },
  botaoAtualizar: {
    backgroundColor: 'rgba(181, 244, 227, 0.2)',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#b5f4e3ff'
  },
  botaoAtualizarTexto: {
    color: '#b5f4e3ff',
    fontSize: 14,
    fontWeight: '600'
  },

  // Estilos do formulário
  formularioContainer: {
    backgroundColor: 'rgba(235, 235, 243, 0.1)',
    padding: 20,
    marginVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#b5f4e3ff'
  },
  formularioTitulo: {
    color: '#b5f4e3ff',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20
  },
  label: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 10
  },
  input: {
    backgroundColor: '#b5f4e3ff',
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 5,
    color: 'black',
    fontSize: 14
  },
  inputMultiline: {
    minHeight: 80,
    textAlignVertical: 'top'
  },
  tiposContainer: {
    marginBottom: 10
  },
  tipoItem: {
    backgroundColor: 'rgba(181, 244, 227, 0.2)',
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 20,
    marginRight: 10,
    borderWidth: 1,
    borderColor: '#b5f4e3ff'
  },
  tipoItemSelecionado: {
    backgroundColor: '#b5f4e3ff'
  },
  tipoTexto: {
    color: '#b5f4e3ff',
    fontSize: 12,
    fontWeight: '600'
  },
  tipoTextoSelecionado: {
    color: '#1A2253'
  },
  prioridadesContainer: {
    marginBottom: 15
  },
  prioridadeItem: {
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 20,
    marginRight: 10,
    borderWidth: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.05)'
  },
  prioridadeItemSelecionado: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)'
  },
  prioridadeTexto: {
    fontSize: 12,
    fontWeight: '600',
    color: '#b5f4e3ff'
  },
  botaoEnviar: {
    backgroundColor: '#1A2253',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10
  },
  botaoEnviarTexto: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600'
  },
  botaoDesabilitado: {
    opacity: 0.6
  },

  // Estilos do histórico
  historicoContainer: {
    marginTop: 20
  },
  historicoTitulo: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center'
  },
  carregandoContainer: {
    padding: 30,
    alignItems: 'center'
  },
  carregandoTexto: {
    color: '#b5f4e3ff',
    fontSize: 14,
    marginTop: 10
  },
  semPedidosContainer: {
    padding: 30,
    alignItems: 'center'
  },
  semPedidosTexto: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20
  },

  // Estilos dos itens de pedido
  pedidoItem: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    padding: 15,
    marginBottom: 15,
    borderRadius: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#b5f4e3ff'
  },
  pedidoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8
  },
  pedidoTitulo: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    flex: 1,
    marginRight: 10
  },
  pedidoStatus: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.1)'
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600'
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
    fontSize: 12,
    fontWeight: 'bold'
  },
  respostaContainer: {
    marginTop: 15,
    padding: 12,
    backgroundColor: 'rgba(74, 144, 226, 0.1)',
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#4A90E2'
  },
  respostaTitulo: {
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

  // Estilos do footer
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