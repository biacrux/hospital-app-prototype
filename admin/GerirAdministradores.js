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
  FlatList,
} from "react-native";
import {
  criarAdminSecundario,
  listarTodosAdministradores,
  deletarAdminSecundario,
  getCurrentAdmin
} from "./services/AdminAuthService";

export default function GerirAdministradores({ navigation }) {
  const [adminAtual, setAdminAtual] = useState(null);
  const [loading, setLoading] = useState(false);
  const [criandoAdmin, setCriandoAdmin] = useState(false);
  const [administradores, setAdministradores] = useState([]);
  const [superadmin, setSuperadmin] = useState(null);

  // Estados do formulário
  const [novoAdminEmail, setNovoAdminEmail] = useState('');
  const [novoAdminNome, setNovoAdminNome] = useState('');

  useEffect(() => {
    verificarPermissaoESuperadmin();
  }, []);

  const verificarPermissaoESuperadmin = async () => {
    try {
      const result = await getCurrentAdmin();
      
      if (result.success && result.isSuperAdmin) {
        setAdminAtual(result.admin);
        await carregarAdministradores();
      } else {
        Alert.alert(
          'Acesso Negado',
          'Apenas o administrador principal pode gerir administradores.',
          [{ text: 'Voltar', onPress: () => navigation?.goBack() }]
        );
      }
    } catch (error) {
      console.error('Erro ao verificar permissão:', error);
      Alert.alert('Erro', 'Erro ao verificar permissões');
    }
  };

  const carregarAdministradores = async () => {
    if (!adminAtual?.uid) return;

    setLoading(true);
    try {
      const result = await listarTodosAdministradores(adminAtual.uid);
      
      if (result.success) {
        setSuperadmin(result.superadmin);
        setAdministradores(result.adminsSecundarios);
      } else {
        Alert.alert('Erro', result.error);
      }
    } catch (error) {
      console.error('Erro ao carregar administradores:', error);
      Alert.alert('Erro', 'Erro ao carregar administradores');
    } finally {
      setLoading(false);
    }
  };

  const handleCriarAdmin = async () => {
    if (criandoAdmin) return;

    // Validações
    if (!novoAdminEmail.trim()) {
      Alert.alert('Erro', 'Email é obrigatório');
      return;
    }

    if (!novoAdminEmail.includes('@')) {
      Alert.alert('Erro', 'Email deve ser válido');
      return;
    }

    if (!novoAdminNome.trim()) {
      Alert.alert('Erro', 'Nome é obrigatório');
      return;
    }

    setCriandoAdmin(true);

    try {
      const result = await criarAdminSecundario(
        novoAdminEmail.trim(),
        novoAdminNome.trim(),
        adminAtual.uid
      );

      if (result.success) {
        Alert.alert(
          'Admin Criado!',
          `Administrador criado com sucesso!\n\nNome: ${result.admin.nome}\nEmail: ${result.admin.email}\nSenha Temporária: ${result.admin.senhaTemporaria}\n\nO administrador deve trocar a senha no primeiro login.`,
          [
            {
              text: 'OK',
              onPress: () => {
                setNovoAdminEmail('');
                setNovoAdminNome('');
                carregarAdministradores();
              }
            }
          ]
        );
      } else {
        Alert.alert('Erro', result.error);
      }
    } catch (error) {
      console.error('Erro ao criar admin:', error);
      Alert.alert('Erro', 'Erro inesperado ao criar administrador');
    } finally {
      setCriandoAdmin(false);
    }
  };

  const handleDeletarAdmin = (adminId, nomeAdmin) => {
    Alert.alert(
      'Confirmar Remoção',
      `Tem certeza que deseja remover o administrador "${nomeAdmin}"?\n\nEsta ação não pode ser desfeita.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Remover',
          style: 'destructive',
          onPress: () => confirmarDeletarAdmin(adminId)
        }
      ]
    );
  };

  const confirmarDeletarAdmin = async (adminId) => {
    try {
      setLoading(true);
      const result = await deletarAdminSecundario(adminId, adminAtual.uid);

      if (result.success) {
        Alert.alert('Sucesso', result.message);
        await carregarAdministradores();
      } else {
        Alert.alert('Erro', result.error);
      }
    } catch (error) {
      console.error('Erro ao deletar admin:', error);
      Alert.alert('Erro', 'Erro ao remover administrador');
    } finally {
      setLoading(false);
    }
  };

  const renderAdmin = ({ item }) => (
    <View style={styles.adminCard}>
      <View style={styles.adminInfo}>
        <Text style={styles.adminNome}>{item.nome}</Text>
        <Text style={styles.adminEmail}>{item.email}</Text>
        <Text style={styles.adminData}>
          Criado em: {new Date(item.criadoEm.seconds * 1000).toLocaleDateString('pt-BR')}
        </Text>
        {item.ultimoLogin && (
          <Text style={styles.adminData}>
            Último login: {new Date(item.ultimoLogin.seconds * 1000).toLocaleDateString('pt-BR')}
          </Text>
        )}
      </View>
      <View style={styles.adminActions}>
        <View style={styles.adminStatus}>
          <Text style={[styles.statusText, { color: item.ativo ? '#10B981' : '#EF4444' }]}>
            {item.ativo ? 'Ativo' : 'Inativo'}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => handleDeletarAdmin(item.id, item.nome)}
        >
          <Text style={styles.deleteButtonText}>Remover</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  if (!adminAtual) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#23395B" />
        <Text style={styles.loadingText}>Verificando permissões...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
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
            style={styles.profilePic}
          />
          <Text style={styles.username}>{adminAtual.nome}</Text>
          <Text style={styles.userLevel}>Superadmin</Text>
        </View>
      </View>

      {/* TÍTULO */}
      <View style={styles.titleContainer}>
        <Text style={styles.title}>Gerir Administradores</Text>
      </View>

      {/* SUPERADMIN INFO */}
      {superadmin && (
        <View style={styles.superadminContainer}>
          <Text style={styles.sectionTitle}>Administrador Principal</Text>
          <View style={styles.superadminCard}>
            <Text style={styles.superadminNome}>{superadmin.nome}</Text>
            <Text style={styles.superadminEmail}>{superadmin.email}</Text>
            <Text style={styles.superadminLevel}>Nível: Superadmin</Text>
          </View>
        </View>
      )}

      {/* CRIAR NOVO ADMIN */}
      <View style={styles.createSection}>
        <Text style={styles.sectionTitle}>Criar Novo Administrador</Text>
        
        <View style={styles.form}>
          <TextInput
            style={styles.input}
            placeholder="Nome do Administrador"
            placeholderTextColor="#666"
            value={novoAdminNome}
            onChangeText={setNovoAdminNome}
            editable={!criandoAdmin}
          />

          <TextInput
            style={styles.input}
            placeholder="Email do Administrador"
            placeholderTextColor="#666"
            keyboardType="email-address"
            autoCapitalize="none"
            value={novoAdminEmail}
            onChangeText={setNovoAdminEmail}
            editable={!criandoAdmin}
          />

          <TouchableOpacity
            style={[styles.createButton, criandoAdmin && styles.createButtonDisabled]}
            onPress={handleCriarAdmin}
            disabled={criandoAdmin}
          >
            {criandoAdmin ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.createButtonText}>Criar Administrador</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* LISTA DE ADMINS SECUNDÁRIOS */}
      <View style={styles.listSection}>
        <Text style={styles.sectionTitle}>
          Administradores Secundários ({administradores.length})
        </Text>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#23395B" />
            <Text style={styles.loadingText}>Carregando administradores...</Text>
          </View>
        ) : administradores.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>Nenhum administrador secundário cadastrado</Text>
          </View>
        ) : (
          <FlatList
            data={administradores}
            renderItem={renderAdmin}
            keyExtractor={(item) => item.id}
            style={styles.adminsList}
          />
        )}
      </View>
      
      <View style={styles.footerContainer}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation?.goBack()}
        >
          <Text style={styles.backButtonText}>← Voltar</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#bfc1c8",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#bfc1c8",
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: "#23395B",
  },
  header: {
    backgroundColor: "#a4f1ea",
    width: "100%",
    height: 90,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingTop: 10,
  },
  logo: {
    width: 70,
    height: 70,
    resizeMode: "contain",
  },
  profileContainer: {
    alignItems: "center",
  },
  profilePic: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginBottom: 3,
  },
  username: {
    fontSize: 12,
    color: "#000",
    fontWeight: "600",
  },
  userLevel: {
    fontSize: 10,
    color: "#23395B",
    fontWeight: "bold",
  },
  titleContainer: {
    backgroundColor: "#2f3a60",
    width: "100%",
    paddingVertical: 15,
    alignItems: "center",
  },
  title: {
    color: "#a4f1ea",
    fontSize: 20,
    fontWeight: "bold",
  },
  superadminContainer: {
    margin: 20,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#23395B",
    marginBottom: 10,
  },
  superadminCard: {
    backgroundColor: "#e3f2fd",
    padding: 15,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: "#2196F3",
  },
  superadminNome: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#1565C0",
  },
  superadminEmail: {
    fontSize: 14,
    color: "#1976D2",
    marginTop: 4,
  },
  superadminLevel: {
    fontSize: 12,
    color: "#1976D2",
    marginTop: 4,
    fontWeight: "600",
  },
  createSection: {
    margin: 20,
    marginTop: 10,
  },
  form: {
    backgroundColor: "rgba(255,255,255,0.9)",
    padding: 20,
    borderRadius: 10,
  },
  input: {
    backgroundColor: "#fff",
    borderRadius: 8,
    padding: 12,
    marginBottom: 15,
    fontSize: 16,
    color: "#000",
    borderWidth: 1,
    borderColor: "#ddd",
  },
  createButton: {
    backgroundColor: "#10B981",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 10,
  },
  createButtonDisabled: {
    opacity: 0.7,
  },
  createButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  listSection: {
    margin: 20,
    marginTop: 10,
  },
  adminsList: {
    maxHeight: 400,
  },
  emptyContainer: {
    padding: 20,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
  },
  adminCard: {
    backgroundColor: "#fff",
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    boxShadow: "0px 2px 2px rgba(0, 0, 0, 0.1)",
    elevation: 2,
  },
  adminInfo: {
    flex: 1,
  },
  adminNome: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#23395B",
  },
  adminEmail: {
    fontSize: 14,
    color: "#666",
    marginTop: 2,
  },
  adminData: {
    fontSize: 12,
    color: "#888",
    marginTop: 2,
  },
  adminActions: {
    alignItems: "flex-end",
  },
  adminStatus: {
    marginBottom: 8,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "bold",
  },
  deleteButton: {
    backgroundColor: "#EF4444",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
  },
  deleteButtonText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "bold",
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
    boxShadow: "0px 2px 3.84px rgba(0, 0, 0, 0.25)",
    elevation: 4,
  },
  backButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});
