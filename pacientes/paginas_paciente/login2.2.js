import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View, Image, TouchableOpacity, Text, ScrollView, ImageBackground } from 'react-native';

export default function Login22({navigation}) {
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
            onPress={() => navigation.navigate('Ocorrencias')}>
              <Text style={styles.menuText}>Ocorrencias</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuButton}
             onPress={() => navigation.navigate('Pedidos')}>
              <Text style={styles.menuText}>Pedidos</Text>
            </TouchableOpacity>

             <TouchableOpacity style={styles.menuButton}
              onPress={() => navigation.navigate('MensagemDireta')}>
              <Text style={styles.menuText}>Mensagens Diretas</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.footer}>
            <TouchableOpacity style={styles.menuButton}
             onPress={() => navigation.navigate('Navbar2')}>
              <Text style={styles.menuText}>Voltar</Text>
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
    paddingVertical: 200,
  },

  scroll: {
    alignItems: 'center',
  }
});
