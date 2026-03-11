import React from 'react';
import { View, Text, StyleSheet, Image, ScrollView } from 'react-native';
import { useFonts } from 'expo-font';
import Header from './Header';

const WelcomeScreen = ({ navigateTo }) => {
  const [fontsLoaded] = useFonts({
    'KronaOne-Regular': require('../imagens/KronaOne-Regular.ttf'),
  });

  if (!fontsLoaded) {
    return null;
  }

  return (
    <ScrollView style={styles.container}>
      <Header 
        userName="Dr. Fulano" 
        onMenuPress={() => navigateTo('Home')} 
        onLogoPress={() => navigateTo('Home')}
        onUserPress={() => navigateTo('EditarPerfil')}
      />

      <View style={styles.mainSection}>
   
        <Image source={require('../imagens/medicos.png')} style={styles.backgroundImage} />
      
        <View style={styles.overlay} />
    
        <View style={styles.welcomeFrame}>
      
          <View style={styles.backgroundTextContainer}>
            <Text style={styles.backgroundText}>IMPORTANTE{'\n'}PRA GENTE.</Text>
          </View>
          
          <View style={styles.welcomeTextContainer}>
            <Text style={styles.welcomeText}>Bem-vindo,{'\n'}dr. Fulano.</Text>
          </View>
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
  mainSection: {
    flex: 1,
    position: 'relative',
    minHeight: 600,
  },
  backgroundImage: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  overlay: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(26, 34, 83, 0.6)',
  },
  welcomeFrame: {
    flex: 1,
    margin: 20,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    borderRadius: 10,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 500,
  },
  backgroundTextContainer: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    opacity: 0.2,
  },
  backgroundText: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 40,
    color: '#FFFFFF',
    textAlign: 'center',
    fontWeight: 'bold',
    letterSpacing: 2,
  },
  welcomeTextContainer: {
    zIndex: 2,
    padding: 20,
  },
  welcomeText: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 28,
    color: '#FFFFFF',
    textAlign: 'center',
    fontWeight: 'bold',
    lineHeight: 35,
  },
});

export default WelcomeScreen;
