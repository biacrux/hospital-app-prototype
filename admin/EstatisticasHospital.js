import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  RefreshControl
} from "react-native";
import { getEstatisticasHospital } from "./services/AdminHospitalService";

export default function EstatisticasHospital({ navigation }) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [estatisticas, setEstatisticas] = useState(null);

  useEffect(() => {
    carregarEstatisticas();
  }, []);

  const carregarEstatisticas = async () => {
    try {
      setLoading(true);
      const result = await getEstatisticasHospital();
      if (result.success) {
        setEstatisticas(result.estatisticas);
      } else {
        console.error("Erro ao carregar estatísticas:", result.error);
      }
    } catch (error) {
      console.error("Erro ao carregar estatísticas:", error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await carregarEstatisticas();
    setRefreshing(false);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#a7f3d0" />
        <Text style={styles.loadingText}>Carregando estatísticas...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* HEADER */}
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
          <Text style={styles.profileName}>Admin</Text>
        </View>
      </View>

      {/* TÍTULO */}
      <View style={styles.titleContainer}>
        <Text style={styles.title}>Estatísticas do Hospital</Text>
      </View>

      <ScrollView 
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {estatisticas && (
          <>
            {/* RESUMO GERAL */}
            <View style={styles.summaryContainer}>
              <Text style={styles.sectionTitle}>Resumo Geral</Text>
              
              <View style={styles.summaryGrid}>
                <View style={styles.summaryCard}>
                  <Text style={styles.summaryNumber}>{estatisticas.totalSecoes}</Text>
                  <Text style={styles.summaryLabel}>Seções</Text>
                </View>
                
                <View style={styles.summaryCard}>
                  <Text style={styles.summaryNumber}>{estatisticas.secoesAtivas}</Text>
                  <Text style={styles.summaryLabel}>Ativas</Text>
                </View>
                
                <View style={styles.summaryCard}>
                  <Text style={styles.summaryNumber}>{estatisticas.totalLeitos}</Text>
                  <Text style={styles.summaryLabel}>Leitos Total</Text>
                </View>
                
                <View style={styles.summaryCard}>
                  <Text style={styles.summaryNumber}>{estatisticas.leitosOcupados}</Text>
                  <Text style={styles.summaryLabel}>Ocupados</Text>
                </View>
              </View>

              <View style={styles.occupancyBar}>
                <Text style={styles.occupancyLabel}>
                  Ocupação Geral: {estatisticas.percentualOcupacaoGeral}%
                </Text>
                <View style={styles.progressBar}>
                  <View 
                    style={[
                      styles.progressFill, 
                      { 
                        width: `${estatisticas.percentualOcupacaoGeral}%`,
                        backgroundColor: estatisticas.percentualOcupacaoGeral > 80 
                          ? '#EF4444' 
                          : estatisticas.percentualOcupacaoGeral > 60 
                          ? '#F59E0B' 
                          : '#10B981'
                      }
                    ]}
                  />
                </View>
              </View>
            </View>

            {/* OCUPAÇÃO POR SEÇÃO */}
            <View style={styles.sectionsContainer}>
              <Text style={styles.sectionTitle}>Ocupação por Seção</Text>
              
              {Object.entries(estatisticas.ocupacaoPorSecao).map(([nomeSecao, dados]) => (
                <View key={nomeSecao} style={styles.sectionCard}>
                  <View style={styles.sectionHeader}>
                    <Text style={styles.sectionName}>{nomeSecao}</Text>
                    <Text style={styles.sectionPercentage}>
                      {dados.percentualOcupacao}%
                    </Text>
                  </View>
                  
                  <View style={styles.sectionStats}>
                    <Text style={styles.sectionStat}>
                      Ocupados: {dados.ocupados}/{dados.total}
                    </Text>
                    <Text style={styles.sectionStat}>
                      Disponíveis: {dados.disponiveis}
                    </Text>
                  </View>
                  
                  <View style={styles.sectionProgressBar}>
                    <View 
                      style={[
                        styles.sectionProgressFill, 
                        { 
                          width: `${dados.percentualOcupacao}%`,
                          backgroundColor: dados.percentualOcupacao > 80 
                            ? '#EF4444' 
                            : dados.percentualOcupacao > 60 
                            ? '#F59E0B' 
                            : '#10B981'
                        }
                      ]}
                    />
                  </View>
                </View>
              ))}
            </View>
          </>
        )}

        {/* BOTÕES DE AÇÃO */}
        <View style={styles.actionsContainer}>
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => navigation?.navigate('GerirSecoes')}
          >
            <Text style={styles.actionButtonText}>Gerir Seções</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => navigation?.navigate('ConfigurarHospital')}
          >
            <Text style={styles.actionButtonText}>Configurar Hospital</Text>
          </TouchableOpacity>
        </View>

        {/* BOTÃO VOLTAR */}
        <View style={styles.footerContainer}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => navigation?.goBack()}
          >
            <Text style={styles.backButtonText}>← Voltar</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#1e2b59",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#1e2b59",
  },
  loadingText: {
    color: "#a7f3d0",
    fontSize: 16,
    marginTop: 10,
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
    borderRadius: 40,
    backgroundColor: "#ccc",
  },
  profileName: {
    color: "#1e2b59",
    fontWeight: "600",
    fontSize: 13,
    marginTop: 4,
  },
  titleContainer: {
    backgroundColor: "#2f3a60",
    width: "100%",
    paddingVertical: 15,
    alignItems: "center",
  },
  title: {
    color: "#a7f3d0",
    fontSize: 20,
    fontWeight: "bold",
  },
  content: {
    flex: 1,
  },
  summaryContainer: {
    margin: 20,
    backgroundColor: "#2f3a60",
    borderRadius: 12,
    padding: 16,
  },
  sectionTitle: {
    color: "#a7f3d0",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 16,
  },
  summaryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  summaryCard: {
    backgroundColor: "#1e2b59",
    borderRadius: 8,
    padding: 12,
    alignItems: "center",
    width: "48%",
    marginBottom: 8,
  },
  summaryNumber: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "bold",
  },
  summaryLabel: {
    color: "#a7f3d0",
    fontSize: 12,
    marginTop: 4,
  },
  occupancyBar: {
    marginTop: 10,
  },
  occupancyLabel: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 8,
  },
  progressBar: {
    height: 20,
    backgroundColor: "#1e2b59",
    borderRadius: 10,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 10,
  },
  sectionsContainer: {
    margin: 20,
    marginTop: 0,
  },
  sectionCard: {
    backgroundColor: "#2f3a60",
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  sectionName: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    flex: 1,
  },
  sectionPercentage: {
    color: "#a7f3d0",
    fontSize: 16,
    fontWeight: "bold",
  },
  sectionStats: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  sectionStat: {
    color: "#E2E8F0",
    fontSize: 12,
  },
  sectionProgressBar: {
    height: 8,
    backgroundColor: "#1e2b59",
    borderRadius: 4,
    overflow: "hidden",
  },
  sectionProgressFill: {
    height: "100%",
    borderRadius: 4,
  },
  actionsContainer: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  actionButton: {
    backgroundColor: "#a7f3d0",
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: "center",
    marginBottom: 12,
  },
  actionButtonText: {
    color: "#1e2b59",
    fontSize: 16,
    fontWeight: "bold",
  },
  footerContainer: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    alignItems: "center",
  },
  backButton: {
    backgroundColor: "#4A5568",
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 25,
  },
  backButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});
