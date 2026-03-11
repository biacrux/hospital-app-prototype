import React from "react";
import { View, Text, Image, TouchableOpacity, StyleSheet, ScrollView } from "react-native";

export default function Gerir_Hospital({ navigation }) {
  return (
    <View style={styles.container}>
     
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation?.navigate('MenuInitialAdmin')}>
          <Image
            source={require("../assets/logo.png")} 
            style={styles.logo}
          />
        </TouchableOpacity>

        <View style={styles.profileContainer}>
          <Image
            source={require("../assets/perfil.jpg")} 
            style={styles.profileImage}
          />
          <Text style={styles.profileName}>Fulano</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer}>
       
        <Text style={styles.title}>Gerir Hospital</Text>

    
        <TouchableOpacity 
          style={styles.button}
          onPress={() => navigation?.navigate('ConfigurarHospital')}
        >
          <Text style={styles.buttonText}>Configurar Hospital</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.button}
          onPress={() => navigation?.navigate('GerirSecoes')}
        >
          <Text style={styles.buttonText}>Gerir Seções e Leitos</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.button}
          onPress={() => navigation?.navigate('EstatisticasHospital')}
        >
          <Text style={styles.buttonText}>Estatísticas e Ocupação</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.button}>
          <Text style={styles.buttonText}>Gerir Serviços</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation?.goBack()}
        >
          <Text style={styles.backButtonText}>← Voltar</Text>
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
  },
  button: {
    width: 280,
    backgroundColor: "#a7f3d0",
    paddingVertical: 14,
    borderRadius: 50,
    alignItems: "center",
    marginBottom: 15,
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
  backButton: {
    backgroundColor: "#4A5568",
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 25,
    marginTop: 30,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 4,
  },
  backButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});