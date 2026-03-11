import React, { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, TouchableOpacity, View, ImageBackground, TextInput, Alert } from 'react-native';
import { loginPaciente } from '../services/PacienteAuthService';

export default function Login2({ navigation }) {
  const [email, setEmail] = useState('');
  const [numeroUtente, setNumeroUtente] = useState('');
  const [senha, setSenha] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    // Validação básica - apenas email e senha são obrigatórios
    if (!email || !senha) {
      alert('Preencha pelo menos o email e a senha!');
      return;
    }

    // Validar número de utente apenas se foi fornecido
    if (numeroUtente && numeroUtente.length !== 9) {
      alert('O Nº de Utente deve ter exatamente 9 dígitos (ou deixe em branco).');
      return;
    }

    setLoading(true);

    try {
      console.log('Tentando login com:', { email, numeroUtente: numeroUtente || 'não informado' });

      // Usar o novo serviço de login
      const resultado = await loginPaciente(email, senha);

      if (resultado.success) {
        console.log('Login bem-sucedido:', resultado);

        // Se o número de utente foi fornecido, verificar se corresponde
        if (numeroUtente && resultado.paciente.numeroUtente) {
          if (resultado.paciente.numeroUtente !== numeroUtente) {
            alert('Número de utente não corresponde ao cadastrado para este email.');
            setLoading(false);
            return;
          }
        }

        // Verificar se o paciente precisa trocar a senha
        if (resultado.paciente.precisaTrocarSenha) {
          alert('Bem-vindo! Esta é sua primeira vez no sistema.\n\nPor segurança, recomendamos que você altere sua senha temporária nas configurações.');
        } else {
          alert('Login realizado com sucesso!');
        }

        navigation.navigate('Inicial');
      } else {
        console.log('Erro no login:', resultado.error);
        alert('Erro no login: ' + resultado.error);
      }

    } catch (error) {
      console.error('Erro inesperado no login:', error);
      alert('Erro inesperado ao fazer login. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <ImageBackground
        source={require('../imagens/image_backgrd.jpeg')} 
        style={styles.imageBackground}
        resizeMode="cover"
      >
        <View style={styles.overlay} />

        <View style={styles.quadrado}>
          <Text style={styles.infoText}>
            Para entrar, use apenas seu email e senha. O número de utente é opcional.
          </Text>
          
          <TextInput
            style={styles.input}
            placeholder='E-mail'
            placeholderTextColor="#000"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <TextInput
            style={styles.input}
            placeholder='Nº utente (opcional)'
            placeholderTextColor="#666"
            value={numeroUtente}
            onChangeText={(text) => {
              const numeric = text.replace(/[^0-9]/g, '');
              if (numeric.length <= 9) setNumeroUtente(numeric);
            }}
            keyboardType="numeric"
            maxLength={9}
          />
          <TextInput
            style={styles.input}
            placeholder='Senha'
            placeholderTextColor="#000"
            secureTextEntry={true}
            value={senha}
            onChangeText={setSenha}
          />

          <TouchableOpacity 
            style={styles.botao_entrar}
            onPress={handleLogin}
            disabled={loading}
          >
            <Text style={styles.botao_entrar_text}>
              {loading ? 'ENTRANDO...' : 'ENTRAR'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.rodape}>
          <Text style={styles.text}>Ainda não tem conta?</Text>
          <TouchableOpacity 
            style={styles.botao_registo}
            onPress={() => navigation.navigate('Cadastro')}
          >
            <Text style={styles.botao_registo_text}>Registar</Text>
          </TouchableOpacity>
        </View>
      </ImageBackground>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  imageBackground: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    height: '100%',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject, 
    backgroundColor: 'rgba(26, 34, 83, 0.6)',
    pointerEvents: 'none', 
  },
  quadrado: {
    width: '80%',
    backgroundColor: 'rgba(155, 156, 163, 0.6)',
    padding: 20,
    borderRadius: 10,
    alignItems: 'center',      
    justifyContent: 'center',  
  },
  input: {
    backgroundColor: '#AFF2E0',
    width: '100%',
    paddingVertical: 10,
    paddingHorizontal: 15,
    marginBottom: 15,
    color: 'black',
    fontSize: 14,
    borderRadius: 5,
  },
  botao_entrar: {
    backgroundColor: '#AFF2E0',
    paddingVertical: 10,
    paddingHorizontal: 50,
    borderRadius: 5,
  },
  botao_entrar_text: {
    color: 'black',
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  rodape: {
    marginTop: 20,
    alignItems: 'center',
  },
  text: {
    color: 'white',
    fontSize: 14,
    marginBottom: 5,
  },
  botao_registo: {
    backgroundColor: '#28188bff',
    paddingVertical: 5,
    paddingHorizontal: 25,
    borderRadius: 20,
  },
  botao_registo_text: {
    color: 'white',
    fontSize: 12,
  },
  infoText: {
    color: '#1A2253',
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 15,
    paddingHorizontal: 10,
    fontStyle: 'italic'
  }
});