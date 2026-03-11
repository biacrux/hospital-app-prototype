import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useFonts } from 'expo-font';
import Header from './Header';
import { getCurrentMedico } from '../services/AuthService';

const DarAltaScreen = ({ navigateTo, navigation }) => {
  const [medicoAtual, setMedicoAtual] = useState(null);

  useEffect(() => {
    carregarMedico();
  }, []);

  const carregarMedico = async () => {
    const medicoResult = await getCurrentMedico();
    if (medicoResult.success) {
      setMedicoAtual(medicoResult.medico);
    }
  };
  const [fontsLoaded] = useFonts({
    'KronaOne-Regular': require('../imagens/KronaOne-Regular.ttf'),
  });

  if (!fontsLoaded) {
    return null;
  }

  return (
    <ScrollView style={styles.container}>
      <Header 
        userName={medicoAtual?.nome || "Médico"} 
        onMenuPress={() => navigation ? navigation.navigate('Home') : navigateTo('Home')} 
        onLogoPress={() => navigation ? navigation.navigate('Home') : navigateTo('Home')}
        onUserPress={() => navigation ? navigation.navigate('EditarPerfil') : navigateTo('EditarPerfil')}
      />

      <View style={styles.titleContainer}>
        <Text style={styles.pageTitle}>Dados e Histórico</Text>
      </View>

      <View style={styles.mainCard}>
        <View style={styles.patientInfo}>
          <Text style={styles.infoText}>Nome:</Text>
          <Text style={styles.infoValue}>Joaquim Alves</Text>
          <Text style={styles.infoText}>Altura: 1.75m</Text>
          <Text style={styles.infoText}>Sangue tipo: B+</Text>
        </View>

        <View style={styles.statusSection}>
          <Text style={styles.statusText}>Status:</Text>
          <Text style={styles.statusValue}>ENTRADA REQUERIDA</Text>
          
          <TouchableOpacity style={styles.darAltaButton}>
            <Text style={styles.darAltaText}>Dar Alta</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity 
          style={styles.insertButton}
          onPress={() => navigateTo('InserirDadosHistorico')}
        >
          <Text style={styles.insertText}>Inserir Entrada no Histórico</Text>
        </TouchableOpacity>

        <View style={styles.historySection}>
          <Text style={styles.historyTitle}>Data e hora de Entrada</Text>
          
          <View style={styles.historyEntry}>
            <Text style={styles.historyDate}>22/04/22 15:32</Text>
            <Text style={styles.historyInfo}>Peso: 130kg</Text>
            <Text style={styles.historyInfo}>Pressão: 15/10</Text>
            <Text style={styles.historyInfo}>Seção</Text>
            <Text style={styles.historyInfo}>05</Text>
            <Text style={styles.historyInfo}>Serviço</Text>
            <Text style={styles.historyService}>Cirurgia Bariátrica</Text>
            <Text style={styles.historyInfo}>OBSERVAÇÕES</Text>
            <Text style={styles.historyObs}>xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx{'\n'}xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx{'\n'}xxxxxxxxxxxxxxxxx</Text>
          </View>

          <View style={styles.separator} />

          <View style={styles.historyEntry}>
            <Text style={styles.historyDate}>10/09/24 15:31</Text>
            <Text style={styles.historyInfo}>Peso: 90kg</Text>
            <Text style={styles.historyInfo}>Pressão: 12/08</Text>
            <Text style={styles.historyInfo}>Seção</Text>
            <Text style={styles.historyInfo}>05</Text>
            <Text style={styles.historyInfo}>Serviço</Text>
            <Text style={styles.historyService}>Colonoscopia</Text>
            <Text style={styles.historyInfo}>OBSERVAÇÕES</Text>
            <Text style={styles.historyObs}>xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx{'\n'}xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx{'\n'}xxxxxxxxxxxxxxxxx</Text>
          </View>
        </View>

        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigateTo('DadosHistorico')}
        >
          <Text style={styles.backText}>Voltar</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1A2253',
  },
  titleContainer: {
    padding: 20,
  },
  pageTitle: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 24,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  mainCard: {
    backgroundColor: '#FFFFFF',
    margin: 20,
    borderRadius: 10,
    padding: 20,
  },
  patientInfo: {
    marginBottom: 20,
  },
  infoText: {
    fontSize: 16,
    color: '#000000',
    fontFamily: 'KronaOne-Regular',
  },
  infoValue: {
    fontSize: 16,
    color: '#000000',
    fontFamily: 'KronaOne-Regular',
    fontWeight: 'bold',
  },
  statusSection: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#1A2253',
    padding: 15,
    marginVertical: 20,
    alignItems: 'center',
  },
  darAltaButton: {
    backgroundColor: '#FFB6C1',
    paddingVertical: 10,
    paddingHorizontal: 30,
    borderRadius: 5,
    marginTop: 10,
  },
  darAltaText: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 16,
    color: '#000000',
  },
  insertButton: {
    backgroundColor: '#AFF2E0',
    paddingVertical: 15,
    borderRadius: 5,
    marginVertical: 10,
  },
  insertText: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 14,
    color: '#1A2253',
    textAlign: 'center',
  },
  backButton: {
    backgroundColor: '#1A2253',
    paddingVertical: 15,
    borderRadius: 5,
    marginTop: 20,
  },
  backText: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 18,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  historySection: {
    marginVertical: 10,
  },
  historyTitle: {
    fontSize: 12,
    color: '#000000',
    fontFamily: 'KronaOne-Regular',
    fontWeight: 'bold',
    marginBottom: 10,
  },
  historyEntry: {
    marginVertical: 10,
  },
  historyDate: {
    fontSize: 12,
    color: '#000000',
    fontFamily: 'KronaOne-Regular',
    fontWeight: 'bold',
    marginBottom: 5,
  },
  historyInfo: {
    fontSize: 10,
    color: '#000000',
    fontFamily: 'KronaOne-Regular',
    marginVertical: 1,
  },
  historyService: {
    fontSize: 10,
    color: '#000000',
    fontFamily: 'KronaOne-Regular',
    marginBottom: 5,
  },
  historyObs: {
    fontSize: 8,
    color: '#000000',
    fontFamily: 'KronaOne-Regular',
    marginTop: 3,
  },
  separator: {
    height: 2,
    backgroundColor: '#1A2253',
    marginVertical: 15,
  },
});

export default DarAltaScreen;
