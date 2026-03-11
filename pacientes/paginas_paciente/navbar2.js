import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View, Image, TouchableOpacity, Text, ScrollView, ImageBackground } from 'react-native';
import { logoutPaciente } from '../services/PacienteAuthService';

export default function Navbar2({navigation}) {
  
  const handleLogout = async () => {
    try {
      const confirmLogout = confirm('Tem certeza de que deseja sair da conta?');
      
      if (confirmLogout) {
        console.log('Fazendo logout do paciente...');
        
        const result = await logoutPaciente();
        
        if (result.success) {
          alert('Logout realizado com sucesso!');
          // Navegar para a tela de seleção de perfil
          navigation.reset({
            index: 0,
            routes: [{ name: 'PerfilSelector' }],
          });
        } else {
          alert('Erro ao fazer logout: ' + result.error);
        }
      }
    } catch (error) {
      console.error('Erro no logout:', error);
      alert('Erro inesperado ao fazer logout. Tente novamente.');
    }
  };
  return (
    <ImageBackground
      source={require('../imagens/image_backgrd.jpeg')} 
      style={styles.imageBackground}
      resizeMode="cover"
    >

      <View style={styles.overlay} />

      <View style={styles.container}>

        <View style={styles.navbar}>
          <TouchableOpacity
          onPress={() => navigation.navigate('Inicial')}>
          <Image 
            source={require('../imagens/logo.png')}
            style={styles.logo}
          />
          </TouchableOpacity>
          <TouchableOpacity
          onPress={() => navigation.navigate('Navbar2')}>
            <Image 
              source={require('../imagens/vetor.png')}
              style={styles.logo2}
            />
          </TouchableOpacity>
        </View>

        <ScrollView 
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false} 
        >
          <View style={styles.menu}>
            <TouchableOpacity style={styles.menuButton}
            onPress={() => navigation.navigate('Perfil')}>
              <Text style={styles.menuText}>Perfil</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.menuButton}
            onPress={() => navigation.navigate('HistoricoClinico')}>
              <Text style={styles.menuText}>Histórico Clínico</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuButton}
            onPress={() => navigation.navigate('Pedidos')}>
              <Text style={styles.menuText}>Pedidos</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuButton}
            onPress={() => navigation.navigate('MensagemDireta')}>
              <Text style={styles.menuText}>Mensagens</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.footer}>
            <TouchableOpacity style={styles.menuButton}
            onPress={() => navigation.navigate('Inicial')}>
              <Text style={styles.menuText}>Voltar</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.logoutButtonDiscrete}
              onPress={handleLogout}
            >
              <Text style={styles.logoutTextDiscrete}>Sair da Conta</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
      <StatusBar style="light" />
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
  },

  navbar: {
    width: '100%',
    backgroundColor: '#b5f4e3ff',
    height: 70,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    zIndex: 10,
  },

  imageBackground: {
    flex: 1,
    width: '100%',
    height: '100%',
  },

  overlay: {
    ...StyleSheet.absoluteFillObject, 
    backgroundColor: 'rgba(26, 34, 83, 0.6)',
  },

  logo: {
    width: 80,
    height: 50,
    resizeMode: 'contain'
  },

  logo2: {
    width: 80,
    height: 50,
    resizeMode: 'contain'
  }, 

  menu: {
    width: '100%',
    paddingVertical: 40,
    alignItems: 'center',
  },

  menuButton: {
    width: '90%',
    paddingVertical: 20,
    borderRadius: 12,
    marginVertical: 12,
    alignItems: 'center',
  },

  menuText: {
    color: 'white',
    fontSize: 20,
    fontWeight: '500',
    textAlign: 'center',
  },

  footer: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: 150,
  },

  scroll: {
    alignItems: 'center',
  },

  // Estilos para o botão de logout discreto no footer
  logoutButtonDiscrete: {
    backgroundColor: 'transparent',
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 15,
    marginTop: 15,
    alignSelf: 'center',
  },

  logoutTextDiscrete: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 12,
    fontWeight: '400',
    textAlign: 'center',
  },
});
