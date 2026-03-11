import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { useFonts } from 'expo-font';

const Header = ({ userName = "Fulano", onMenuPress, onLogoPress, onUserPress }) => {
  const [fontsLoaded] = useFonts({
    'KronaOne-Regular': require('../imagens/KronaOne-Regular.ttf'),
  });

  // Render content even if fonts haven't loaded yet (fallback to system font)
  // This prevents blank screen on web

  return (
    <View style={styles.header}>
      <TouchableOpacity onPress={onLogoPress} style={styles.logoContainer}>
        <Image 
          source={require('../imagens/SIS consulta Pixelart V2 1.png')} 
          style={styles.logo}
        />
      </TouchableOpacity>
      <TouchableOpacity style={styles.menuButton} onPress={onMenuPress}>
        <View style={styles.hamburgerLine} />
        <View style={styles.hamburgerLine} />
        <View style={styles.hamburgerLine} />
      </TouchableOpacity>
      <TouchableOpacity onPress={onUserPress}>
        <Text style={styles.userName}>{userName}</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    backgroundColor: '#AFF2E0',
    height: 100,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 40,
  },
  logoContainer: {
    padding: 5,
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
});

export default Header;
