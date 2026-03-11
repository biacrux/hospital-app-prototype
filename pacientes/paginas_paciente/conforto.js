import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View, Image, TouchableOpacity, Text, ScrollView, TextInput } from 'react-native';

export default function Conforto({navigation}) {
  return (
    <View style={styles.container}>
      <View style={styles.navbar}>
        <TouchableOpacity
         onPress={() => navigation.navigate('Inicial')}>
        <Image source={require('../imagens/logo.png')} style={styles.logo} />
        </TouchableOpacity>
        <TouchableOpacity
         onPress={() => navigation.navigate('Navbar2')}>
          <Image source={require('../imagens/vetor.png')} style={styles.logo2} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}
       showsVerticalScrollIndicator={false}>
        <Text style={styles.text}>Conforto e Necessidade Básicas</Text>

        <View style={styles.quadrado}>
          
          <TouchableOpacity style={styles.input}>
            <Text style={styles.textoInformacao}>Pedir Almofada Extra</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.input}>
            <Text style={styles.textoInformacao}>Ajustar Temperatura do Quarto </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.input}>
            <Text style={styles.textoInformacao}>Pedir ajuda para ir para a WC</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.input}>
            <Text style={styles.textoInformacao}>Solicitar agua</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.botao_enviar}>
            <Text style={styles.textoInformacao}>Enviar</Text>
          </TouchableOpacity>

          <TouchableOpacity
           onPress={() => navigation.navigate('CentroAjuda')} >
            <Text style={styles.texto_clique}>Clique</Text>
          </TouchableOpacity>
          
          <Text style={styles.textoinf}>aqui e veja aqui a resposta ao seu pedido</Text>

        </View>

        <View style={styles.footer}>
          <TouchableOpacity style={styles.botao_voltar}
           onPress={() => navigation.navigate('Pedidos')}>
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
    backgroundColor: "#1A2253",
    alignItems: 'stretch',
    justifyContent: 'flex-start',
  },

  navbar: {
    width: '100%',
    height: 70,
    backgroundColor: '#b5f4e3ff',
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
    fontWeight: 'bold',
    textAlign: 'center',
    paddingVertical: 25,
  },

  quadrado: {
    width: '100%',
    backgroundColor: 'rgba(235, 235, 243, 0.66)',
    borderRadius: 10,
    paddingVertical: 15,
    paddingHorizontal: 15,
    marginBottom: 20,
  },

  input: {
    backgroundColor: '#1A2253',
    paddingVertical: 15,
    paddingHorizontal: 15,
    borderRadius: 5,
    marginBottom: 15,
    justifyContent: 'center',
  },

   ms: {
    backgroundColor: '#b5f4e3ff',
    paddingVertical: 15,
    paddingHorizontal: 15,
    marginBottom: 5,
    justifyContent: 'center',
  },

  text2: {
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 5,
  },

  textoInformacao: {
    color: 'white',
    fontSize: 14,
  },

  textoinf: {
    color: 'white',
    fontSize: 14,
     textAlign: 'center',
  },

  texto_clique: {
    color: 'red',
    fontSize: 14,
     textAlign: 'center',
  },

  botao_enviar: {
    backgroundColor: '#1A2253',
    paddingVertical:10,
    paddingHorizontal: 40,
    borderRadius: 10,
    marginTop: 10,
    alignSelf: 'flex-end',
    marginRight: 10,       
    borderColor: 'white',
  },

  scroll: {
    flexGrow: 1,
    paddingHorizontal: 15,
    paddingBottom: 30,
  },

  footer: {
    width: '100%',
    height: 100,
    backgroundColor: '#1A2253',
    justifyContent: 'center',
    alignItems: 'center',
  },

  botao_voltar: {
    backgroundColor: 'transparent',
    paddingVertical: 10,
    paddingHorizontal: 10,
  },

  botao_voltar_text: {
    color: 'white',
    fontSize: 30,
    fontWeight: '600',
  },
});
