import React from "react";
import { View, Text, Image, TouchableOpacity, StyleSheet, ScrollView } from "react-native";

export default function GerirCamas() {
  return (
    <View style={styles.container}>

      <View style={styles.header}>
        <Image
          source={require("../assets/logo.png")} 
          style={styles.logo}
        />

        <View style={styles.profileContainer}>
          <Image
            source={require("../assets/perfil.jpg")} 
            style={styles.profileImage}
          />
          <Text style={styles.profileName}>Fulano</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer}>
       
        <Text style={styles.title}>Gerir Camas</Text>

        
        <TouchableOpacity style={styles.button}>
          <Text style={styles.buttonText}>Adicionar</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.button}>
          <Text style={styles.buttonText}>Remover </Text>
        </TouchableOpacity>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#1e2b59",
    alignItems: "center",
  },
  header: {
    width: "100%",
    backgroundColor: "#a7f3d0",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  logo: {
    width: 80,
    height: 80,
    borderRadius: 8,
  },
  profileContainer: {
    alignItems: "center",
  },
  profileImage: {
    width: 80,
    height: 80,
    borderRadius: 50,
    backgroundColor: "#ccc",
  },
  profileName: {
    color: "#1e2b59",
    fontWeight: "600",
    fontSize: 13,
    marginTop: 4,
  },
  scrollContainer: {
    alignItems: "center",
    paddingVertical: 40,
  },
  title: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "600",
    marginBottom: 30,
    marginTop:70,
  },
  button: {
    width: 280,
    backgroundColor: "#a7f3d0",
    paddingVertical: 14,
    borderRadius: 50,
    alignItems: "center",
    marginBottom: 15,
    marginTop:20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 4,
  },
  buttonText: {
    color: "#1e2b59",
    fontSize: 16,
    fontWeight: "700",
  },
});