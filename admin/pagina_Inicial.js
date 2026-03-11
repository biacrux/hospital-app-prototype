import React from "react";
import { View, Image, TouchableOpacity, Linking, StyleSheet, Text } from "react-native";

export default function LoginScreen() {
  const phoneNumber = "+351900000000"; // o número do hospital
  const email = "contato@hospital.com"; // email do hospital
  const address = "Hospital Central, Lisboa"; // endereço do hospital

  const handlePhonePress = () => {
    Linking.openURL(`tel:${phoneNumber}`);
  };

  const handleEmailPress = () => {
    Linking.openURL(`mailto:${email}`);
  };

  const handleMapPress = () => {
    const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
    Linking.openURL(mapUrl);
  };

  return (
    <View style={styles.container}>
      {/* LOGO */}
      <Image
        source={require("../assets/logo.png")}
        style={styles.logo}
        resizeMode="contain"
      />

      {/* BOTÃO LOGIN */}
      <TouchableOpacity style={styles.loginButton}>
        <Text style={styles.loginText}>Login</Text>
      </TouchableOpacity>

      {/* ÍCONES DE CONTATO */}
      <View style={styles.iconContainer}>
        <TouchableOpacity onPress={handlePhonePress}>
          <Text style={styles.icon}>📞</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={handleEmailPress}>
          <Text style={styles.icon}>✉️</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={handleMapPress}>
          <Text style={styles.icon}>📍</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#23395B",
    alignItems: "center",
    justifyContent: "center",
  },
  logo: {
    width: 150,
    height: 150,
    marginBottom: 30,
  },
  loginButton: {
    backgroundColor: "#AEEEEE",
    paddingVertical: 12,
    paddingHorizontal: 50,
    borderRadius: 8,
    marginBottom: 60,
  },
  loginText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#000",
  },
  iconContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    width: "60%",
    position: "absolute",
    bottom: 40,
  },
  icon: {
    fontSize: 32,
  },
});