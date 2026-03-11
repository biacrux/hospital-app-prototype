import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Image, ScrollView } from "react-native";

export default function RemoverServico() {
  //  5 serviços de teste
  const [servicos, setServicos] = useState([
    { id: 1, nome: "Cardiologia", hospital: "Hospital São Lucas", criada: "2025-10-20" },
    { id: 2, nome: "Pediatria", hospital: "Hospital Infantil", criada: "2025-09-11" },
    { id: 3, nome: "Radiologia", hospital: "Clínica Central", criada: "2025-08-05" },
    { id: 4, nome: "Urgências", hospital: "Hospital Geral", criada: "2025-07-29" },
    { id: 5, nome: "Oncologia", hospital: "Instituto Vida", criada: "2025-06-18" },
  ]);

  //  Função para remover um serviço
  const removerServico = (id) => {
    setServicos(servicos.filter((servico) => servico.id !== id));
  };

  return (
    <View style={styles.container}>
      {/* Header com logo e perfil */}
      <View style={styles.header}>
        <Image
          source={require("../assets/logo.png")} 
          style={styles.logo}
        />
        <View style={styles.perfilContainer}>
          <Image
            source={require("../assets/perfil.jpg")}
            style={styles.perfilFoto}
          />
          <Text style={styles.username}>Fulano</Text>
        </View>
      </View>

      <Text style={styles.titulo}>Remover Serviço</Text>

      <ScrollView style={styles.scroll}>
        {servicos.map((servico) => (
          <View key={servico.id} style={styles.card}>
            <Text style={styles.texto}>Nome: {servico.nome}</Text>
            <Text style={styles.texto}>Hospital: {servico.hospital}</Text>
            <Text style={styles.texto}>Criada: {servico.criada}</Text>

            <TouchableOpacity
              style={styles.botaoRemover}
              onPress={() => removerServico(servico.id)}
            >
              <Text style={styles.textoBotao}>Remover</Text>
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#2F365F",
    alignItems: "center",
  },
  header: {
    width: "100%",
    backgroundColor: "#A2E4E4",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  logo: {
     width: 80,
    height: 80,
    borderRadius: 10,
  },
  perfilContainer: {
    alignItems: "center",
  },
  perfilFoto: {
    width: 80,
    height: 80,
    borderRadius: 50,
  },
  username: {
    fontSize: 12,
    color: "#000",
    marginTop: 2,
  },
  titulo: {
    color: "#A2E4E4",
    fontSize: 20,
    fontWeight: "bold",
    marginVertical: 15,
  },
  scroll: {
    width: "100%",
  },
  card: {
    backgroundColor: "#A2E4E4",
    marginHorizontal: 20,
    marginBottom: 15,
    borderRadius: 15,
    padding: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  texto: {
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 6,
  },
  botaoRemover: {
    backgroundColor: "#000",
    borderRadius: 25,
    paddingVertical: 8,
    alignSelf: "center",
    width: 100,
    marginTop: 10,
  },
  textoBotao: {
    color: "white",
    textAlign: "center",
    fontWeight: "bold",
  },
});