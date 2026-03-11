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
  listarLeitosPorSecao,
  atualizarLeito
} from "./services/AdminHospitalService";

export default function GerirLeitos({ navigation, route }) {
  const { secaoId, nomeSecao } = route.params;
  const [loading, setLoading] = useState(true);
  const [leitos, setLeitos] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [leitoSelecionado, setLeitoSelecionado] = useState(null);
  const [dadosLeito, setDadosLeito] = useState({
    nome: "",
    descricao: "",
    equipamentos: "",
    observacoes: "",
    ativo: true
  });

  useEffect(() => {
    carregarLeitos();
  }, []);

  const carregarLeitos = async () => {
    try {
      setLoading(true);
      const result = await listarLeitosPorSecao(secaoId);
      if (result.success) {
        setLeitos(result.leitos);
      } else {
        Alert.alert("Erro", result.error);
      }
    } catch (error) {
      console.error("Erro ao carregar leitos:", error);
      Alert.alert("Erro", "Erro ao carregar leitos");
    } finally {
      setLoading(false);
    }
  };

  const abrirModalEdicao = (leito) => {
    setLeitoSelecionado(leito);
    setDadosLeito({
      nome: leito.nome,
      descricao: leito.descricao || "",
      equipamentos: Array.isArray(leito.equipamentos) 
        ? leito.equipamentos.join(", ") 
        : leito.equipamentos || "",
      observacoes: leito.observacoes || "",
      ativo: leito.ativo !== false
    });
    setModalVisible(true);
  };

  const salvarLeito = async () => {
    if (!dadosLeito.nome.trim()) {
      Alert.alert("Erro", "Nome do leito é obrigatório");
      return;
    }

    try {
      const dadosAtualizacao = {
        ...dadosLeito,
        equipamentos: dadosLeito.equipamentos
          .split(",")
          .map(eq => eq.trim())
          .filter(eq => eq.length > 0)
      };

      const result = await atualizarLeito(leitoSelecionado.id, dadosAtualizacao);

      if (result.success) {
        Alert.alert("Sucesso", result.message);
        setModalVisible(false);
        await carregarLeitos();
      } else {
        Alert.alert("Erro", result.error);
      }
    } catch (error) {
      console.error("Erro ao salvar leito:", error);
      Alert.alert("Erro", "Erro ao salvar leito");
    }
  };

  const getStatusColor = (leito) => {
    if (leito.ocupado) return "#EF4444"; // Vermelho - Ocupado
    if (!leito.ativo) return "#6B7280"; // Cinza - Inativo
    return "#10B981"; // Verde - Disponível
  };

  const getStatusText = (leito) => {
    if (leito.ocupado) return "Ocupado";
    if (!leito.ativo) return "Inativo";
    return "Disponível";
  };

  const renderLeito = ({ item }) => (
    <View style={styles.leitoCard}>
      <View style={styles.leitoHeader}>
        <Text style={styles.leitoNome}>{item.nome}</Text>
        <View style={[
          styles.statusBadge, 
          { backgroundColor: getStatusColor(item) }
        ]}>
          <Text style={styles.statusText}>
            {getStatusText(item)}
          </Text>
        </View>
      </View>
      
      {item.descricao ? (
        <Text style={styles.leitoDescricao}>{item.descricao}</Text>
      ) : null}

      {item.ocupado && item.pacienteAtual && (
        <View style={styles.pacienteInfo}>
          <Text style={styles.pacienteLabel}>Paciente:</Text>
          <Text style={styles.pacienteNome}>{item.pacienteAtual.nome}</Text>
          <Text style={styles.pacienteData}>
            Internado em: {new Date(item.pacienteAtual.dataInternamento?.seconds * 1000).toLocaleDateString()}
          </Text>
        </View>
      )}

      {item.equipamentos && item.equipamentos.length > 0 && (
        <View style={styles.equipamentosContainer}>
          <Text style={styles.equipamentosLabel}>Equipamentos:</Text>
          <Text style={styles.equipamentosText}>
            {Array.isArray(item.equipamentos) 
              ? item.equipamentos.join(", ") 
              : item.equipamentos}
          </Text>
        </View>
      )}

      {item.observacoes && (
        <Text style={styles.observacoes}>{item.observacoes}</Text>
      )}
      
      <View style={styles.leitoActions}>
        <TouchableOpacity
          style={[styles.actionButton, styles.editButton]}
          onPress={() => abrirModalEdicao(item)}
        >
          <Text style={styles.actionButtonText}>Editar</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#a7f3d0" />
        <Text style={styles.loadingText}>Carregando leitos...</Text>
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
        <Text style={styles.title}>Gerir Leitos</Text>
        <Text style={styles.subtitle}>{nomeSecao}</Text>
      </View>

      {/* ESTATÍSTICAS RÁPIDAS */}
      <View style={styles.statsContainer}>
        <View style={styles.statBox}>
          <Text style={styles.statNumber}>{leitos.length}</Text>
          <Text style={styles.statLabel}>Total</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statNumber}>{leitos.filter(l => l.ocupado).length}</Text>
          <Text style={styles.statLabel}>Ocupados</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statNumber}>{leitos.filter(l => !l.ocupado && l.ativo).length}</Text>
          <Text style={styles.statLabel}>Disponíveis</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statNumber}>{leitos.filter(l => !l.ativo).length}</Text>
          <Text style={styles.statLabel}>Inativos</Text>
        </View>
      </View>

      {/* LISTA DE LEITOS */}
      {leitos.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>Nenhum leito encontrado</Text>
          <Text style={styles.emptySubtext}>
            Os leitos são criados automaticamente ao criar uma seção
          </Text>
        </View>
      ) : (
        <FlatList
          data={leitos}
          renderItem={renderLeito}
          keyExtractor={(item) => item.id}
          style={styles.leitosList}
          contentContainerStyle={styles.leitosListContent}
        />
      )}

      {/* BOTÃO VOLTAR */}
      <View style={styles.footerContainer}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation?.goBack()}
        >
          <Text style={styles.backButtonText}>← Voltar às Seções</Text>
        </TouchableOpacity>
      </View>

      {/* MODAL EDITAR LEITO */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>Editar Leito</Text>

            <TextInput
              style={styles.modalInput}
              placeholder="Nome do Leito"
              placeholderTextColor="#666"
              value={dadosLeito.nome}
              onChangeText={(text) => setDadosLeito(prev => ({ ...prev, nome: text }))}
            />

            <TextInput
              style={[styles.modalInput, styles.textArea]}
              placeholder="Descrição (opcional)"
              placeholderTextColor="#666"
              value={dadosLeito.descricao}
              onChangeText={(text) => setDadosLeito(prev => ({ ...prev, descricao: text }))}
              multiline={true}
              numberOfLines={2}
            />

            <TextInput
              style={styles.modalInput}
              placeholder="Equipamentos (separados por vírgula)"
              placeholderTextColor="#666"
              value={dadosLeito.equipamentos}
              onChangeText={(text) => setDadosLeito(prev => ({ ...prev, equipamentos: text }))}
            />

            <TextInput
              style={[styles.modalInput, styles.textArea]}
              placeholder="Observações (opcional)"
              placeholderTextColor="#666"
              value={dadosLeito.observacoes}
              onChangeText={(text) => setDadosLeito(prev => ({ ...prev, observacoes: text }))}
              multiline={true}
              numberOfLines={3}
            />

            <View style={styles.switchContainer}>
              <Text style={styles.switchLabel}>Leito Ativo:</Text>
              <TouchableOpacity
                style={[
                  styles.switch, 
                  { backgroundColor: dadosLeito.ativo ? '#10B981' : '#6B7280' }
                ]}
                onPress={() => setDadosLeito(prev => ({ ...prev, ativo: !prev.ativo }))}
              >
                <Text style={styles.switchText}>
                  {dadosLeito.ativo ? 'Sim' : 'Não'}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalSaveButton}
                onPress={salvarLeito}
              >
                <Text style={styles.modalSaveText}>Salvar</Text>
              </TouchableOpacity>
            </View>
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
    backgroundColor: "#1e2b59",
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
  subtitle: {
    color: "#fff",
    fontSize: 16,
    marginTop: 4,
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
  leitosList: {
    flex: 1,
  },
  leitosListContent: {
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
  leitoCard: {
    backgroundColor: "#2f3a60",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: "#a7f3d0",
  },
  leitoHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  leitoNome: {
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
  leitoDescricao: {
    color: "#E2E8F0",
    fontSize: 14,
    marginBottom: 8,
  },
  pacienteInfo: {
    backgroundColor: "#1e2b59",
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  pacienteLabel: {
    color: "#a7f3d0",
    fontSize: 12,
    fontWeight: "600",
  },
  pacienteNome: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    marginTop: 2,
  },
  pacienteData: {
    color: "#E2E8F0",
    fontSize: 12,
    marginTop: 2,
  },
  equipamentosContainer: {
    marginBottom: 8,
  },
  equipamentosLabel: {
    color: "#a7f3d0",
    fontSize: 12,
    fontWeight: "600",
  },
  equipamentosText: {
    color: "#E2E8F0",
    fontSize: 14,
    marginTop: 2,
  },
  observacoes: {
    color: "#E2E8F0",
    fontSize: 14,
    fontStyle: "italic",
    marginBottom: 8,
  },
  leitoActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
  },
  actionButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: "center",
  },
  editButton: {
    backgroundColor: "#3B82F6",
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
    padding: 20,
    width: "90%",
    maxWidth: 400,
  },
  modalTitle: {
    color: "#a7f3d0",
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 20,
  },
  modalInput: {
    backgroundColor: "#1e2b59",
    borderRadius: 8,
    padding: 12,
    color: "#fff",
    fontSize: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#4A5568",
  },
  textArea: {
    height: 60,
    textAlignVertical: "top",
  },
  switchContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  switchLabel: {
    color: "#a7f3d0",
    fontSize: 16,
  },
  switch: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
  },
  switchText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  modalButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 20,
  },
  modalCancelButton: {
    backgroundColor: "#4A5568",
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    flex: 0.45,
    alignItems: "center",
  },
  modalCancelText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  modalSaveButton: {
    backgroundColor: "#10B981",
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    flex: 0.45,
    alignItems: "center",
  },
  modalSaveText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});
