import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useFonts } from 'expo-font';
import { logoutMedico } from '../services/AuthService';

const LogoutScreen = ({ navigation }) => {
  const [loggingOut, setLoggingOut] = useState(false);

  const [fontsLoaded] = useFonts({
    'KronaOne-Regular': require('../imagens/KronaOne-Regular.ttf'),
  });

  const handleLogoutDirect = async () => {
    console.log('LogoutScreen - Iniciando logout direto...');
    setLoggingOut(true);
    
    try {
      // Método 1: Logout via Firebase
      console.log('Tentativa 1: Logout via Firebase...');
      const result = await logoutMedico();
      console.log('Resultado logoutMedico:', result);
      
      if (result.success) {
        console.log('Firebase logout bem-sucedido, navegando...');
        navigation.reset({
          index: 0,
          routes: [{ name: 'PerfilSelector' }],
        });
        return;
      }
    } catch (error) {
      console.error('Erro no método 1:', error);
    }
    
    try {
      // Método 2: Navegação forçada
      console.log('Tentativa 2: Navegação forçada...');
      navigation.reset({
        index: 0,
        routes: [{ name: 'PerfilSelector' }],
      });
      return;
    } catch (error) {
      console.error('Erro no método 2:', error);
    }
    
    try {
      // Método 3: Navegação simples
      console.log('Tentativa 3: Navegação simples...');
      navigation.navigate('PerfilSelector');
      return;
    } catch (error) {
      console.error('Erro no método 3:', error);
    }
    
    // Método 4: Fallback - reload da página
    console.log('Tentativa 4: Reload da página...');
    if (typeof window !== 'undefined' && window.location) {
      window.location.reload();
    }
    
    setLoggingOut(false);
  };

  // Função original mantida para o useEffect
  const handleLogout = async () => {
    handleLogoutDirect();
  };


   useEffect(() => {
     // Mostrar o alert automaticamente quando a tela abrir
     handleLogout();
   }, []);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Sistema Hospitalar</Text>
        
         {loggingOut ? (
           <View style={styles.loadingContainer}>
             <ActivityIndicator size="large" color="#AFF2E0" />
             <Text style={styles.loadingText}>Fazendo logout...</Text>
             <Text style={styles.loadingSubtext}>Redirecionando para seleção de perfil</Text>
           </View>
         ) : (
          <View style={styles.optionsContainer}>
            <Text style={styles.question}>Deseja trocar de perfil?</Text>
            
            <TouchableOpacity 
              style={styles.logoutButton}
              onPress={handleLogoutDirect}
            >
               <Text style={styles.logoutButtonText}>Voltar à Seleção de Perfil</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.cancelButton}
              onPress={() => {
                console.log('LogoutScreen - Botão continuar pressionado');
                try {
                  navigation.goBack();
                } catch (error) {
                  console.log('Erro no goBack, tentando navegar para Home...');
                  navigation.navigate('Home');
                }
              }}
            >
              <Text style={styles.cancelButtonText}>Continuar como Médico</Text>
            </TouchableOpacity>
          </View>
        )}
        
        <TouchableOpacity 
          style={styles.emergencyButton}
          onPress={() => {
            console.log('Botão de emergência pressionado');
            try {
              window.location.href = '/';
            } catch (error) {
              navigation.navigate('PerfilSelector');
            }
          }}
        >
          <Text style={styles.emergencyText}>Emergência: Voltar ao Início</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1A2253',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    backgroundColor: '#FFFFFF',
    padding: 30,
    borderRadius: 15,
    width: '90%',
    maxWidth: 400,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  title: {
    fontSize: 24,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
    textAlign: 'center',
    marginBottom: 30,
  },
  question: {
    fontSize: 18,
    color: '#1A2253',
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 24,
  },
  optionsContainer: {
    width: '100%',
    alignItems: 'center',
  },
  logoutButton: {
    backgroundColor: '#FF6B6B',
    paddingVertical: 15,
    paddingHorizontal: 25,
    borderRadius: 10,
    width: '100%',
    marginBottom: 15,
  },
  logoutButtonText: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: 'bold',
    textAlign: 'center',
  },
  cancelButton: {
    backgroundColor: '#AFF2E0',
    paddingVertical: 15,
    paddingHorizontal: 25,
    borderRadius: 10,
    width: '100%',
  },
  cancelButtonText: {
    fontSize: 16,
    color: '#1A2253',
    fontWeight: 'bold',
    textAlign: 'center',
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  loadingText: {
    fontSize: 18,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
    marginTop: 15,
    textAlign: 'center',
  },
   loadingSubtext: {
     fontSize: 14,
     color: '#666',
     marginTop: 10,
     textAlign: 'center',
   },
   emergencyButton: {
     backgroundColor: '#FFA500',
     paddingVertical: 12,
     paddingHorizontal: 20,
     borderRadius: 8,
     marginTop: 20,
   },
   emergencyText: {
     fontSize: 12,
     color: '#FFFFFF',
     fontWeight: 'bold',
     textAlign: 'center',
   },
 });

export default LogoutScreen;
