import React, { useState, useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View, Image, TouchableOpacity, Text, ScrollView, Modal, FlatList, ActivityIndicator, Alert } from 'react-native';
import { auth, db } from '../../firebase';
import { collection, query, where, getDocs, orderBy, doc, getDoc } from 'firebase/firestore';

export default function Relatorios({ navigation }) {
  const [consultas, setConsultas] = useState([]);
  const [consultaSelecionada, setConsultaSelecionada] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [carregando, setCarregando] = useState(true);

  // Carregar consultas do usuário ao abrir a tela
  useEffect(() => {
    carregarConsultas();
  }, []);

  const carregarConsultas = async () => {
    try {
      const user = auth.currentUser;

      if (!user) {
        Alert.alert('Erro', 'Usuário não autenticado.');
        navigation.navigate('Login2');
        return;
      }

      // Buscar consultas do paciente na coleção "consultas"
      const consultasRef = collection(db, 'consultas');
      const q = query(
        consultasRef,
        where('pacienteUid', '==', user.uid)
        // Removido orderBy para evitar erro de índice - ordenação será feita no JavaScript
      );

      const querySnapshot = await getDocs(q);
      const consultasData = [];

      // Para cada consulta, buscar o nome do médico
      for (const docSnap of querySnapshot.docs) {
        const consultaData = {
          id: docSnap.id,
          ...docSnap.data(),
        };

        // Buscar nome do médico usando medicoResponsavel
        if (consultaData.medicoResponsavel) {
          try {
            const medicoDoc = await getDoc(doc(db, 'medicos', consultaData.medicoResponsavel));
            if (medicoDoc.exists()) {
              const medicoData = medicoDoc.data();
              // Assumindo que o médico tem campo "nome" ou "nomeCompleto"
              consultaData.medicoNome = medicoData.nome || medicoData.nomeCompleto || 'Médico não identificado';
            } else {
              consultaData.medicoNome = 'Médico não encontrado';
            }
          } catch (error) {
            console.error('Erro ao buscar médico:', error);
            consultaData.medicoNome = 'Erro ao carregar médico';
          }
        } else {
          consultaData.medicoNome = 'Médico não informado';
        }

        consultasData.push(consultaData);
      }

      // Ordenar consultas por data (mais recentes primeiro) - feito no JavaScript
      consultasData.sort((a, b) => {
        const dataA = a.data?.toDate?.() || a.dataEntrada?.toDate?.() || new Date(0);
        const dataB = b.data?.toDate?.() || b.dataEntrada?.toDate?.() || new Date(0);
        return dataB - dataA; // Ordem decrescente (mais recente primeiro)
      });

      setConsultas(consultasData);

      // Se tiver consultas, selecionar a mais recente automaticamente
      if (consultasData.length > 0) {
        setConsultaSelecionada(consultasData[0]);
      }

    } catch (error) {
      console.error('Erro ao carregar consultas:', error);
      Alert.alert('Erro', 'Não foi possível carregar os relatórios.');
    }

    setCarregando(false);
  };

  const formatarData = (data) => {
    // Se for um Timestamp do Firebase
    if (data && data.toDate) {
      return data.toDate().toLocaleDateString('pt-PT', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
    }
    // Se for uma string
    if (typeof data === 'string') {
      return new Date(data).toLocaleDateString('pt-PT');
    }
    return 'Data não disponível';
  };

  const formatarPrescricoes = (prescricoes) => {
    // Se for array
    if (Array.isArray(prescricoes)) {
      if (prescricoes.length === 0) {
        return 'Nenhum medicamento prescrito';
      }
      // Retorna lista numerada
      return prescricoes.map((med, index) => `${index + 1}. ${med}`).join('\n');
    }
    // Se for string
    if (typeof prescricoes === 'string') {
      return prescricoes;
    }
    return 'Nenhum medicamento prescrito';
  };

  const selecionarConsulta = (consulta) => {
    setConsultaSelecionada(consulta);
    setModalVisible(false);
  };

  if (carregando) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#b5f4e3ff" />
        <Text style={{ color: 'white', fontSize: 18, marginTop: 10 }}>Carregando relatórios...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.navbar}>
        <TouchableOpacity onPress={() => navigation.navigate('Inicial')}>
          <Image source={require('../imagens/logo.png')} style={styles.logo} />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => navigation.navigate('Navbar2')}>
          <Image source={require('../imagens/vetor.png')} style={styles.logo2} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.text}>Relatórios</Text>

        {consultas.length === 0 ? (
          // Caso não tenha consultas
          <View style={styles.semDados}>
            <Text style={styles.semDadosIcon}>📋</Text>
            <Text style={styles.semDadosText}>Nenhum relatório encontrado</Text>
            <Text style={styles.semDadosSubtext}>
              Você ainda não possui consultas registradas.
            </Text>
          </View>
        ) : (
          // Caso tenha consultas
          <View style={styles.quadrado}>
            
            {/* SELETOR DE DATA */}
            <Text style={styles.text2}>Data do Relatório</Text>
            <TouchableOpacity 
              style={styles.input} 
              onPress={() => setModalVisible(true)}
            >
              <Text style={styles.textoInformacao}>
                {consultaSelecionada 
                  ? formatarData(consultaSelecionada.data) 
                  : '-- Escolher Data --'} ▼
              </Text>
            </TouchableOpacity>

            {/* MÉDICO RESPONSÁVEL */}
            <Text style={styles.text2}>Médico Responsável</Text>
            <View style={[styles.input, styles.inputNaoEditavel]}>
              <Text style={styles.textoInformacao}>
                {consultaSelecionada?.medicoNome || 'Não informado'}
              </Text>
            </View>

            {/* OBSERVAÇÕES */}
            <Text style={styles.text2}>Observações</Text>
            <View style={[styles.input, styles.inputNaoEditavel, styles.inputMultiline]}>
              <Text style={styles.textoInformacao}>
                {consultaSelecionada?.observacoes || 'Sem observações registradas'}
              </Text>
            </View>

            {/* MEDICAMENTOS / PRESCRIÇÕES */}
            <Text style={styles.text2}>Medicamentos Prescritos</Text>
            <View style={[styles.input, styles.inputNaoEditavel, styles.inputMultiline]}>
              <Text style={styles.textoInformacao}>
                {consultaSelecionada?.prescricoes 
                  ? formatarPrescricoes(consultaSelecionada.prescricoes)
                  : 'Nenhum medicamento prescrito'}
              </Text>
            </View>

            {/* STATUS E TIPO (OPCIONAIS) */}
            {consultaSelecionada?.status && (
              <>
                <Text style={styles.text2}>Status</Text>
                <View style={[styles.input, styles.inputNaoEditavel]}>
                  <Text style={styles.textoInformacao}>
                    {consultaSelecionada.status.charAt(0).toUpperCase() + consultaSelecionada.status.slice(1)}
                  </Text>
                </View>
              </>
            )}
          </View>
        )}

        <View style={styles.footer}>
          <TouchableOpacity 
            style={styles.botao_voltar}
            onPress={() => navigation.navigate('Inicial')}
          >
            <Text style={styles.botao_voltar_text}>Voltar</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* MODAL PARA ESCOLHER DATA */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Escolher Relatório</Text>
            
            <FlatList
              data={consultas}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.modalItem,
                    item.id === consultaSelecionada?.id && styles.modalItemSelecionado
                  ]}
                  onPress={() => selecionarConsulta(item)}
                >
                  <View style={styles.modalItemHeader}>
                    <Text style={styles.modalItemData}>
                      📅 {formatarData(item.data)}
                    </Text>
                    {item.status && (
                      <View style={styles.statusBadge}>
                        <Text style={styles.statusBadgeText}>
                          {item.status}
                        </Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.modalItemMedico}>
                    👨‍⚕️ {item.medicoNome || 'Médico não informado'}
                  </Text>
                </TouchableOpacity>
              )}
            />

            <TouchableOpacity
              style={styles.modalBotaoFechar}
              onPress={() => setModalVisible(false)}
            >
              <Text style={styles.modalBotaoFecharText}>Fechar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <StatusBar style="light" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#1A2253",
    alignItems: 'stretch',
    justifyContent: 'flex-start',
  },

  navbar: {
    width: '100%',
    height: 70,
    backgroundColor: '#b5f4e3ff',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
  },

  logo: {
    width: 80,
    height: 50,
    resizeMode: 'contain'
  },

  logo2: {
    width: 80,
    height: 50,
    resizeMode: 'contain'
  },

  text: {
    color: 'white',
    fontSize: 44,
    fontWeight: 'bold',
    textAlign: 'center',
    paddingVertical: 25,
  },

  quadrado: {
    width: '100%',
    backgroundColor: 'rgba(235, 235, 243, 0.66)',
    borderRadius: 10,
    paddingVertical: 15,
    paddingHorizontal: 15,
    marginBottom: 20,
  },

  text2: {
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 5,
  },

  input: {
    backgroundColor: '#1A2253',
    paddingVertical: 15,
    paddingHorizontal: 15,
    borderRadius: 5,
    marginBottom: 15,
    justifyContent: 'center',
  },

  inputNaoEditavel: {
    backgroundColor: '#2a3366',
    opacity: 0.8,
  },

  inputMultiline: {
    minHeight: 80,
    paddingVertical: 10,
  },

  textoInformacao: {
    color: 'white',
    fontSize: 14,
    lineHeight: 20,
  },

  semDados: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },

  semDadosIcon: {
    fontSize: 64,
    marginBottom: 10,
  },

  semDadosText: {
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 10,
  },

  semDadosSubtext: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 16,
    textAlign: 'center',
    paddingHorizontal: 40,
  },

  scroll: {
    flexGrow: 1,
    paddingHorizontal: 15,
    paddingBottom: 30,
  },

  footer: {
    width: '100%',
    height: 100,
    backgroundColor: '#1A2253',
    justifyContent: 'center',
    alignItems: 'center',
  },

  botao_voltar: {
    backgroundColor: 'transparent',
    paddingVertical: 10,
    paddingHorizontal: 10,
  },

  botao_voltar_text: {
    color: 'white',
    fontSize: 30,
    fontWeight: '600',
  },

  // Estilos do Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  modalContent: {
    width: '85%',
    maxHeight: '70%',
    backgroundColor: '#1A2253',
    borderRadius: 15,
    padding: 20,
    borderWidth: 2,
    borderColor: '#b5f4e3ff',
  },

  modalTitle: {
    color: 'white',
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
  },

  modalItem: {
    backgroundColor: 'rgba(181, 244, 227, 0.2)',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#b5f4e3ff',
  },

  modalItemSelecionado: {
    backgroundColor: 'rgba(181, 244, 227, 0.4)',
    borderWidth: 2,
  },

  modalItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },

  modalItemData: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },

  statusBadge: {
    backgroundColor: '#28a745',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
  },

  statusBadgeText: {
    color: 'white',
    fontSize: 11,
    fontWeight: 'bold',
  },

  modalItemMedico: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
  },

  modalBotaoFechar: {
    backgroundColor: '#642929ff',
    padding: 15,
    borderRadius: 10,
    marginTop: 15,
    alignItems: 'center',
  },

  modalBotaoFecharText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});