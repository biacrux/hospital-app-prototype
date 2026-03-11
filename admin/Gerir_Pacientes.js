import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  Alert,
  ScrollView,
  ActivityIndicator,
  Modal,
  FlatList
} from "react-native";
import { 
  listarTodosPacientes, 
  buscarPacientes, 
  atualizarStatusPaciente,
  obterHistoricoPaciente,
  obterEstatisticasPacientes,
  debugVerificarPacientes
} from "./services/AdminPacienteService";

export default function GerirPacientes({ navigation }) {
  const [loading, setLoading] = useState(true);
  const [pacientes, setPacientes] = useState([]);
  const [estatisticas, setEstatisticas] = useState(null);
  const [termoBusca, setTermoBusca] = useState("");
  const [filtroStatus, setFiltroStatus] = useState("todos");
  const [abaSelecionada, setAbaSelecionada] = useState("lista"); // lista, historico
  
  // Estados para histórico
  const [historicoVisible, setHistoricoVisible] = useState(false);
  const [pacienteSelecionado, setPacienteSelecionado] = useState(null);
  const [historicoPaciente, setHistoricoPaciente] = useState(null);
  const [loadingHistorico, setLoadingHistorico] = useState(false);

  useEffect(() => {
    carregarDados();
  }, []);

  useEffect(() => {
    if (termoBusca || filtroStatus !== "todos") {
      buscarPacientesFiltrados();
    } else {
      carregarPacientes();
    }
  }, [termoBusca, filtroStatus]);

  const carregarDados = async () => {
    await Promise.all([
      carregarPacientes(),
      carregarEstatisticas()
    ]);
  };

  const carregarPacientes = async () => {
    try {
      console.log("=== GERIR PACIENTES: INICIANDO CARREGAMENTO ===");
      setLoading(true);
      const result = await listarTodosPacientes();
      console.log("=== GERIR PACIENTES: RESULTADO DA BUSCA ===");
      console.log("Success:", result.success);
      console.log("Total encontrado:", result.pacientes ? result.pacientes.length : 0);
      
      if (result.success) {
        console.log("Definindo pacientes no estado...");
        setPacientes(result.pacientes);
        console.log("Estado atualizado com", result.pacientes.length, "pacientes");
      } else {
        console.error("Erro no resultado:", result.error);
        Alert.alert("Erro", result.error);
      }
    } catch (error) {
      console.error("Erro ao carregar pacientes:", error);
      Alert.alert("Erro", "Erro ao carregar lista de pacientes");
    } finally {
      setLoading(false);
      console.log("=== GERIR PACIENTES: CARREGAMENTO FINALIZADO ===");
    }
  };

  const carregarEstatisticas = async () => {
    try {
      const result = await obterEstatisticasPacientes();
      if (result.success) {
        setEstatisticas(result.estatisticas);
      }
    } catch (error) {
      console.error("Erro ao carregar estatísticas:", error);
    }
  };

  const buscarPacientesFiltrados = async () => {
    try {
      setLoading(true);
      const filtros = filtroStatus !== "todos" ? { status: filtroStatus } : {};
      const result = await buscarPacientes(termoBusca, filtros);
      if (result.success) {
        setPacientes(result.pacientes);
      } else {
        Alert.alert("Erro", result.error);
      }
    } catch (error) {
      console.error("Erro ao buscar pacientes:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (pacienteId, ativoAtual, nomePaciente) => {
    const novoStatus = !ativoAtual;
    const acao = novoStatus ? "ativar" : "desativar";

    Alert.alert(
      `Confirmar ${acao}`,
      `Tem certeza que deseja ${acao} o paciente "${nomePaciente}"?`,
      [
        { text: "Cancelar", style: "cancel" },
        { 
          text: "Confirmar", 
          onPress: async () => {
            try {
              const result = await atualizarStatusPaciente(pacienteId, novoStatus);
              if (result.success) {
                Alert.alert("Sucesso", result.message);
                await carregarDados();
              } else {
                Alert.alert("Erro", result.error);
              }
            } catch (error) {
              console.error("Erro ao alterar status:", error);
              Alert.alert("Erro", "Erro ao alterar status do paciente");
            }
          }
        }
      ]
    );
  };

  const executarDebug = async () => {
    try {
      console.log("Executando debug manual...");
      const resultado = await debugVerificarPacientes();
      
      let mensagem = "=== DEBUG DOS PACIENTES ===\n\n";
      mensagem += `Coleção 'pacientes': ${resultado.totalPacientes} documentos\n`;
      mensagem += `Coleção 'usuarios': ${resultado.totalUsuarios} documentos\n`;
      mensagem += `Usuários com tipo 'paciente': ${resultado.usuariosPacientes}\n\n`;
      mensagem += "Verifique o console para detalhes completos.";
      
      Alert.alert("Debug - Pacientes na Base", mensagem);
    } catch (error) {
      console.error("Erro no debug:", error);
      Alert.alert("Erro no Debug", "Erro ao executar debug: " + error.message);
    }
  };

  const abrirHistorico = async (paciente) => {
    try {
      setPacienteSelecionado(paciente);
      setLoadingHistorico(true);
      setHistoricoVisible(true);

      const result = await obterHistoricoPaciente(paciente.id);
      if (result.success) {
        setHistoricoPaciente(result);
      } else {
        Alert.alert("Erro", result.error);
      }
    } catch (error) {
      console.error("Erro ao carregar histórico:", error);
      Alert.alert("Erro", "Erro ao carregar histórico do paciente");
    } finally {
      setLoadingHistorico(false);
    }
  };

  const getStatusColor = (paciente) => {
    if (paciente.ativo === false) return "#6B7280"; // Cinza - Inativo
    if (paciente.estatisticas.statusAtual === "internado") return "#F59E0B"; // Amarelo - Internado
    return "#10B981"; // Verde - Ativo/Livre
  };

  const getStatusText = (paciente) => {
    if (paciente.ativo === false) return "Inativo";
    if (paciente.estatisticas.statusAtual === "internado") return "Internado";
    return "Ativo";
  };

  const renderPaciente = ({ item }) => (
    <View style={styles.pacienteCard}>
      <View style={styles.pacienteHeader}>
        <Text style={styles.pacienteNome}>{item.nome || "Nome não informado"}</Text>
        <View style={[
          styles.statusBadge, 
          { backgroundColor: getStatusColor(item) }
        ]}>
          <Text style={styles.statusText}>
            {getStatusText(item)}
          </Text>
        </View>
      </View>
      
      <Text style={styles.pacienteInfo}>Email: {item.email || "Não informado"}</Text>
      {item.numeroUtente && (
        <Text style={styles.pacienteInfo}>Nº Utente: {item.numeroUtente}</Text>
      )}
      <Text style={styles.pacienteInfo}>Telefone: {item.telefone || "Não informado"}</Text>
      
      <View style={styles.estatisticasPaciente}>
        <Text style={styles.estatisticaText}>
          Consultas: {item.estatisticas.totalConsultas}
        </Text>
        <Text style={styles.estatisticaText}>
          Internamentos: {item.estatisticas.internamentosFinalizados}
        </Text>
      </View>
      
      <View style={styles.pacienteActions}>
        <TouchableOpacity
          style={[styles.actionButton, styles.historicoButton]}
          onPress={() => abrirHistorico(item)}
        >
          <Text style={styles.actionButtonText}>Histórico</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.actionButton, styles.statusButton]}
          onPress={() => handleToggleStatus(item.id, item.ativo !== false, item.nome)}
        >
          <Text style={styles.actionButtonText}>
            {item.ativo !== false ? 'Desativar' : 'Ativar'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderHistoricoItem = ({ item }) => (
    <View style={styles.historicoCard}>
      <View style={styles.historicoHeader}>
        <Text style={styles.historicoData}>{item.dataFormatada} - {item.horaFormatada}</Text>
        <View style={[
          styles.statusBadge,
          { 
            backgroundColor: item.status === "internado" 
              ? "#F59E0B" 
              : item.status === "finalizado" 
              ? "#10B981" 
              : "#6B7280" 
          }
        ]}>
          <Text style={styles.statusText}>{item.status}</Text>
        </View>
      </View>
      
      <Text style={styles.historicoMedico}>Médico: {item.medicoNome}</Text>
      
      {item.servicoNecessario && (
        <Text style={styles.historicoServico}>Serviço: {item.servicoNecessario}</Text>
      )}
      
      {item.secaoAtual && item.leitoAtual && (
        <Text style={styles.historicoLeito}>
          Local: {item.secaoAtual} - {item.leitoAtual}
        </Text>
      )}
      
      {item.observacoes && (
        <Text style={styles.historicoObservacoes}>Obs: {item.observacoes}</Text>
      )}
    </View>
  );

  if (loading && pacientes.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#a7f3d0" />
        <Text style={styles.loadingText}>Carregando pacientes...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation?.navigate('MenuInitialAdmin')}>
          <Image
            source={require("../assets/logo.png")} 
            style={styles.logo}
          />
        </TouchableOpacity>
        <View style={styles.profileContainer}>
          <Image
            source={require("../assets/perfil.jpg")} 
            style={styles.profileImage}
          />
          <Text style={styles.profileName}>Admin</Text>
        </View>
      </View>

      {/* TÍTULO */}
      <View style={styles.titleContainer}>
        <Text style={styles.title}>Gerir Pacientes</Text>
      </View>

      {/* ESTATÍSTICAS */}
      {estatisticas && (
        <View style={styles.statsContainer}>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{estatisticas.totalPacientes}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{estatisticas.pacientesAtivos}</Text>
            <Text style={styles.statLabel}>Ativos</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{estatisticas.pacientesInternados}</Text>
            <Text style={styles.statLabel}>Internados</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{estatisticas.pacientesInativos}</Text>
            <Text style={styles.statLabel}>Inativos</Text>
          </View>
        </View>
      )}

      {/* BOTÃO DEBUG */}
      <View style={styles.debugContainer}>
        <TouchableOpacity
          style={styles.debugButton}
          onPress={executarDebug}
        >
          <Text style={styles.debugButtonText}>🔍 Debug - Verificar Base de Dados</Text>
        </TouchableOpacity>
      </View>

      {/* BUSCA E FILTROS */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar por nome, email ou nº utente..."
          placeholderTextColor="#666"
          value={termoBusca}
          onChangeText={setTermoBusca}
        />
        
        <View style={styles.filtrosContainer}>
          <TouchableOpacity
            style={[
              styles.filtroButton,
              filtroStatus === "todos" && styles.filtroAtivo
            ]}
            onPress={() => setFiltroStatus("todos")}
          >
            <Text style={[
              styles.filtroText,
              filtroStatus === "todos" && styles.filtroTextoAtivo
            ]}>Todos</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[
              styles.filtroButton,
              filtroStatus === "ativo" && styles.filtroAtivo
            ]}
            onPress={() => setFiltroStatus("ativo")}
          >
            <Text style={[
              styles.filtroText,
              filtroStatus === "ativo" && styles.filtroTextoAtivo
            ]}>Ativos</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[
              styles.filtroButton,
              filtroStatus === "internado" && styles.filtroAtivo
            ]}
            onPress={() => setFiltroStatus("internado")}
          >
            <Text style={[
              styles.filtroText,
              filtroStatus === "internado" && styles.filtroTextoAtivo
            ]}>Internados</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[
              styles.filtroButton,
              filtroStatus === "inativo" && styles.filtroAtivo
            ]}
            onPress={() => setFiltroStatus("inativo")}
          >
            <Text style={[
              styles.filtroText,
              filtroStatus === "inativo" && styles.filtroTextoAtivo
            ]}>Inativos</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* LISTA DE PACIENTES */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#a7f3d0" />
        </View>
      ) : pacientes.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>Nenhum paciente encontrado</Text>
          <Text style={styles.emptySubtext}>
            Tente ajustar os filtros ou termo de busca
          </Text>
        </View>
      ) : (
        <FlatList
          data={pacientes}
          renderItem={renderPaciente}
          keyExtractor={(item) => item.id}
          style={styles.pacientesList}
          contentContainerStyle={styles.pacientesListContent}
        />
      )}

      {/* BOTÃO VOLTAR */}
      <View style={styles.footerContainer}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation?.goBack()}
        >
          <Text style={styles.backButtonText}>← Voltar</Text>
        </TouchableOpacity>
      </View>

      {/* MODAL HISTÓRICO */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={historicoVisible}
        onRequestClose={() => setHistoricoVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                Histórico - {pacienteSelecionado?.nome}
              </Text>
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={() => setHistoricoVisible(false)}
              >
                <Text style={styles.modalCloseText}>×</Text>
              </TouchableOpacity>
            </View>

            {loadingHistorico ? (
              <View style={styles.modalLoadingContainer}>
                <ActivityIndicator size="large" color="#a7f3d0" />
                <Text style={styles.loadingText}>Carregando histórico...</Text>
              </View>
            ) : historicoPaciente ? (
              <ScrollView style={styles.modalContent}>
                {/* RESUMO */}
                <View style={styles.resumoContainer}>
                  <Text style={styles.resumoTitle}>Resumo</Text>
                  <View style={styles.resumoGrid}>
                    <View style={styles.resumoItem}>
                      <Text style={styles.resumoNumber}>
                        {historicoPaciente.resumo.totalConsultas}
                      </Text>
                      <Text style={styles.resumoLabel}>Total Consultas</Text>
                    </View>
                    <View style={styles.resumoItem}>
                      <Text style={styles.resumoNumber}>
                        {historicoPaciente.resumo.consultasFinalizadas}
                      </Text>
                      <Text style={styles.resumoLabel}>Finalizadas</Text>
                    </View>
                    <View style={styles.resumoItem}>
                      <Text style={styles.resumoNumber}>
                        {historicoPaciente.resumo.internamentosAtivos}
                      </Text>
                      <Text style={styles.resumoLabel}>Ativas</Text>
                    </View>
                  </View>
                </View>

                {/* HISTÓRICO DETALHADO */}
                <Text style={styles.historicoTitle}>Histórico Detalhado</Text>
                {historicoPaciente.historico.length === 0 ? (
                  <View style={styles.emptyHistorico}>
                    <Text style={styles.emptyHistoricoText}>
                      Nenhuma consulta registrada
                    </Text>
                  </View>
                ) : (
                  <FlatList
                    data={historicoPaciente.historico}
                    renderItem={renderHistoricoItem}
                    keyExtractor={(item) => item.id}
                    scrollEnabled={false}
                  />
                )}
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#1e2b59",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    color: "#a7f3d0",
    fontSize: 16,
    marginTop: 10,
  },
  header: {
    width: "100%",
    backgroundColor: "#a7f3d0",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  logo: {
    width: 80,
    height: 80,
  },
  profileContainer: {
    alignItems: "center",
  },
  profileImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#ccc",
  },
  profileName: {
    color: "#1e2b59",
    fontWeight: "600",
    fontSize: 13,
    marginTop: 4,
  },
  titleContainer: {
    backgroundColor: "#2f3a60",
    width: "100%",
    paddingVertical: 15,
    alignItems: "center",
  },
  title: {
    color: "#a7f3d0",
    fontSize: 20,
    fontWeight: "bold",
  },
  statsContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingVertical: 15,
    backgroundColor: "#2f3a60",
    marginHorizontal: 20,
    marginVertical: 10,
    borderRadius: 8,
  },
  statBox: {
    alignItems: "center",
    flex: 1,
  },
  statNumber: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "bold",
  },
  statLabel: {
    color: "#a7f3d0",
    fontSize: 12,
    marginTop: 4,
  },
  debugContainer: {
    paddingHorizontal: 20,
    marginBottom: 15,
  },
  debugButton: {
    backgroundColor: "#FF9800",
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  debugButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "bold",
  },
  searchContainer: {
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  searchInput: {
    backgroundColor: "#2f3a60",
    borderRadius: 8,
    padding: 12,
    color: "#fff",
    fontSize: 16,
    marginBottom: 10,
  },
  filtrosContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  filtroButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 4,
    marginHorizontal: 2,
    borderRadius: 6,
    backgroundColor: "#4A5568",
    alignItems: "center",
  },
  filtroAtivo: {
    backgroundColor: "#a7f3d0",
  },
  filtroText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },
  filtroTextoAtivo: {
    color: "#1e2b59",
  },
  pacientesList: {
    flex: 1,
  },
  pacientesListContent: {
    paddingHorizontal: 20,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 40,
  },
  emptyText: {
    color: "#a7f3d0",
    fontSize: 18,
    fontWeight: "600",
    textAlign: "center",
  },
  emptySubtext: {
    color: "#9CA3AF",
    fontSize: 14,
    textAlign: "center",
    marginTop: 10,
  },
  pacienteCard: {
    backgroundColor: "#2f3a60",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: "#a7f3d0",
  },
  pacienteHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  pacienteNome: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "700",
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },
  pacienteInfo: {
    color: "#E2E8F0",
    fontSize: 14,
    marginBottom: 4,
  },
  estatisticasPaciente: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 8,
  },
  estatisticaText: {
    color: "#a7f3d0",
    fontSize: 12,
  },
  pacienteActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8,
  },
  actionButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: "center",
  },
  historicoButton: {
    backgroundColor: "#3B82F6",
  },
  statusButton: {
    backgroundColor: "#6B7280",
  },
  actionButtonText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },
  footerContainer: {
    paddingHorizontal: 20,
    paddingVertical: 15,
    alignItems: "center",
  },
  backButton: {
    backgroundColor: "#4A5568",
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 25,
  },
  backButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContainer: {
    backgroundColor: "#2f3a60",
    borderRadius: 12,
    width: "95%",
    maxHeight: "80%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#4A5568",
  },
  modalTitle: {
    color: "#a7f3d0",
    fontSize: 18,
    fontWeight: "bold",
    flex: 1,
  },
  modalCloseButton: {
    paddingHorizontal: 10,
  },
  modalCloseText: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "bold",
  },
  modalLoadingContainer: {
    padding: 40,
    alignItems: "center",
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  resumoContainer: {
    marginBottom: 20,
  },
  resumoTitle: {
    color: "#a7f3d0",
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 10,
  },
  resumoGrid: {
    flexDirection: "row",
    justifyContent: "space-around",
  },
  resumoItem: {
    alignItems: "center",
    backgroundColor: "#1e2b59",
    padding: 10,
    borderRadius: 8,
    flex: 1,
    marginHorizontal: 2,
  },
  resumoNumber: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "bold",
  },
  resumoLabel: {
    color: "#a7f3d0",
    fontSize: 10,
    marginTop: 2,
  },
  historicoTitle: {
    color: "#a7f3d0",
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 10,
  },
  emptyHistorico: {
    padding: 20,
    alignItems: "center",
  },
  emptyHistoricoText: {
    color: "#9CA3AF",
    fontSize: 14,
  },
  historicoCard: {
    backgroundColor: "#1e2b59",
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  historicoHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  historicoData: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  historicoMedico: {
    color: "#E2E8F0",
    fontSize: 12,
    marginBottom: 4,
  },
  historicoServico: {
    color: "#a7f3d0",
    fontSize: 12,
    marginBottom: 4,
  },
  historicoLeito: {
    color: "#E2E8F0",
    fontSize: 12,
    marginBottom: 4,
  },
  historicoObservacoes: {
    color: "#9CA3AF",
    fontSize: 12,
    fontStyle: "italic",
  },
});