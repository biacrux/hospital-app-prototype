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
  ActivityIndicator
} from "react-native";
import { 
  getConfiguracaoHospital, 
  salvarConfiguracaoHospital,
  getEstatisticasHospital,
  inicializarSistemaHospital
} from "./services/AdminHospitalService";

export default function ConfigurarHospital({ navigation }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [configuracao, setConfiguracao] = useState({
    nomeHospital: "",
    endereco: "",
    telefone: "",
    email: "",
    capacidadeMaximaLeitos: 20
  });
  const [estatisticas, setEstatisticas] = useState(null);

  useEffect(() => {
    carregarDados();
  }, []);

  const carregarDados = async () => {
    try {
      setLoading(true);
      
      // Inicializar sistema se necessário
      await inicializarSistemaHospital();
      
      // Carregar configuração atual
      const configResult = await getConfiguracaoHospital();
      if (configResult.success) {
        setConfiguracao(configResult.configuracao);
      }

      // Carregar estatísticas
      const statsResult = await getEstatisticasHospital();
      if (statsResult.success) {
        setEstatisticas(statsResult.estatisticas);
      }
    } catch (error) {
      console.error("Erro ao carregar dados:", error);
      Alert.alert("Erro", "Erro ao carregar configurações do hospital");
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (campo, valor) => {
    setConfiguracao(prev => ({
      ...prev,
      [campo]: valor
    }));
  };

  const salvarConfiguracao = async () => {
    if (!configuracao.nomeHospital.trim()) {
      Alert.alert("Erro", "Nome do hospital é obrigatório");
      return;
    }

    if (configuracao.capacidadeMaximaLeitos < 1 || configuracao.capacidadeMaximaLeitos > 50) {
      Alert.alert("Erro", "Capacidade deve ser entre 1 e 50 leitos por seção");
      return;
    }

    try {
      setSaving(true);
      const result = await salvarConfiguracaoHospital(configuracao);
      
      if (result.success) {
        Alert.alert("Sucesso", "Configuração salva com sucesso!");
        await carregarDados(); // Recarregar dados
      } else {
        Alert.alert("Erro", result.error);
      }
    } catch (error) {
      console.error("Erro ao salvar:", error);
      Alert.alert("Erro", "Erro ao salvar configuração");
    } finally {
      setSaving(false);
    }
  };

  const navegarParaSecoes = () => {
    navigation?.navigate('GerirSecoes');
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#a7f3d0" />
        <Text style={styles.loadingText}>Carregando configurações...</Text>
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
            style={styles.profileImage}
          />
          <Text style={styles.profileName}>Admin</Text>
        </View>
      </View>

      {/* TÍTULO */}
      <View style={styles.titleContainer}>
        <Text style={styles.title}>Configurar Hospital</Text>
      </View>

      {/* ESTATÍSTICAS RÁPIDAS */}
      {estatisticas && (
        <View style={styles.statsContainer}>
          <Text style={styles.statsTitle}>Estatísticas Atuais</Text>
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{estatisticas.totalSecoes}</Text>
              <Text style={styles.statLabel}>Seções</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{estatisticas.totalLeitos}</Text>
              <Text style={styles.statLabel}>Leitos</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{estatisticas.leitosOcupados}</Text>
              <Text style={styles.statLabel}>Ocupados</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{estatisticas.percentualOcupacaoGeral}%</Text>
              <Text style={styles.statLabel}>Ocupação</Text>
            </View>
          </View>
        </View>
      )}

      {/* FORMULÁRIO DE CONFIGURAÇÃO */}
      <View style={styles.formContainer}>
        <Text style={styles.sectionTitle}>Informações Gerais</Text>
        
        <TextInput
          style={styles.input}
          placeholder="Nome do Hospital"
          placeholderTextColor="#666"
          value={configuracao.nomeHospital}
          onChangeText={(text) => handleInputChange('nomeHospital', text)}
        />

        <TextInput
          style={styles.input}
          placeholder="Email de Contato"
          placeholderTextColor="#666"
          value={configuracao.email}
          onChangeText={(text) => handleInputChange('email', text)}
          keyboardType="email-address"
          autoCapitalize="none"
        />

        <TextInput
          style={styles.input}
          placeholder="Telefone"
          placeholderTextColor="#666"
          value={configuracao.telefone}
          onChangeText={(text) => handleInputChange('telefone', text)}
          keyboardType="phone-pad"
        />

        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Endereço Completo"
          placeholderTextColor="#666"
          value={configuracao.endereco}
          onChangeText={(text) => handleInputChange('endereco', text)}
          multiline={true}
          numberOfLines={3}
        />

        <Text style={styles.inputLabel}>Capacidade Máxima de Leitos por Seção</Text>
        <TextInput
          style={styles.input}
          placeholder="20"
          placeholderTextColor="#666"
          value={configuracao.capacidadeMaximaLeitos?.toString()}
          onChangeText={(text) => handleInputChange('capacidadeMaximaLeitos', parseInt(text) || 20)}
          keyboardType="numeric"
        />
      </View>

      {/* BOTÕES DE AÇÃO */}
      <View style={styles.actionContainer}>
        <TouchableOpacity 
          style={styles.primaryButton}
          onPress={salvarConfiguracao}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.primaryButtonText}>Salvar Configuração</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.secondaryButton}
          onPress={navegarParaSecoes}
        >
          <Text style={styles.secondaryButtonText}>Gerir Seções e Leitos</Text>
        </TouchableOpacity>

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
    fontSize: 22,
    fontWeight: "bold",
  },
  statsContainer: {
    margin: 20,
    backgroundColor: "#2f3a60",
    borderRadius: 12,
    padding: 16,
  },
  statsTitle: {
    color: "#a7f3d0",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 12,
    textAlign: "center",
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-around",
  },
  statBox: {
    alignItems: "center",
    flex: 1,
  },
  statNumber: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "bold",
  },
  statLabel: {
    color: "#a7f3d0",
    fontSize: 12,
    marginTop: 4,
  },
  formContainer: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  sectionTitle: {
    color: "#a7f3d0",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 16,
  },
  inputLabel: {
    color: "#a7f3d0",
    fontSize: 14,
    marginBottom: 8,
    marginTop: 8,
  },
  input: {
    backgroundColor: "#2f3a60",
    borderRadius: 8,
    padding: 12,
    color: "#fff",
    fontSize: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "transparent",
  },
  textArea: {
    height: 80,
    textAlignVertical: "top",
  },
  actionContainer: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  primaryButton: {
    backgroundColor: "#10B981",
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: "center",
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 4,
  },
  primaryButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  secondaryButton: {
    backgroundColor: "#a7f3d0",
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: "center",
    marginBottom: 12,
  },
  secondaryButtonText: {
    color: "#1e2b59",
    fontSize: 16,
    fontWeight: "bold",
  },
  backButton: {
    backgroundColor: "#4A5568",
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: "center",
  },
  backButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});