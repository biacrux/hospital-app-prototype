
import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Image, Pressable } from 'react-native';
import { useFonts } from 'expo-font';
import { loginMedico } from '../services/AuthService';
import { Alert } from 'react-native';

const LoginScreen = ({ navigateTo }) => {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');

  const handleLogin = async () => {
    // Validações básicas
    if (!email || !senha) {
      Alert.alert('Erro', 'Preencha email e senha');
      return;
    }
  
    if (!email.includes('@')) {
      Alert.alert('Erro', 'Email inválido');
      return;
    }
  
    console.log('Tentando fazer login...');
    console.log('Email:', email);
    
    try {
      // Chamar função de login do AuthService
      const result = await loginMedico(email, senha);
      
      if (result.success) {
        console.log('Login realizado com sucesso!');
        console.log('Dados do médico:', result.medico);
        
        // Navegar para tela de boas-vindas
        navigateTo('WelcomeMedico');
      } else {
        console.log('Erro no login:', result.error);
        Alert.alert('Erro', result.error);
      }
      
    } catch (error) {
      console.error('Erro inesperado:', error);
      Alert.alert('Erro', 'Erro inesperado ao fazer login');
    }
  };

  const [fontsLoaded] = useFonts({
    'KronaOne-Regular': require('../imagens/KronaOne-Regular.ttf'),
  });

  if (!fontsLoaded) {
    return null;
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Image 
          source={require('../imagens/SIS consulta Pixelart V2 1.png')} 
          style={styles.logo}
        />
      </View>

      <View style={styles.loginSection}>
        <Image 
          source={require('../imagens/medicos.png')} 
          style={styles.backgroundImage} 
        />
        
        <View style={styles.formContainer}>
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>E-mail</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="Digite seu e-mail"
              placeholderTextColor="#FFFFFF"
              keyboardType="email-address"
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Senha</Text>
            <TextInput
              style={styles.input}
              value={senha}
              onChangeText={setSenha}
              placeholder="Digite sua senha"
              placeholderTextColor="#FFFFFF"
              secureTextEntry={true}
            />
          </View>

          <Pressable 
            style={({ pressed }) => [
              styles.loginButton,
              pressed && styles.loginButtonPressed
            ]}
            onPress={handleLogin}
          >
            <Text style={styles.loginButtonText}>ENTRAR</Text>
          </Pressable>
        </View>

        <View style={styles.backgroundTextContainer}>
          <Text style={styles.backgroundText}>VOCÊ É{'\n'}IMPORTANTE{'\n'}PRA GENTE.</Text>
        </View>
      </View>

      <View style={styles.bottomMenu}>
        <TouchableOpacity style={styles.menuItem}>
          <Text style={styles.menuText}>SOBRE A SIS CONSULTA</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.menuItem}>
          <Text style={styles.menuText}>CONTATO</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.menuItem}>
          <Text style={styles.menuText}>NOSSA MISSÃO</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.menuItem}>
          <Text style={styles.menuText}>NOTÍCIAS</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.menuItem}>
          <Text style={styles.menuText}>DOE</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1A2253',
  },
  header: {
    backgroundColor: '#AFF2E0',
    height: 100,
    justifyContent: 'center',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingTop: 40,
  },
  logo: {
    width: 80,
    height: 60,
    resizeMode: 'contain',
  },
  loginSection: {
    flex: 1,
    position: 'relative',
    minHeight: 400,
  },
  backgroundImage: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  formContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 40,
    zIndex: 2,
  },
  inputContainer: {
    marginVertical: 15,
  },
  inputLabel: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 16,
    color: '#FFFFFF',
    marginBottom: 5,
    backgroundColor: '#1A2253',
    paddingHorizontal: 15,
    paddingVertical: 8,
  },
  input: {
    backgroundColor: '#1A2253',
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: 'KronaOne-Regular',
    paddingVertical: 15,
    paddingHorizontal: 15,
    borderRadius: 5,
  },
  loginButton: {
    backgroundColor: '#1A2253',
    paddingVertical: 15,
    paddingHorizontal: 40,
    borderRadius: 5,
    marginTop: 30,
    alignSelf: 'center',
  },
  loginButtonText: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 18,
    color: '#FFFFFF',
    textAlign: 'center',
    fontWeight: 'bold',
  },
  loginButtonPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.98 }],
  },
  backgroundTextContainer: {
    position: 'absolute',
    bottom: 100,
    left: 0,
    right: 0,
    zIndex: 1,
  },
  backgroundText: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 24,
    color: '#1A2253',
    textAlign: 'center',
    fontWeight: 'bold',
    opacity: 0.8,
  },
  bottomMenu: {
    backgroundColor: '#1A2253',
    paddingVertical: 20,
  },
  menuItem: {
    paddingVertical: 20,
    paddingHorizontal: 20,
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(255, 255, 255, 0.2)',
  },
  menuText: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 16,
    color: '#FFFFFF',
    textAlign: 'left',
  },
});

export default LoginScreen;
