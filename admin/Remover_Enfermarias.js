import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, FlatList, Image } from "react-native";

export default function RemoverEnfermarias() {
  // Dados de teste
  const [enfermarias, setEnfermarias] = useState([
    { id: "1", enfermaria: "A1", servico: "Pediatria", piso: "1º", capacidade: 8 },
    { id: "2", enfermaria: "B3", servico: "Cardiologia", piso: "2º", capacidade: 10 },
    { id: "3", enfermaria: "C2", servico: "Ortopedia", piso: "3º", capacidade: 6 },
    { id: "4", enfermaria: "D1", servico: "Urgência", piso: "Térreo", capacidade: 12 },
    { id: "5", enfermaria: "E4", servico: "Maternidade", piso: "4º", capacidade: 9 },
  ]);

  const removerEnfermaria = (id) => {
    setEnfermarias(enfermarias.filter((item) => item.id !== id));
  };

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <Text style={styles.text}>Enfermaria: {item.enfermaria}</Text>
      <Text style={styles.text}>Serviço: {item.servico}</Text>
      <Text style={styles.text}>Piso: {item.piso}</Text>
      <Text style={styles.text}>Capacidade: {item.capacidade}</Text>

      <TouchableOpacity
        style={styles.removeButton}
        onPress={() => removerEnfermaria(item.id)}
      >
        <Text style={styles.removeButtonText}>Remover</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header com logo e perfil */}
      <View style={styles.header}>
        <Image source={require("../assets/logo.png")} style={styles.logo} />
        <View style={styles.profileContainer}>
          <Image source={require("../assets/perfil.jpg")} style={styles.profileImage} />
          <Text style={styles.profileName}>Fulano</Text>
        </View>
      </View>

      <View style={styles.content}>
        <Text style={styles.title}>Remover Enfermarias</Text>
        <FlatList
          data={enfermarias}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#EAEAEA",
  },
  header: {
    backgroundColor: "#A0EFD0",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 10,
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
    marginRight: 5,
  },
  profileName: {
    color: "#000",
    fontWeight: "bold",
  },
  content: {
    flex: 1,
    backgroundColor: "#34495E",
    padding: 15,
  },
  title: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 20,
    textAlign: "center", 
  },
  list: {
    paddingBottom: 20,
  },
  card: {
    backgroundColor: "#AEEEEE",
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
  },
  text: {
    color: "#000",
    fontSize: 16,
    marginBottom: 5,
  },
  removeButton: {
    backgroundColor: "#000",
    alignSelf: "center",
    paddingVertical: 6,
    paddingHorizontal: 20,
    borderRadius: 20,
    marginTop: 10,
  },
  removeButtonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
});

