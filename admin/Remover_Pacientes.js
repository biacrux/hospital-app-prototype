import React, { useState } from "react";
import { View, Text, TouchableOpacity, Image, FlatList, StyleSheet } from "react-native";

export default function RemoverPacientes() {
  // Dados de teste
  const [pacientes, setPacientes] = useState([
    { id: "1", nome: "Ana Silva", tel: "912345678", email: "ana@email.com", nnu: "NNU1234", dataNascimento: "1995-04-12", ativo: true },
    { id: "2", nome: "Carlos Lima", tel: "913456789", email: "carlos@email.com", nnu: "NNU5678", dataNascimento: "1990-07-08", ativo: true },
    { id: "3", nome: "Maria Costa", tel: "914567890", email: "maria@email.com", nnu: "NNU9101", dataNascimento: "1988-10-21", ativo: true },
  ]);

  // Remover paciente
  const removerPaciente = (id) => {
    setPacientes(pacientes.filter((p) => p.id !== id));
  };

  // Ativar / Desativar paciente
  const toggleAtivo = (id) => {
    setPacientes(
      pacientes.map((p) =>
        p.id === id ? { ...p, ativo: !p.ativo } : p
      )
    );
  };

  const renderItem = ({ item }) => (
    <View style={[styles.card, !item.ativo && styles.cardInativo]}>
      <Text style={styles.text}>Nome: {item.nome}</Text>
      <Text style={styles.text}>Tel: {item.tel}</Text>
      <Text style={styles.text}>Email: {item.email}</Text>
      <Text style={styles.text}>NNU: {item.nnu}</Text>
      <Text style={styles.text}>Data Nascimento: {item.dataNascimento}</Text>

      <View style={styles.buttonContainer}>
        <TouchableOpacity style={styles.removeButton} onPress={() => removerPaciente(item.id)}>
          <Text style={styles.removeButtonText}>Remover</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.toggleButton, !item.ativo && styles.toggleButtonAtivo]}
          onPress={() => toggleAtivo(item.id)}
        >
          <Text style={styles.toggleButtonText}>
            {item.ativo ? "Desativar" : "Ativar"}
          </Text>
        </TouchableOpacity>
      </View>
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
        <Text style={styles.title}>Remover Pacientes</Text>
      </View>

      {/* Lista */}
      <FlatList
        data={pacientes}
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
  cardInativo: {
    opacity: 0.5, // escurece o cartão
  },
  text: {
    color: "#000",
    fontSize: 16,
    marginBottom: 5,
  },
  buttonContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginTop: 10,
  },
  removeButton: {
    backgroundColor: "#000",
    paddingVertical: 6,
    paddingHorizontal: 20,
    borderRadius: 20,
  },
  removeButtonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
  toggleButton: {
    backgroundColor: "blue",
    paddingVertical: 6,
    paddingHorizontal: 20,
    borderRadius: 20,
  },
  toggleButtonAtivo: {
    backgroundColor: "#2C3E50", // cor mais escura quando desativado
  },
  toggleButtonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
});

