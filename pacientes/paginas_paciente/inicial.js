import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View, Image, TouchableOpacity, Text, ScrollView } from 'react-native';
import { logoutPaciente } from '../services/PacienteAuthService';

export default function Inicial({navigation}) {
  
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

        <Image 
          source={require('../imagens/image_backgrd.jpeg')}
          style={styles.bckg}
        />

         <View style={styles.menu}>
          <Text style={styles.menuText}>SOBRE A SIS CONSULTA</Text>
          <Text style={styles.menuText}>CONTATO</Text>
          <Text style={styles.menuText}>NOSSA MISSÃO</Text>
          <Text style={styles.menuText}>NOTÍCIAS</Text>
          <Text style={styles.menuText}>DOE</Text>
        </View>

        <View style={styles.footer}>
          <TouchableOpacity 
            style={styles.botao_logout}
            onPress={handleLogout}
          >
            <Text style={styles.botao_logout_text}>Sair da Conta</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
      <StatusBar style="light" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#1A2253",
  },

  navbar: {
    width: '100%',
    backgroundColor: '#b5f4e3ff',
    height: 70,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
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

  bckg:{
    width: '100%',
    height: 400, 
    resizeMode: 'cover', 
    marginBottom: 20,
  },

  menu: {
    width: '100%',
    paddingVertical: 20,
    alignItems: 'center',
  },

  menuText: {
    color: 'white',
    fontSize: 16,      
    fontWeight: '600',
    marginVertical: 15,
    textAlign: 'center',
  },

  footer: {
    width: '100%',
    backgroundColor: '#1A2253',
    height: 100,
    justifyContent: 'center',
    alignItems: 'center',
  },

  botao_voltar:{
    backgroundColor: 'transparent', 
    paddingVertical: 10,
    paddingHorizontal: 20
  },
  
  botao_voltar_text:{
    color: 'white',
    fontSize: 24, 
    fontWeight: '600',
  },

  scroll: {
    alignItems: 'center',
  },

  // Estilos para o botão de logout discreto no footer
  botao_logout: {
    backgroundColor: 'transparent', 
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 20,
  },
  
  botao_logout_text: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 14, 
    fontWeight: '400',
    textAlign: 'center',
  },
});
