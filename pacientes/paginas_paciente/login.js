import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, TouchableOpacity, View, ImageBackground } from 'react-native';

export default function Login({ navigation }) {
  return (
    <ImageBackground
      source={require('../imagens/image_backgrd.jpeg')}
      style={styles.imageBackground}
      resizeMode="contain"
    >
      <View style={styles.overlay} />

      <View style={styles.container}>
        <TouchableOpacity
          style={styles.botao_login}
          onPress={() => navigation.navigate('Login2')}
        >
          <Text style={styles.botao_login_text}>Login</Text>
        </TouchableOpacity>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  imageBackground: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    height: '100%',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(26, 34, 83, 0.6)',
    pointerEvents: 'none', // permite cliques passarem
  },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botao_login: {
    backgroundColor: '#AFF2E0',
    paddingVertical: 10,
    paddingHorizontal: 130,
    borderRadius: 3,
  },
  botao_login_text: {
    color: 'black',
    fontSize: 14,
  },
});
