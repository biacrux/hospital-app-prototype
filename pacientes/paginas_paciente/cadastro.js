import React, { useState } from 'react';
import { StyleSheet, View, Text, TextInput, TouchableOpacity, ScrollView, Image } from 'react-native';
import { cadastrarPaciente } from '../services/PacienteAuthService';

export default function Cadastro({ navigation }) {

  const [nome, setNome] = useState('');
  const [numeroUtente, setNumeroUtente] = useState('');
  const [telefone, setTelefone] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const emailValido = (email) => {
    return email.includes("@") && email.includes(".");
  };

  const handleCriarConta = async () => {
    // Validações básicas
    if (!nome || !numeroUtente || !telefone || !email) {
      alert('Preencha todos os campos obrigatórios!');
      return;
    }

    if (numeroUtente.length !== 9) {
      alert('O Nº de Utente deve ter exatamente 9 dígitos.');
      return;
    }

    if (telefone.length !== 9) {
      alert('O número de telefone deve ter exatamente 9 dígitos.');
      return;
    }

    if (!emailValido(email)) {
      alert("E-mail inválido! Deve conter '@' e '.'");
      return;
    }

    setLoading(true);

    try {
      console.log('Iniciando cadastro de paciente...');

      // Usar o novo serviço de cadastro
      const resultado = await cadastrarPaciente({
        nome,
        numeroUtente,
        telefone,
        email
      });

      console.log('Resultado do cadastro:', resultado);

      if (resultado.success) {
        // Mostrar mensagem de sucesso baseada no tipo
        if (resultado.tipo === 'cadastro_completado') {
          alert('Cadastro completado com sucesso!\n\nVocê já possui credenciais no sistema. Use seu email e senha existentes para fazer login.');
        } else {
          alert('Cadastro criado com sucesso!\n\nVerifique seu email para receber suas credenciais de acesso. Uma senha temporária foi enviada para você.');
        }

        // Navegar para a tela de login
        navigation.navigate('Login2');
      } else {
        alert('Erro no cadastro: ' + resultado.error);
      }

    } catch (error) {
      console.error('Erro no cadastro:', error);
      alert('Erro inesperado ao criar conta. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.navbar}>
        <Image source={require('../imagens/logo.png')} style={styles.logo} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        
        <Text style={styles.text}>Cadastro do Paciente</Text>

        <View style={styles.quadrado}>

          <Text style={styles.text2}>Nome</Text>
          <TextInput 
            style={styles.input} 
            value={nome} 
            onChangeText={setNome} 
            placeholderTextColor="#ccc"
          />

          <Text style={styles.text2}>Nº Utente Saúde</Text>
          <TextInput
            style={styles.input}
            value={numeroUtente}
            keyboardType="numeric"
            placeholderTextColor="#ccc"
            onChangeText={(text) => {
              const numeric = text.replace(/[^0-9]/g, '');
              if (numeric.length <= 9) setNumeroUtente(numeric);
            }}
            maxLength={9}
          />

          <Text style={styles.text2}>Telefone</Text>
          <TextInput
            style={styles.input}
            value={telefone}
            keyboardType="numeric"
            placeholderTextColor="#ccc"
            onChangeText={(text) => {
              const numeric = text.replace(/[^0-9]/g, '');
              if (numeric.length <= 9) setTelefone(numeric);
            }}
            maxLength={9}
          />

          <Text style={styles.text2}>E-mail</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            placeholderTextColor="#ccc"
            autoCapitalize="none"
          />

          <View style={styles.infoBox}>
            <Text style={styles.infoText}>
              Após o cadastro, você receberá suas credenciais de acesso por email.
            </Text>
          </View>

          <TouchableOpacity 
            style={styles.botao_criarConta} 
            onPress={handleCriarConta}
            disabled={loading}
          >
            <Text style={styles.botao_criarConta_text}>
              {loading ? 'Criando...' : 'Criar Conta'}
            </Text>
          </TouchableOpacity>

        </View>

        <View style={styles.footer}>
          <TouchableOpacity style={styles.botao_voltar} onPress={() => navigation.navigate('Login2')}>
            <Text style={styles.botao_voltar_text}>Voltar</Text>
          </TouchableOpacity>
        </View>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container:{ 
    flex: 1, 
    backgroundColor: "#1A2253" 
  },

  navbar: { 
    width: '100%', 
    backgroundColor: '#b5f4e3ff', 
    height: 70, 
    justifyContent: 'center', 
    alignItems: 'center' 
  },

  logo: {
    width: 80, 
    height: 50, 
    resizeMode: 'contain' 
  },

  text: {
    color: 'white', 
    fontSize: 30, 
    fontWeight: '600', 
    textAlign: 'center', 
    marginVertical: 20 
  },

  quadrado: { 
    width: '90%', 
    backgroundColor: 'rgba(235, 235, 243, 0.66)', 
    padding: 15, 
    borderRadius: 10, 
    alignSelf: 'center' 
  },

  text2: {
    color: 'white', 
    fontSize: 14, 
    marginBottom: 5 
  },

  input: {
    backgroundColor: '#1A2253', 
    color: 'white', 
    paddingHorizontal: 15, 
    paddingVertical: 10, 
    borderRadius: 5, 
    marginBottom: 15,
    borderColor: "#b5f4e3ff",
    borderWidth: 1,
  },

  botao_criarConta: {
    backgroundColor: '#1A2253', 
    padding: 12, 
    borderRadius: 10,
    alignItems: 'center' 
  },

  botao_criarConta_text: {
    color: 'white', 
    fontSize: 16
  },

  footer: {
    marginTop: 20, 
    alignItems: 'center'
  },

  botao_voltar: { 
    padding: 10
  },

  botao_voltar_text: {
    color: 'white', 
    fontSize: 16
  },

  infoBox: {
    backgroundColor: 'rgba(181, 244, 227, 0.2)',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#b5f4e3ff',
    marginBottom: 15
  },

  infoText: {
    color: '#b5f4e3ff',
    fontSize: 12,
    textAlign: 'center',
    fontStyle: 'italic'
  }
});