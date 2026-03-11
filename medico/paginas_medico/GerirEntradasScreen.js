import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Image } from 'react-native';
import { useFonts } from 'expo-font';
import Header from './Header';
import { getCurrentMedico } from '../services/AuthService';

const GerirEntradasScreen = ({ navigateTo, navigation }) => {
  const [medicoAtual, setMedicoAtual] = useState(null);

  useEffect(() => {
    carregarMedico();
  }, []);

  const carregarMedico = async () => {
    const medicoResult = await getCurrentMedico();
    if (medicoResult.success) {
      setMedicoAtual(medicoResult.medico);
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
    
      <Header 
        userName={medicoAtual?.nome || "Médico"} 
        onMenuPress={() => navigation ? navigation.navigate('Home') : navigateTo('Home')} 
        onLogoPress={() => navigation ? navigation.navigate('Home') : navigateTo('Home')}
        onUserPress={() => navigation ? navigation.navigate('EditarPerfil') : navigateTo('EditarPerfil')}
      />


      <View style={styles.mainSection}>
     
        <Image 
          source={require('../imagens/medicos.png')} 
          style={styles.backgroundImage} 
        />
        <View style={styles.overlay} />
        
  
        <TouchableOpacity 
          style={styles.primaryButton}
          onPress={() => navigateTo('GerirEntradasComplexa')}
        >
          <Text style={styles.primaryButtonText}>Gerir Entradas</Text>
        </TouchableOpacity>

      
        <TouchableOpacity 
          style={[styles.secondaryButton, styles.buttonWithBadge]}
          onPress={() => navigateTo('CadastroHome')}
        >
          <Text style={styles.secondaryButtonText}>Pacientes</Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>!</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigateTo('Home')}
        >
          <Text style={styles.backButtonText}>Voltar</Text>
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
  mainSection: {
    flex: 1,
    position: 'relative',
    paddingHorizontal: 20,
    paddingVertical: 40,
    justifyContent: 'space-around',
    minHeight: 600,
  },
  backgroundImage: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
    opacity: 0.3,
  },
  overlay: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(26, 34, 83, 0.7)',
  },
  primaryButton: {
    backgroundColor: 'transparent',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    borderRadius: 10,
    paddingVertical: 25,
    paddingHorizontal: 40,
    marginVertical: 20,
    zIndex: 1,
  },
  primaryButtonText: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 22,
    color: '#FFFFFF',
    textAlign: 'center',
    fontWeight: 'bold',
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    borderRadius: 10,
    paddingVertical: 25,
    paddingHorizontal: 40,
    marginVertical: 20,
    position: 'relative',
    zIndex: 1,
  },
  buttonWithBadge: {
    position: 'relative',
  },
  secondaryButtonText: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 22,
    color: '#FFFFFF',
    textAlign: 'center',
    fontWeight: 'bold',
  },
  badge: {
    position: 'absolute',
    top: -12,
    right: -12,
    backgroundColor: '#AFF2E0',
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
  },
  badgeText: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 18,
    color: '#1A2253',
    fontWeight: 'bold',
  },
  backButton: {
    backgroundColor: 'transparent',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    borderRadius: 10,
    paddingVertical: 20,
    paddingHorizontal: 40,
    marginTop: 40,
    zIndex: 1,
  },
  backButtonText: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 20,
    color: '#FFFFFF',
    textAlign: 'center',
    fontWeight: 'bold',
  },
});

export default GerirEntradasScreen;
