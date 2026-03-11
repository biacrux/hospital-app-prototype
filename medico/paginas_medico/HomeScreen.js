import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, ScrollView } from 'react-native';
import { useFonts } from 'expo-font';
import Header from './Header';
import { getCurrentMedico } from '../services/AuthService';
import { getPacientesDoMedico } from '../services/MedicoService';

const HomeScreen = ({ navigateTo, navigation }) => {
  // Estados para dados
  const [medicoLogado, setMedicoLogado] = useState(null);
  const [pacientes, setPacientes] = useState([]);
  const [loading, setLoading] = useState(true);

  const [fontsLoaded] = useFonts({
    'KronaOne-Regular': require('../imagens/KronaOne-Regular.ttf'),
  });

  // Carregar dados quando a tela abrir
  useEffect(() => {
    carregarDados();
  }, []);

  const carregarDados = async () => {
    try {
      setLoading(true);
      
      // Verificar médico logado
      const medicoResult = await getCurrentMedico();
      
      if (medicoResult.success && medicoResult.medico) {
        setMedicoLogado(medicoResult.medico);
        console.log('Médico logado no HomeScreen:', medicoResult.medico);
        
        // Buscar pacientes do médico
        const result = await getPacientesDoMedico(medicoResult.user.uid);
        
        if (result.success) {
          setPacientes(result.data);
          console.log(`Encontrados ${result.data.length} pacientes`);
        } else {
          console.log('Erro ao buscar pacientes:', result.error);
        }
      } else {
        console.warn('Médico não encontrado no HomeScreen');
      }
      
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Carregando...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Header 
        userName={medicoLogado?.nome || "Médico"} 
        onMenuPress={() => navigation ? navigation.navigate('CadastroHome') : navigateTo('CadastroHome')} 
        onLogoPress={() => navigation ? navigation.navigate('Home') : navigateTo('Home')}
        onUserPress={() => navigation ? navigation.navigate('EditarPerfil') : navigateTo('EditarPerfil')}
      />

      <View style={styles.centralSection}>
        <Image 
          source={require('../imagens/medicos.png')} 
          style={styles.doctorsImage}
        />
        <View style={styles.textOverlay}>
          <Text style={styles.motivationalText}>
            BEM-VINDO{'\n'}DR. {medicoLogado?.nome || 'MÉDICO'}{'\n'}
            {pacientes.length} PACIENTES
          </Text>
        </View>
      </View>

      <View style={styles.bottomMenu}>
        <TouchableOpacity 
          style={styles.menuItem}
          onPress={() => navigation ? navigation.navigate('PreEntrada') : navigateTo('PreEntrada')}
        >
          <Text style={styles.menuText}>PRÉ-ENTRADA DE PACIENTES</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.menuItem}   
          onPress={() => navigation ? navigation.navigate('CompletarDadosPaciente') : navigateTo('CompletarDadosPaciente')}
        >
          <Text style={styles.menuText}>COMPLETAR DADOS DE PACIENTES</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.menuItem}
          onPress={() => navigation ? navigation.navigate('GerirEntradasComplexa') : navigateTo('GerirEntradas')}
        >
          <Text style={styles.menuText}>GERIR ENTRADAS ({pacientes.length})</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.menuItem}
          onPress={() => navigation ? navigation.navigate('PesquisarPaciente') : navigateTo('PesquisarPaciente')}
        >
          <Text style={styles.menuText}>PESQUISAR PACIENTES</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.menuItem}
          onPress={() => navigation ? navigation.navigate('PacientesInternados') : navigateTo('PacientesInternados')}
        >
          <Text style={styles.menuText}>PACIENTES INTERNADOS</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.menuItem}
          onPress={() => navigation ? navigation.navigate('MensagensMedico') : navigateTo('MensagensMedico')}
        >
          <Text style={styles.menuText}>MENSAGENS</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.menuItem}
          onPress={() => navigation ? navigation.navigate('GerirPedidos') : navigateTo('GerirPedidos')}
        >
          <Text style={styles.menuText}>GERIR PEDIDOS</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.menuItem}
          onPress={() => navigation ? navigation.navigate('EditarPerfil') : navigateTo('EditarPerfil')}
        >
          <Text style={styles.menuText}>EDITAR PERFIL</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.menuItem, styles.logoutMenuItem]}
          onPress={() => navigation ? navigation.navigate('LogoutMedico') : navigateTo('LogoutMedico')}
        >
          <Text style={[styles.menuText, styles.logoutText]}>TROCAR PERFIL</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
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
    width: 60,
    height: 60,
    resizeMode: 'contain',
  },
  menuButton: {
    padding: 10,
  },
  hamburgerLine: {
    width: 25,
    height: 3,
    backgroundColor: '#1A2253',
    marginVertical: 2,
  },
  centralSection: {
    position: 'relative',
    height: 400,
  },
  doctorsImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  textOverlay: {
    position: 'absolute',
    bottom: 50,
    left: 20,
  },
  motivationalText: {
    fontFamily: 'KronaOne-Regular, Arial, sans-serif',
    fontSize: 24,
    color: '#1A2253',
    fontWeight: 'bold',
    lineHeight: 30,
  },
  bottomMenu: {
    backgroundColor: '#1A2253',
    paddingVertical: 20,
    paddingHorizontal: 20,
    flex: 1,
  },
  menuItem: {
    paddingVertical: 25,
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(255, 255, 255, 0.2)',
  },
  menuText: {
    fontFamily: 'KronaOne-Regular, Arial, sans-serif',
  fontSize: 18,
  color: '#FFFFFF',
  textAlign: 'left',
  },
  loadingText: {
      fontSize: 18,
      textAlign: 'center',
      marginTop: 50,
      color: '#FFFFFF',
    },
  logoutMenuItem: {
    backgroundColor: 'rgba(255, 107, 107, 0.2)',
    borderRadius: 8,
    marginTop: 15,
  },
  logoutText: {
    color: '#FFB3B3',
  },
  });

  export default HomeScreen;


