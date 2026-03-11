import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, TouchableHighlight, ScrollView } from 'react-native';
import { useFonts } from 'expo-font';
import Header from './Header';
import { getCurrentMedico } from '../services/AuthService';

const CadastroHomeScreen = ({ navigateTo, navigation }) => {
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

  // Render content even if fonts haven't loaded yet (fallback to system font)
  // This prevents blank screen on web

  return (
   <ScrollView style={styles.container}>
    <Header 
      userName={medicoAtual?.nome || "Médico"} 
      onMenuPress={() => navigation ? navigation.navigate('Home') : navigateTo('Home')} 
      onLogoPress={() => navigation ? navigation.navigate('Home') : navigateTo('Home')}
      onUserPress={() => navigation ? navigation.navigate('EditarPerfil') : navigateTo('EditarPerfil')}
    />

      <View style={styles.titleContainer}>
        <Text style={styles.title}>Pacientes</Text>
      </View>

      <View style={styles.mainSection}>
        <Image source={require('../imagens/medicos.png')} style={styles.backgroundImage} />
        <View style={styles.overlay} />

        <View style={styles.buttonsContainer}>
          <TouchableHighlight underlayColor="#F2AFE6"  style={styles.touchableHighlight}
          onPress={() => navigation ? navigation.navigate('PesquisarPaciente') : navigateTo('PesquisarPaciente')}>
            <Text style={styles.buttonTextSpecial} color="black">Pesquisar Paciente</Text>
          </TouchableHighlight>
          
          <View style={styles.buttonRow}>
            <TouchableOpacity 
              style={[styles.actionButton, styles.buttonWithBadge]}
              onPress={() => navigation ? navigation.navigate('Requisicoes') : navigateTo('Requisicoes')}
            >
              <Text style={styles.buttonText}>Pedidos</Text>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>4</Text>
              </View>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.actionButton, styles.buttonWithBadge]}
              onPress={() => navigation ? navigation.navigate('MensagensMedico') : navigateTo('MensagensMedico')}
            >
              <Text style={styles.buttonText}>Mensagens</Text>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>5</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>
     
        <View style={styles.backButtonContainer}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => navigation ? navigation.navigate('Home') : navigateTo('Home')}
          >
            <Text style={styles.backButtonText}>Voltar</Text>
          </TouchableOpacity>
        </View>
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 40,
  },
  logo: {
    width: 100,
    height: 50,
    resizeMode: 'contain',
  },
  menuButton: {
    padding: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },
  hamburgerLine: {
    width: 25,
    height: 3,
    backgroundColor: '#1A2253',
    marginVertical: 2,
  },
  userName: {
    fontFamily: 'KronaOne-Regular, Arial, sans-serif',
    fontSize: 18,
    color: '#1A2253',
    fontWeight: 'bold',
  },
  titleContainer: {
    padding: 20,
  },
  title: {
    fontFamily: 'KronaOne-Regular, Arial, sans-serif',
    fontSize: 32,
    color: '#FFFFFF',
    textAlign: 'center',
    fontWeight: 'bold',
  },
  mainSection: {
    flex: 1,
    position: 'relative',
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
  buttonsContainer: {
    flex: 1,
    paddingHorizontal: 20,
    paddingVertical: 40,
    zIndex: 1,
  },
  actionButton: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    paddingVertical: 20,
    paddingHorizontal: 30,
    marginVertical: 10,
    borderRadius: 8,
    position: 'relative',
  },
  buttonText: {
    fontFamily: 'KronaOne-Regular, Arial, sans-serif',
    fontSize: 18,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  buttonTextSpecial: {
    fontFamily: 'KronaOne-Regular, Arial, sans-serif',
    fontSize: 18,
    color: '#1A2253',
    textAlign: 'center',
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  buttonWithBadge: {
    flex: 1,
    marginHorizontal: 5,
  },
  badge: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#AFF2E0',
    width: 25,
    height: 25,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    fontFamily: 'KronaOne-Regular, Arial, sans-serif',
    fontSize: 12,
    color: '#1A2253',
    fontWeight: 'bold',
  },
  backButtonContainer: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    zIndex: 1,
  },
  backButton: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 8,
  },
  backButtonText: {
    fontFamily: 'KronaOne-Regular, Arial, sans-serif',
    fontSize: 18,
    color: '#FFFFFF',
    textAlign: 'center',
  },

  touchableHighlight: {
    backgroundColor: 'white',  // ← Branco normal
    borderWidth: 2,
    borderColor: '#FFFFFF',
    paddingVertical: 20,
    paddingHorizontal: 30,
    marginVertical: 10,
    borderRadius: 8,
  },
});

export default CadastroHomeScreen;
