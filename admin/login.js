import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from "react-native";
import { loginAdmin, inicializarAdminSistema, getCredenciaisAdmin } from "./services/AdminAuthService";

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [inicializandoSistema, setInicializandoSistema] = useState(true);
  const [credenciaisAdmin, setCredenciaisAdmin] = useState(null);

  // Inicializar administrador ao carregar
  useEffect(() => {
    inicializarSistemaAdmin();
  }, []);

  const inicializarSistemaAdmin = async () => {
    try {
      const resultado = await inicializarAdminSistema();
      
      if (resultado.success) {
        const credenciais = getCredenciaisAdmin();
        setCredenciaisAdmin(credenciais);
        
        if (!resultado.adminExiste) {
          Alert.alert(
            'Administrador Configurado',
            `Sistema inicializado com sucesso!\n\nCredenciais de acesso:\nEmail: ${credenciais.email}\nSenha: ${credenciais.senha}`,
            [{ text: 'OK' }]
          );
        }
      } else {
        Alert.alert('Erro', resultado.error);
      }
    } catch (error) {
      console.error('Erro ao inicializar sistema:', error);
      Alert.alert('Erro', 'Erro ao inicializar sistema administrativo');
    } finally {
      setInicializandoSistema(false);
    }
  };

  const handleLogin = async () => {
    if (loading) return;

    if (!email || !password) {
      Alert.alert("Erro", "Por favor, preencha todos os campos.");
      return;
    }

    setLoading(true);

    try {
      const resultado = await loginAdmin(email.toLowerCase().trim(), password);

      if (resultado.success) {
        // Navegação será gerenciada automaticamente pelo App.js
        // quando detectar mudança de autenticação
        console.log('Login admin realizado com sucesso, aguardando navegação automática');
      } else {
        Alert.alert('Erro de Login', resultado.error);
      }

    } catch (error) {
      console.error('Erro inesperado no login:', error);
      Alert.alert('Erro', 'Erro inesperado ao fazer login');
    } finally {
      setLoading(false);
    }
  };

  if (inicializandoSistema) {
    return (
      <View style={styles.container}>
        <Image
          source={require("../assets/logo.png")} 
          style={styles.logo}
          resizeMode="contain"
        />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#AEEEEE" />
          <Text style={styles.loadingText}>Inicializando sistema...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* LOGO */}
      <Image
        source={require("../assets/logo.png")} 
        style={styles.logo}
        resizeMode="contain"
      />

      {/* TÍTULO */}
      <Text style={styles.title}>Acesso Administrativo</Text>

      {/* CREDENCIAIS HARDCODED (APENAS PARA TESTES) */}
      {credenciaisAdmin && (
        <View style={styles.credenciaisContainer}>
          <Text style={styles.credenciaisTitle}>Credenciais de Teste:</Text>
          <Text style={styles.credenciaisText}>Email: {credenciaisAdmin.email}</Text>
          <Text style={styles.credenciaisText}>Senha: {credenciaisAdmin.senha}</Text>
        </View>
      )}

      {/* ÁREA DO FORMULÁRIO */}
      <View style={styles.formContainer}>
        <TextInput
          style={styles.input}
          placeholder="E-mail do Administrador"
          placeholderTextColor="#666"
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
          editable={!loading}
        />

        <TextInput
          style={styles.input}
          placeholder="Senha"
          placeholderTextColor="#666"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
          editable={!loading}
        />

        <TouchableOpacity 
          style={[styles.loginButton, loading && styles.loginButtonDisabled]} 
          onPress={handleLogin}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#000" />
          ) : (
            <Text style={styles.loginText}>ENTRAR</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#23395B",
    alignItems: "center",
    justifyContent: "center",
  },
  logo: {
    width: 150,
    height: 150,
    marginBottom: 20,
  },
  title: {
    color: "#AEEEEE",
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 30,
    textAlign: "center",
  },
  loadingContainer: {
    alignItems: "center",
    marginTop: 30,
  },
  loadingText: {
    color: "#AEEEEE",
    fontSize: 16,
    marginTop: 10,
  },
  formContainer: {
    backgroundColor: "rgba(255,255,255,0.15)",
    padding: 25,
    borderRadius: 15,
    width: "85%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 8,
  },
  input: {
    backgroundColor: "#AEEEEE",
    borderRadius: 8,
    padding: 12,
    marginBottom: 15,
    fontSize: 16,
    color: "#000",
    borderWidth: 1,
    borderColor: "transparent",
  },
  loginButton: {
    backgroundColor: "#AEEEEE",
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    elevation: 4,
  },
  loginButtonDisabled: {
    opacity: 0.7,
  },
  loginText: {
    color: "#23395B",
    fontWeight: "bold",
    fontSize: 18,
  },
  credenciaisContainer: {
    backgroundColor: "rgba(174,238,238,0.1)",
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#AEEEEE",
    alignItems: "center",
  },
  credenciaisTitle: {
    color: "#AEEEEE",
    fontSize: 14,
    fontWeight: "bold",
    marginBottom: 8,
  },
  credenciaisText: {
    color: "#AEEEEE",
    fontSize: 12,
    fontFamily: "monospace",
    marginBottom: 2,
  },
});
