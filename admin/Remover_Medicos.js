import React, { useState } from "react";
import { View, Text, TouchableOpacity, Image, FlatList, StyleSheet } from "react-native";

export default function RemoverMedicos() {
  // Dados de teste
  const [medicos, setMedicos] = useState([
    { id: "1", numero: "001", especializacao: "Cardiologia", servico: "Urgência", licenca: "MED1234" },
    { id: "2", numero: "002", especializacao: "Pediatria", servico: "Pediátrico", licenca: "MED5678" },
    { id: "3", numero: "003", especializacao: "Ortopedia", servico: "Traumatologia", licenca: "MED9012" },
    { id: "4", numero: "004", especializacao: "Neurologia", servico: "Neuro", licenca: "MED3456" },
  ]);

  const removerMedico = (id) => {
    setMedicos(medicos.filter((item) => item.id !== id));
  };

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <Text style={styles.text}>Número: {item.numero}</Text>
      <Text style={styles.text}>Especialização: {item.especializacao}</Text>
      <Text style={styles.text}>Serviço: {item.servico}</Text>
      <Text style={styles.text}>N_Licença: {item.licenca}</Text>

      <TouchableOpacity style={styles.removeButton} onPress={() => removerMedico(item.id)}>
        <Text style={styles.removeButtonText}>Remover</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Cabeçalho */}
      <View style={styles.header}>
        <Image source={require("../assets/logo.png")} style={styles.logo} />
        <View style={styles.profileContainer}>
          <Image source={require("../assets/perfil.jpg")} style={styles.profilePic} />
          <Text style={styles.username}>Fulano</Text>
        </View>
      </View>

      {/* Título */}
      <View style={styles.titleContainer}>
        <Text style={styles.title}>Remover Médicos</Text>
      </View>

      {/* Lista */}
      <FlatList
        data={medicos}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#34495E",
  },
  header: {
    backgroundColor: "#A0EFD0",
    width: "100%",
    height: 90,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 10,
  },
  logo: {
    width: 80,
    height: 80,
    resizeMode: "contain",
  },
  profileContainer: {
    alignItems: "center",
  },
  profilePic: {
    width: 80,
    height: 80,
    borderRadius: 50,
    marginBottom: 3,
  },
  username: {
    fontSize: 12,
    color: "#000",
    fontWeight: "600",
  },
  titleContainer: {
    backgroundColor: "#34495E",
    width: "100%",
    paddingVertical: 10,
    alignItems: "center",
  },
  title: {
    color: "#A0EFD0",
    fontSize: 18,
    fontWeight: "bold",
  },
  list: {
    padding: 15,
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
