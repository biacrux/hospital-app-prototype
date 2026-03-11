import React, { useState, useEffect } from "react";
import { 
  View, 
  Text, 
  Image, 
  TouchableOpacity, 
  StyleSheet, 
  ScrollView, 
  Alert,
  ActivityIndicator,
  FlatList
} from "react-native";
import { listarMedicos, atualizarStatusMedico } from "./services/AdminMedicoService";

export default function Gerir_medicos({ navigation }){
  const [medicos, setMedicos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [atualizandoStatus, setAtualizandoStatus] = useState(null);

  const carregarMedicos = async () => {
    try {
      setLoading(true);
      const resultado = await listarMedicos();

      if (resultado.success) {
        setMedicos(resultado.medicos);
      } else {
        Alert.alert('Erro', resultado.error);
      }
    } catch (error) {
      console.error('Erro ao carregar médicos:', error);
      Alert.alert('Erro', 'Erro ao carregar lista de médicos');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (medicoId, ativoAtual) => {
    setAtualizandoStatus(medicoId);
    
    try {
      const resultado = await atualizarStatusMedico(medicoId, !ativoAtual);
      
      if (resultado.success) {
        // Recarregar lista
        await carregarMedicos();
        Alert.alert('Sucesso', resultado.message);
      } else {
        Alert.alert('Erro', resultado.error);
      }
    } catch (error) {
      console.error('Erro ao alterar status:', error);
      Alert.alert('Erro', 'Erro ao alterar status do médico');
    } finally {
      setAtualizandoStatus(null);
    }
  };

  const renderMedico = ({ item }) => (
    <View style={styles.medicoCard}>
      <View style={styles.medicoHeader}>
        <Text style={styles.medicoNome}>Dr(a). {item.nome}</Text>
        <View style={[
          styles.statusBadge, 
          { backgroundColor: item.ativo ? '#10B981' : '#EF4444' }
        ]}>
          <Text style={styles.statusText}>
            {item.ativo ? 'Ativo' : 'Inativo'}
          </Text>
        </View>
      </View>
      
      <Text style={styles.medicoInfo}>Email: {item.email}</Text>
      <Text style={styles.medicoInfo}>Especialização: {item.especializacao}</Text>
      {item.servico && <Text style={styles.medicoInfo}>Serviço: {item.servico}</Text>}
      {item.telefone && <Text style={styles.medicoInfo}>Telefone: {item.telefone}</Text>}
      
      <View style={styles.medicoActions}>
        <TouchableOpacity
          style={[styles.actionButton, styles.statusButton]}
          onPress={() => handleToggleStatus(item.id, item.ativo)}
          disabled={atualizandoStatus === item.id}
        >
          {atualizandoStatus === item.id ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.actionButtonText}>
              {item.ativo ? 'Desativar' : 'Ativar'}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );

  useEffect(() => {
    carregarMedicos();
  }, []);

  return (
    <View style={styles.container}>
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

      <Text style={styles.title}>Gerir Médicos</Text>

      <View style={styles.actionButtonsContainer}>
        <TouchableOpacity 
          style={[styles.button, styles.addButton]}
          onPress={() => navigation?.navigate('AdicionarMedico')}
        >
          <Text style={styles.buttonText}>+ Adicionar Médico</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.button, styles.refreshButton]}
          onPress={carregarMedicos}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#1e2b59" />
          ) : (
            <Text style={styles.buttonTextDark}>Atualizar Lista</Text>
          )}
        </TouchableOpacity>
      </View>

      {loading && medicos.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#a7f3d0" />
          <Text style={styles.loadingText}>Carregando médicos...</Text>
        </View>
      ) : medicos.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>Nenhum médico cadastrado</Text>
          <Text style={styles.emptySubtext}>
            Clique em "Adicionar Médico" para começar
          </Text>
        </View>
      ) : (
        <FlatList
          data={medicos}
          renderItem={renderMedico}
          keyExtractor={(item) => item.id}
          style={styles.medicosList}
          contentContainerStyle={styles.medicosListContent}
        />
      )}
      
      <View style={styles.footerContainer}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation?.goBack()}
        >
          <Text style={styles.backButtonText}>← Voltar</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#1e2b59",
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
    borderRadius: 50,
    backgroundColor: "#ccc",
  },
  profileName: {
    color: "#1e2b59",
    fontWeight: "600",
    fontSize: 13,
    marginTop: 4,
  },
  title: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "700",
    textAlign: "center",
    marginVertical: 20,
  },
  actionButtonsContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  button: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 25,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 4,
    flex: 0.45,
  },
  addButton: {
    backgroundColor: "#10B981",
  },
  refreshButton: {
    backgroundColor: "#a7f3d0",
  },
  buttonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700",
  },
  buttonTextDark: {
    color: "#1e2b59",
    fontSize: 14,
    fontWeight: "700",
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
  medicosList: {
    flex: 1,
  },
  medicosListContent: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  medicoCard: {
    backgroundColor: "#2D3748",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: "#a7f3d0",
  },
  medicoHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  medicoNome: {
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
  medicoInfo: {
    color: "#E2E8F0",
    fontSize: 14,
    marginBottom: 4,
  },
  medicoActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 12,
  },
  actionButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    minWidth: 80,
    alignItems: "center",
  },
  statusButton: {
    backgroundColor: "#4A5568",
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
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 4,
  },
  backButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});