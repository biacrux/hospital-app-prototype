import React, { useState, useEffect } from "react";
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  Image, 
  StyleSheet, 
  ScrollView, 
  Alert,
  ActivityIndicator 
} from "react-native";
import { criarPacientePeloAdmin } from "./services/AdminPacienteService";
import { getCurrentAdmin } from "./services/AdminAuthService";

export default function AdicionarPaciente({ navigation }) {
  const [dadosPaciente, setDadosPaciente] = useState({
    nomeCompleto: "",
    email: "",
    telefone: "",
    cpf: "",
    dataNascimento: "",
    numeroUtente: ""
  });

  const [loading, setLoading] = useState(false);
  const [adminAtual, setAdminAtual] = useState(null);

  useEffect(() => {
    carregarAdminAtual();
  }, []);

  const carregarAdminAtual = async () => {
    try {
      const adminResult = await getCurrentAdmin();
      if (adminResult.success) {
        setAdminAtual(adminResult.admin);
      }
    } catch (error) {
      console.error('Erro ao carregar admin atual:', error);
    }
  };

  const handleInputChange = (campo, valor) => {
    setDadosPaciente(prev => ({
      ...prev,
      [campo]: valor
    }));
  };

  const limparFormulario = () => {
    setDadosPaciente({
      nomeCompleto: "",
      email: "",
      telefone: "",
      cpf: "",
      dataNascimento: "",
      numeroUtente: ""
    });
  };

  const handleCriarPaciente = async () => {
    if (loading) return;

    // Validação básica
    if (!dadosPaciente.nomeCompleto.trim()) {
      Alert.alert('Erro', 'Nome completo é obrigatório');
      return;
    }

    if (!dadosPaciente.email.trim()) {
      Alert.alert('Erro', 'Email é obrigatório');
      return;
    }

    if (!dadosPaciente.email.includes('@')) {
      Alert.alert('Erro', 'Email deve ser válido');
      return;
    }

    if (!adminAtual?.uid) {
      Alert.alert('Erro', 'Administrador não identificado. Tente fazer login novamente.');
      return;
    }

    setLoading(true);

    try {
      console.log('Criando paciente pelo admin:', dadosPaciente);

      const resultado = await criarPacientePeloAdmin(dadosPaciente, adminAtual.uid);

      if (resultado.success) {
        Alert.alert(
          'Paciente Criado!', 
          `Paciente criado com sucesso!\n\nNome: ${resultado.nome}\nEmail: ${resultado.email}\nSenha Temporária: ${resultado.senhaTemporaria}\n\n${resultado.emailEnviado ? 'As credenciais foram enviadas por email.' : 'Erro no envio do email - anote as credenciais acima.'}\n\nO paciente deve trocar a senha no primeiro login.`,
          [
            {
              text: 'Criar Outro',
              onPress: limparFormulario
            },
            {
              text: 'OK',
              onPress: () => {
                limparFormulario();
                navigation?.goBack();
              }
            }
          ]
        );
      } else {
        Alert.alert('Erro', resultado.error);
      }

    } catch (error) {
      console.error('Erro inesperado ao criar paciente:', error);
      Alert.alert('Erro', 'Erro inesperado ao criar paciente');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation?.navigate('MenuInitialAdmin')}>
          <Image source={require("../assets/logo.png")} style={styles.logo} />
        </TouchableOpacity>
        
        <View style={styles.profileContainer}>
          <Image source={require("../assets/perfil.jpg")} style={styles.profilePic} />
          <Text style={styles.username}>{adminAtual?.nome || 'Admin'}</Text>
        </View>
      </View>

      <View style={styles.titleContainer}>
        <Text style={styles.title}>Adicionar Paciente</Text>
      </View>

      <View style={styles.form}>
        <TextInput 
          placeholder="Nome Completo" 
          placeholderTextColor="#fff" 
          style={styles.input}
          value={dadosPaciente.nomeCompleto}
          onChangeText={(text) => handleInputChange('nomeCompleto', text)}
          editable={!loading}
        />

        <TextInput 
          placeholder="E-mail" 
          placeholderTextColor="#fff" 
          style={styles.input}
          value={dadosPaciente.email}
          onChangeText={(text) => handleInputChange('email', text.toLowerCase())}
          keyboardType="email-address"
          autoCapitalize="none"
          editable={!loading}
        />

        <TextInput 
          placeholder="Telefone (opcional)" 
          placeholderTextColor="#fff" 
          style={styles.input}
          value={dadosPaciente.telefone}
          onChangeText={(text) => handleInputChange('telefone', text)}
          keyboardType="phone-pad"
          editable={!loading}
        />

        <TextInput 
          placeholder="CPF (opcional)" 
          placeholderTextColor="#fff" 
          style={styles.input}
          value={dadosPaciente.cpf}
          onChangeText={(text) => handleInputChange('cpf', text)}
          maxLength={14}
          editable={!loading}
        />

        <TextInput 
          placeholder="Data de Nascimento (DD/MM/AAAA) (opcional)" 
          placeholderTextColor="#fff" 
          style={styles.input}
          value={dadosPaciente.dataNascimento}
          onChangeText={(text) => handleInputChange('dataNascimento', text)}
          maxLength={10}
          editable={!loading}
        />

        <TextInput 
          placeholder="Número Utente (opcional)" 
          placeholderTextColor="#fff" 
          style={styles.input}
          value={dadosPaciente.numeroUtente}
          onChangeText={(text) => handleInputChange('numeroUtente', text)}
          editable={!loading}
        />

        <View style={styles.infoContainer}>
          <Text style={styles.infoText}>
            📧 O paciente receberá suas credenciais por email e deverá trocar a senha no primeiro login.
          </Text>
        </View>

        <View style={styles.buttonContainer}>
          <TouchableOpacity 
            style={[styles.button, styles.buttonPrimary]} 
            onPress={handleCriarPaciente}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Criar Paciente</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.button, styles.buttonSecondary]} 
            onPress={limparFormulario}
            disabled={loading}
          >
            <Text style={styles.buttonTextSecondary}>Limpar Formulário</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.button, styles.buttonBack]} 
            onPress={() => navigation?.goBack()}
            disabled={loading}
          >
            <Text style={styles.buttonTextBack}>← Voltar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#bfc1c8",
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
  titleContainer: {
    backgroundColor: "#2f3a60",
    width: "100%",
    paddingVertical: 10,
    alignItems: "center",
  },
  title: {
    color: "#a4f1ea",
    fontSize: 18,
    fontWeight: "bold",
  },
  form: {
    width: "90%",
    marginTop: 30,
    alignItems: "center",
    alignSelf: "center",
    paddingBottom: 50,
  },
  input: {
    backgroundColor: "#2f3a60",
    width: "100%",
    borderRadius: 8,
    padding: 12,
    color: "#fff",
    marginBottom: 15,
    fontSize: 16,
    borderWidth: 1,
    borderColor: "transparent",
  },
  infoContainer: {
    backgroundColor: "rgba(47, 58, 96, 0.1)",
    borderRadius: 8,
    padding: 15,
    marginBottom: 20,
    width: "100%",
  },
  infoText: {
    color: "#2f3a60",
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
  },
  buttonContainer: {
    width: "100%",
    marginTop: 10,
    alignItems: "center",
  },
  button: {
    width: "80%",
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonPrimary: {
    backgroundColor: "#2f3a60",
  },
  buttonSecondary: {
    backgroundColor: "transparent",
    borderWidth: 2,
    borderColor: "#2f3a60",
    shadowOpacity: 0,
    elevation: 0,
  },
  buttonBack: {
    backgroundColor: "#4A5568",
    borderWidth: 0,
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    textAlign: "center",
    fontWeight: "bold",
  },
  buttonTextSecondary: {
    color: "#2f3a60",
    fontSize: 14,
    textAlign: "center",
    fontWeight: "600",
  },
  buttonTextBack: {
    color: "#fff",
    fontSize: 14,
    textAlign: "center",
    fontWeight: "600",
  },
});