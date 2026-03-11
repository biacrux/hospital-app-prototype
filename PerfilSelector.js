import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image, Pressable } from 'react-native';

export default function PerfilSelector({ navigation }) {
  const handleMedicoPress = () => {
    console.log('Botão médico pressionado!');
    console.log('Navigation object:', navigation);
    try {
      navigation.navigate('LoginMedico');
      console.log('Navegação executada com sucesso para LoginMedico');
    } catch (error) {
      console.error('Erro ao navegar:', error);
    }
  };

  const handlePacientePress = () => {
    console.log('Botão paciente pressionado, navegando para LoginPaciente');
    navigation.navigate('LoginPaciente');
  };

  const handleAdminPress = () => {
    console.log('Botão admin pressionado, navegando para LoginAdmin');
    navigation.navigate('LoginAdmin');
  };

  return (
    <View style={styles.container}>
      <Image 
        source={require('./assets/logo.png')} 
        style={styles.logo}
        resizeMode="contain"
      />
      
      <Text style={styles.title}>Sistema Hospitalar</Text>
      <Text style={styles.subtitle}>Selecione seu perfil de acesso:</Text>
      
      <View style={styles.buttonsContainer}>
        <TouchableOpacity 
          style={[styles.button, styles.patientButton]} 
          onPress={handlePacientePress}
        >
          <Text style={styles.buttonText}>👤 PACIENTE</Text>
          <Text style={styles.buttonSubtext}>Acesso às suas informações médicas</Text>
        </TouchableOpacity>
        
        <Pressable 
          style={({ pressed }) => [
            styles.button, 
            styles.doctorButton,
            pressed && styles.buttonPressed
          ]} 
          onPress={handleMedicoPress}
        >
          <Text style={styles.buttonText}>👨‍⚕️ MÉDICO</Text>
          <Text style={styles.buttonSubtext}>Gestão de pacientes e consultas</Text>
        </Pressable>
        
        <TouchableOpacity 
          style={[styles.button, styles.adminButton]} 
          onPress={handleAdminPress}
        >
          <Text style={styles.buttonText}>⚙️ ADMINISTRADOR</Text>
          <Text style={styles.buttonSubtext}>Gestão do sistema hospitalar</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f0f8ff',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  logo: {
    width: 120,
    height: 120,
    marginBottom: 30,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2c5282',
    marginBottom: 10,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#4a5568',
    marginBottom: 40,
    textAlign: 'center',
  },
  buttonsContainer: {
    width: '100%',
    maxWidth: 350,
  },
  button: {
    backgroundColor: '#ffffff',
    padding: 20,
    marginVertical: 10,
    borderRadius: 15,
    alignItems: 'center',
    boxShadow: '0px 2px 4px rgba(0, 0, 0, 0.1)',
    elevation: 3,
    borderLeftWidth: 5,
    cursor: 'pointer',
  },
  patientButton: {
    borderLeftColor: '#38a169',
  },
  doctorButton: {
    borderLeftColor: '#3182ce',
  },
  adminButton: {
    borderLeftColor: '#e53e3e',
  },
  buttonPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.98 }],
  },
  buttonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2d3748',
    marginBottom: 5,
  },
  buttonSubtext: {
    fontSize: 14,
    color: '#718096',
    textAlign: 'center',
  },
});
