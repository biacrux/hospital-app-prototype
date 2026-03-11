import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ScrollView,
  StyleSheet,
  Image,
} from "react-native";

const pacientesData = [
  {
    id: "1",
    nome: "Lucas Silva",
    email: "lucas.silva@gmail.com",
    tel: "912345678",
    nnu: "NNU001",
    dataNasc: "14/08/2000",
    historico: [
      {
        data: "25/08/2025",
        assunto: "Consulta de rotina",
        resumo: [
          "Verificação de pressão arterial",
          "Exames laboratoriais pedidos",
          "Orientação sobre alimentação",
        ],
      },
      {
        data: "25/01/2024",
        assunto: "Check-up anual",
        resumo: ["Exames normais", "Boa evolução", "Nova consulta em 6 meses"],
      },
    ],
  },
  {
    id: "2",
    nome: "Lucas Lima",
    email: "lucas.lima@gmail.com",
    tel: "934567890",
    nnu: "NNU002",
    dataNasc: "02/03/1999",
    historico: [
      {
        data: "10/02/2025",
        assunto: "Dor de cabeça",
        resumo: ["Prescrito analgésico", "Acompanhamento recomendado"],
      },
      {
        data: "05/12/2024",
        assunto: "Gripe",
        resumo: [
          "Repouso de 3 dias",
          "Prescrito xarope",
          "Melhoria esperada em 1 semana",
        ],
      },
    ],
  },
  {
    id: "3",
    nome: "Lucas Barbosa",
    email: "lucas.barbosa@gmail.com",
    tel: "967890123",
    nnu: "NNU003",
    dataNasc: "20/11/1998",
    historico: [
      {
        data: "15/10/2024",
        assunto: "Consulta dermatológica",
        resumo: [
          "Lesão benigna detectada",
          "Tratamento tópico iniciado",
          "Retorno em 2 semanas",
        ],
      },
    ],
  },
  {
    id: "4",
    nome: "Maria Costa",
    email: "maria.costa@gmail.com",
    tel: "965432189",
    nnu: "NNU004",
    dataNasc: "30/07/1995",
    historico: [
      {
        data: "01/06/2025",
        assunto: "Consulta ginecológica",
        resumo: [
          "Exames preventivos realizados",
          "Resultados dentro do esperado",
        ],
      },
      {
        data: "01/06/2024",
        assunto: "Rotina anual",
        resumo: ["Tudo normal", "Próxima consulta em 1 ano"],
      },
    ],
  },
  {
    id: "5",
    nome: "Pedro Almeida",
    email: "pedro.almeida@gmail.com",
    tel: "963258741",
    nnu: "NNU005",
    dataNasc: "10/10/1988",
    historico: [
      {
        data: "12/03/2025",
        assunto: "Consulta ortopédica",
        resumo: [
          "Dor no joelho esquerdo",
          "Solicitado exame de raio-x",
          "Recomendado fisioterapia",
        ],
      },
      {
        data: "05/09/2024",
        assunto: "Lesão esportiva",
        resumo: [
          "Pequena torção detectada",
          "Sem necessidade de cirurgia",
          "Repouso de 15 dias",
        ],
      },
    ],
  },
  {
    id: "6",
    nome: "Ana Ferreira",
    email: "ana.ferreira@gmail.com",
    tel: "932145678",
    nnu: "NNU006",
    dataNasc: "18/12/1992",
    historico: [
      {
        data: "08/04/2025",
        assunto: "Consulta de nutrição",
        resumo: [
          "Plano alimentar atualizado",
          "Recomendado aumento de ingestão proteica",
        ],
      },
      {
        data: "20/09/2024",
        assunto: "Check-up geral",
        resumo: ["Resultados dentro do normal", "Peso estável"],
      },
    ],
  },
];

export default function HistoricoPacientes({ navigation }) {
  const [search, setSearch] = useState("");
  const [selectedPaciente, setSelectedPaciente] = useState(null);

  const filtered = pacientesData.filter((p) =>
    p.nome.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <View style={styles.container}>
      {/* CABEÇALHO */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation?.navigate('MenuInitialAdmin')}>
          <Image source={require("../assets/logo.png")} style={styles.logo} />
        </TouchableOpacity>
        <View style={styles.profileContainer}>
          <Image
            source={require("../assets/perfil.jpg")}
            style={styles.profilePic}
          />
          <Text style={styles.username}>Fulano</Text>
        </View>
      </View>

      {/* CONTEÚDO PRINCIPAL */}
      {!selectedPaciente ? (
        <View style={styles.listContainer}>
          <Text style={styles.title}>Histórico Pacientes</Text>
          <TextInput
            style={styles.input}
            placeholder="Pesquisar paciente..."
            placeholderTextColor="#555"
            value={search}
            onChangeText={setSearch}
          />
          <FlatList
            data={filtered}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.card}
                onPress={() => setSelectedPaciente(item)}
              >
                <Text style={styles.cardText}>Nome: {item.nome}</Text>
                <Text style={styles.cardText}>Tel: {item.tel}</Text>
                <Text style={styles.cardText}>Email: {item.email}</Text>
              </TouchableOpacity>
            )}
          />
          
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => navigation?.goBack()}
          >
            <Text style={styles.backButtonText}>← Voltar ao Menu</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView style={styles.historyContainer}>
          <TouchableOpacity onPress={() => setSelectedPaciente(null)}>
            <Text style={styles.voltar}>← Voltar</Text>
          </TouchableOpacity>

          <View style={styles.infoCard}>
            <Text>Nome: {selectedPaciente.nome}</Text>
            <Text>Email: {selectedPaciente.email}</Text>
            <Text>Tel: {selectedPaciente.tel}</Text>
            <Text>DN: {selectedPaciente.dataNasc}</Text>
            <Text>NNU: {selectedPaciente.nnu}</Text>
          </View>

          {selectedPaciente.historico.map((item, i) => (
            <View key={i} style={styles.historicoCard}>
              <Text>Data: {item.data}</Text>
              <Text>Assunto: {item.assunto}</Text>
              <Text style={{ fontWeight: "bold", marginTop: 4 }}>RESUMO:</Text>
              {item.resumo.map((linha, j) => (
                <Text key={j}>• {linha}</Text>
              ))}
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#ccc",
  },
  header: {
    backgroundColor: "#A0EFD0",
    width: "100%",
    height: 90,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 10,
    marginTop: 0,
    position: "absolute",
    top: 0,
    zIndex: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 6,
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
  listContainer: {
    flex: 1,
    backgroundColor: "#34495E",
    marginTop: 100,
    marginHorizontal: 10,
    borderRadius: 10,
    padding: 10,
  },
  title: {
    color: "#A0EFD0",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 10,
  },
  input: {
    backgroundColor: "#ddd",
    borderRadius: 10,
    padding: 8,
    marginBottom: 10,
  },
  card: {
    backgroundColor: "#AEEEEE",
    padding: 10,
    borderRadius: 10,
    marginVertical: 5,
  },
  cardText: {
    fontWeight: "600",
    color: "#000",
  },
  historyContainer: {
    flex: 1,
    backgroundColor: "#34495E",
    marginTop: 100,
    marginHorizontal: 10,
    borderRadius: 10,
    padding: 10,
  },
  voltar: {
    color: "#A0EFD0",
    marginBottom: 10,
    fontWeight: "bold",
  },
  infoCard: {
    backgroundColor: "#AEEEEE",
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
  },
  historicoCard: {
    backgroundColor: "#AEEEEE",
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
  },
  backButton: {
    backgroundColor: "#4A5568",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 15,
  },
  backButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
});
