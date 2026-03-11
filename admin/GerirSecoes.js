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
  listarSecoes, 
  criarSecao, 
  atualizarSecao, 
  deletarSecao,
  listarLeitosPorSecao
} from "./services/AdminHospitalService";

export default function GerirSecoes({ navigation }) {
  const [loading, setLoading] = useState(true);
  const [secoes, setSecoes] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editandoSecao, setEditandoSecao] = useState(null);
  const [novaSecao, setNovaSecao] = useState({
    nome: "",
    descricao: "",
    capacidadeLeitos: 20
  });

  useEffect(() => {
    carregarSecoes();
  }, []);

  const carregarSecoes = async () => {
    try {
      setLoading(true);
      const result = await listarSecoes();
      if (result.success) {
        setSecoes(result.secoes);
      } else {
        Alert.alert("Erro", result.error);
      }
    } catch (error) {
      console.error("Erro ao carregar seções:", error);
      Alert.alert("Erro", "Erro ao carregar seções");
    } finally {
      setLoading(false);
    }
  };

  const abrirModalCriacao = () => {
    setEditandoSecao(null);
    setNovaSecao({
      nome: "",
      descricao: "",
      capacidadeLeitos: 20
    });
    setModalVisible(true);
  };

  const abrirModalEdicao = (secao) => {
    setEditandoSecao(secao);
    setNovaSecao({
      nome: secao.nome,
      descricao: secao.descricao || "",
      capacidadeLeitos: secao.capacidadeLeitos
    });
    setModalVisible(true);
  };

  const salvarSecao = async () => {
    if (!novaSecao.nome.trim()) {
      Alert.alert("Erro", "Nome da seção é obrigatório");
      return;
    }

    try {
      let result;
      if (editandoSecao) {
        result = await atualizarSecao(editandoSecao.id, novaSecao);
      } else {
        result = await criarSecao(novaSecao);
      }

      if (result.success) {
        Alert.alert("Sucesso", result.message);
        setModalVisible(false);
        await carregarSecoes();
      } else {
        Alert.alert("Erro", result.error);
      }
    } catch (error) {
      console.error("Erro ao salvar seção:", error);
      Alert.alert("Erro", "Erro ao salvar seção");
    }
  };

  const confirmarDelecao = (secao) => {
    Alert.alert(
      "Confirmar Deleção",
      `Tem certeza que deseja deletar a seção "${secao.nome}"?\n\nEsta ação não pode ser desfeita e todos os leitos da seção serão removidos.`,
      [
        { text: "Cancelar", style: "cancel" },
        { 
          text: "Deletar", 
          style: "destructive",
          onPress: () => deletarSecaoConfirmado(secao.id) 
        }
      ]
    );
  };

  const deletarSecaoConfirmado = async (secaoId) => {
    try {
      const result = await deletarSecao(secaoId);
      if (result.success) {
        Alert.alert("Sucesso", result.message);
        await carregarSecoes();
      } else {
        Alert.alert("Erro", result.error);
      }
    } catch (error) {
      console.error("Erro ao deletar seção:", error);
      Alert.alert("Erro", "Erro ao deletar seção");
    }
  };

  const navegarParaLeitos = (secao) => {
    navigation?.navigate('GerirLeitos', { 
      secaoId: secao.id, 
      nomeSecao: secao.nome 
    });
  };

  const renderSecao = ({ item }) => (
    <View style={styles.secaoCard}>
      <View style={styles.secaoHeader}>
        <Text style={styles.secaoNome}>{item.nome}</Text>
        <View style={[
          styles.statusBadge, 
          { backgroundColor: item.ativa ? '#10B981' : '#EF4444' }
        ]}>
          <Text style={styles.statusText}>
            {item.ativa ? 'Ativa' : 'Inativa'}
          </Text>
        </View>
      </View>
      
      {item.descricao ? (
        <Text style={styles.secaoDescricao}>{item.descricao}</Text>
      ) : null}
      
      <Text style={styles.secaoInfo}>
        Capacidade: {item.capacidadeLeitos} leitos
      </Text>
      
      <View style={styles.secaoActions}>
        <TouchableOpacity
          style={[styles.actionButton, styles.editButton]}
          onPress={() => abrirModalEdicao(item)}
        >
          <Text style={styles.actionButtonText}>Editar</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.actionButton, styles.leitosButton]}
          onPress={() => navegarParaLeitos(item)}
        >
          <Text style={styles.actionButtonText}>Gerir Leitos</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.actionButton, styles.deleteButton]}
          onPress={() => confirmarDelecao(item)}
        >
          <Text style={styles.actionButtonText}>Deletar</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#a7f3d0" />
        <Text style={styles.loadingText}>Carregando seções...</Text>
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
        <Text style={styles.title}>Gerir Seções do Hospital</Text>
      </View>

      {/* BOTÃO NOVA SEÇÃO */}
      <View style={styles.actionButtonsContainer}>
        <TouchableOpacity 
          style={styles.addButton}
          onPress={abrirModalCriacao}
        >
          <Text style={styles.addButtonText}>+ Nova Seção</Text>
        </TouchableOpacity>
      </View>

      {/* LISTA DE SEÇÕES */}
      {secoes.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>Nenhuma seção cadastrada</Text>
          <Text style={styles.emptySubtext}>
            Clique em "Nova Seção" para começar
          </Text>
        </View>
      ) : (
        <FlatList
          data={secoes}
          renderItem={renderSecao}
          keyExtractor={(item) => item.id}
          style={styles.secoesList}
          contentContainerStyle={styles.secoesListContent}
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

      {/* MODAL CRIAR/EDITAR SEÇÃO */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>
              {editandoSecao ? 'Editar Seção' : 'Nova Seção'}
            </Text>

            <TextInput
              style={styles.modalInput}
              placeholder="Nome da Seção"
              placeholderTextColor="#666"
              value={novaSecao.nome}
              onChangeText={(text) => setNovaSecao(prev => ({ ...prev, nome: text }))}
            />

            <TextInput
              style={[styles.modalInput, styles.textArea]}
              placeholder="Descrição (opcional)"
              placeholderTextColor="#666"
              value={novaSecao.descricao}
              onChangeText={(text) => setNovaSecao(prev => ({ ...prev, descricao: text }))}
              multiline={true}
              numberOfLines={3}
            />

            <Text style={styles.inputLabel}>Capacidade de Leitos</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="20"
              placeholderTextColor="#666"
              value={novaSecao.capacidadeLeitos?.toString()}
              onChangeText={(text) => setNovaSecao(prev => ({ 
                ...prev, 
                capacidadeLeitos: parseInt(text) || 20 
              }))}
              keyboardType="numeric"
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalSaveButton}
                onPress={salvarSecao}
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
  actionButtonsContainer: {
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  addButton: {
    backgroundColor: "#10B981",
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 4,
  },
  addButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  secoesList: {
    flex: 1,
  },
  secoesListContent: {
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
  secaoCard: {
    backgroundColor: "#2f3a60",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: "#a7f3d0",
  },
  secaoHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  secaoNome: {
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
  secaoDescricao: {
    color: "#E2E8F0",
    fontSize: 14,
    marginBottom: 8,
  },
  secaoInfo: {
    color: "#a7f3d0",
    fontSize: 14,
    marginBottom: 12,
  },
  secaoActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 8,
  },
  actionButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    minWidth: 70,
    alignItems: "center",
    flex: 1,
    marginHorizontal: 2,
  },
  editButton: {
    backgroundColor: "#3B82F6",
  },
  leitosButton: {
    backgroundColor: "#8B5CF6",
  },
  deleteButton: {
    backgroundColor: "#EF4444",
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
    height: 80,
    textAlignVertical: "top",
  },
  inputLabel: {
    color: "#a7f3d0",
    fontSize: 14,
    marginBottom: 8,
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
