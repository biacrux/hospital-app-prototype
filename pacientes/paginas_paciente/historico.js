import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View, Image, TouchableOpacity, Text, ScrollView } from 'react-native';

export default function Historico({navigation}) {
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
        <Text style={styles.text}>Histórico Clínico</Text>
      
        <View style={styles.quadrado}>
          <Text style={styles.text2}>Sinais Vitais</Text>
          <View style={styles.input}>
            <Text style={styles.textoInformacao}>---</Text>
          </View>

          <Text style={styles.text2}>Observações Enfermagem</Text>
          <View style={styles.input}>
            <Text style={styles.textoInformacao}>---</Text>
          </View>

          <Text style={styles.text2}>Observações Médicas</Text>
          <View style={styles.input}>
            <Text style={styles.textoInformacao}>---</Text>
          </View>

          <Text style={styles.text2}>Medicamentos Administrados</Text>
          <View style={styles.input}>
            <Text style={styles.textoInformacao}>---</Text>
          </View>
        </View>

        <View  style={styles.footer}>
          <TouchableOpacity style={styles.botao_voltar}
          onPress={() => navigation.navigate('Login21')}>
            <Text style={styles.botao_voltar_text}>Voltar</Text>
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
    alignItems: 'center',
    justifyContent: 'flex-start',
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

  text: {
    color: 'white',
    fontSize: 44,
    fontWeight: '680',
    textAlign: 'center',
    padding: 25
  }, 

  quadrado: {
    width: '100%',
    justifyContent: 'flex-start',
    backgroundColor: 'rgba(235, 235, 243, 0.66)',
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 10
  },

  text2: {
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'left',
    padding: 5
  }, 

  input: {
    backgroundColor: '#1A2253',
    paddingVertical: 15,
    paddingHorizontal: 15,
    justifyContent: 'center',
    marginBottom: 15,
    borderRadius: 5
  },

  textoInformacao: {
    color: 'white',
    fontSize: 14,
  },

  scroll: {
    flexGrow: 1,
    paddingBottom: 30,
    paddingHorizontal: 15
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
    paddingHorizontal: 4
  },
  
  botao_voltar_text:{
    color: 'white',
    fontSize: 30,
    fontWeight: '600',
  },
});
