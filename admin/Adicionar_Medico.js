import React, { useState } from "react";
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
import { criarMedico } from "./services/AdminMedicoService";
import { getCurrentAdmin } from "./services/AdminAuthService";

export default function AdicionarMedicos({ navigation }) {
  const [dadosMedico, setDadosMedico] = useState({
    nome: '',
    especializacao: '',
    servico: '',
    telefone: '',
    cedula: '',
    email: ''
  });

  const [loading, setLoading] = useState(false);

  const handleInputChange = (campo, valor) => {
    setDadosMedico(prev => ({
      ...prev,
      [campo]: valor
    }));
  };

  const limparFormulario = () => {
    setDadosMedico({
      nome: '',
      especializacao: '',
      servico: '',
      telefone: '',
      cedula: '',
      email: ''
    });
  };

  const handleCriarMedico = async () => {
    if (loading) return;

    // Validação básica
    if (!dadosMedico.nome.trim()) {
      Alert.alert('Erro', 'Nome é obrigatório');
      return;
    }

    if (!dadosMedico.email.trim()) {
      Alert.alert('Erro', 'Email é obrigatório');
      return;
    }

    if (!dadosMedico.especializacao.trim()) {
      Alert.alert('Erro', 'Especialização é obrigatória');
      return;
    }

    if (!dadosMedico.cedula.trim()) {
      Alert.alert('Erro', 'Número da cédula profissional é obrigatório');
      return;
    }

    setLoading(true);

    try {
      console.log('🏥 Criando médico:', dadosMedico);

      // Obter UID do admin atual (implementação melhorada)
      const adminResult = await getCurrentAdmin();
      if (!adminResult.success) {
        Alert.alert('Erro', 'Não foi possível identificar o administrador logado');
        return;
      }
      const criadoPorUid = adminResult.user.uid;

      const resultado = await criarMedico(dadosMedico, criadoPorUid);

      if (resultado.success) {
        Alert.alert(
          'Sucesso!', 
          `Médico criado com sucesso!\n\nDr(a). ${resultado.nome}\nEmail: ${resultado.email}\nSenha Temporária: ${resultado.senhaTemporaria}\n\nAs credenciais completas foram enviadas por email para o médico.`,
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
      console.error('❌ Erro inesperado:', error);
      Alert.alert('Erro', 'Erro inesperado ao criar médico');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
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
          <Text style={styles.username}>Admin</Text>
        </View>
      </View>

      <View style={styles.titleContainer}>
        <Text style={styles.title}>Adicionar Médicos</Text>
      </View>

      <View style={styles.form}>
        <TextInput 
          placeholder="Nome Completo" 
          placeholderTextColor="#fff" 
          style={styles.input}
          value={dadosMedico.nome}
          onChangeText={(text) => handleInputChange('nome', text)}
          editable={!loading}
        />

        <TextInput 
          placeholder="Especialização" 
          placeholderTextColor="#fff" 
          style={styles.input}
          value={dadosMedico.especializacao}
          onChangeText={(text) => handleInputChange('especializacao', text)}
          editable={!loading}
        />

        <TextInput 
          placeholder="Serviço/Departamento" 
          placeholderTextColor="#fff" 
          style={styles.input}
          value={dadosMedico.servico}
          onChangeText={(text) => handleInputChange('servico', text)}
          editable={!loading}
        />

        <TextInput 
          placeholder="Telefone" 
          placeholderTextColor="#fff" 
          style={styles.input}
          value={dadosMedico.telefone}
          onChangeText={(text) => handleInputChange('telefone', text)}
          keyboardType="phone-pad"
          editable={!loading}
        />

        <TextInput 
          placeholder="Nº Cédula Profissional" 
          placeholderTextColor="#fff" 
          style={styles.input}
          value={dadosMedico.cedula}
          onChangeText={(text) => handleInputChange('cedula', text)}
          editable={!loading}
        />

        <TextInput 
          placeholder="E-mail" 
          placeholderTextColor="#fff" 
          style={styles.input}
          value={dadosMedico.email}
          onChangeText={(text) => handleInputChange('email', text.toLowerCase())}
          keyboardType="email-address"
          autoCapitalize="none"
          editable={!loading}
        />

        <View style={styles.buttonContainer}>
          <TouchableOpacity 
            style={[styles.button, styles.buttonPrimary]} 
            onPress={handleCriarMedico}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Criar Médico</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.button, styles.buttonSecondary]} 
            onPress={limparFormulario}
            disabled={loading}
          >
            <Text style={styles.buttonTextSecondary}>Limpar</Text>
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
  buttonContainer: {
    width: "100%",
    marginTop: 20,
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
  buttonText: {
    color: "#fff",
    fontSize: 18,
    textAlign: "center",
    fontWeight: "bold",
  },
  buttonTextSecondary: {
    color: "#2f3a60",
    fontSize: 16,
    textAlign: "center",
    fontWeight: "600",
  },
  buttonBack: {
    backgroundColor: "#4A5568",
    borderWidth: 0,
  },
  buttonTextBack: {
    color: "#fff",
    fontSize: 16,
    textAlign: "center",
    fontWeight: "600",
  },
});