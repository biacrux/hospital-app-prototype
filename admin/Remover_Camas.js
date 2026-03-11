import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, FlatList, Image } from "react-native";

export default function RemoverCamas() {
  // Dados de teste
  const [camas, setCamas] = useState([
    { id: "1", numero: "C01", enfermaria: "A1", estado: "Ocupada" },
    { id: "2", numero: "C02", enfermaria: "A1", estado: "Livre" },
    { id: "3", numero: "B15", enfermaria: "B3", estado: "Em Limpeza" },
    { id: "4", numero: "D05", enfermaria: "D1", estado: "Ocupada" },
    { id: "5", numero: "E07", enfermaria: "E4", estado: "Reservada" },
  ]);

  const removerCama = (id) => {
    setCamas(camas.filter((item) => item.id !== id));
  };

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <Text style={styles.text}>Número: {item.numero}</Text>
      <Text style={styles.text}>Enfermaria: {item.enfermaria}</Text>
      <Text style={styles.text}>Estado: {item.estado}</Text>

      <TouchableOpacity
        style={styles.removeButton}
        onPress={() => removerCama(item.id)}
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

      {/* Conteúdo */}
      <View style={styles.content}>
        <Text style={styles.title}>Remover Camas</Text>
        <FlatList
          data={camas}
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
    textAlign: "center",
    marginBottom: 20,
  },
  list: {
    paddingBottom: 20,
  },
  card: {
    backgroundColor: "#A0EFD0",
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
    backgroundColor: "#000000",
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
