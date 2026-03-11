import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, Alert, ActivityIndicator } from 'react-native';
import { useFonts } from 'expo-font';
import Header from './Header';
import { getCurrentMedico } from '../services/AuthService';
import { updateDoc, doc } from 'firebase/firestore';
import { db } from '../../firebase';

const EditarPerfilScreen = ({ navigateTo, navigation }) => {
  const [medicoAtual, setMedicoAtual] = useState(null);
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);
  
  // Campos editáveis
  const [nome, setNome] = useState('');
  const [telefone, setTelefone] = useState('');
  const [especialidade, setEspecialidade] = useState('');
  const [crm, setCrm] = useState('');
  
  // Campos não editáveis (apenas visualização)
  const [email, setEmail] = useState('');
  const [dataCriacao, setDataCriacao] = useState('');

  const [fontsLoaded] = useFonts({
    'KronaOne-Regular': require('../imagens/KronaOne-Regular.ttf'),
  });

  useEffect(() => {
    carregarDadosMedico();
  }, []);

  const carregarDadosMedico = async () => {
    try {
      setLoading(true);
      console.log('Carregando dados do médico para edição...');
      
      const medicoResult = await getCurrentMedico();
      console.log('Resultado getCurrentMedico:', medicoResult);
      
      if (medicoResult.success && medicoResult.medico) {
        const medico = medicoResult.medico;
        setMedicoAtual({
          ...medico,
          uid: medicoResult.user?.uid
        });
        
        // Preencher campos editáveis
        setNome(medico.nome || '');
        setTelefone(medico.telefone || '');
        setEspecialidade(medico.especialidade || '');
        setCrm(medico.crm || '');
        
        // Campos não editáveis
        setEmail(medico.email || '');
        const dataFormatada = medico.dataCriacao?.toDate ? 
          medico.dataCriacao.toDate().toLocaleDateString('pt-BR') : 
          'N/A';
        setDataCriacao(dataFormatada);
        
        console.log('Dados do médico carregados:', medico);
      } else {
        console.error('Erro ao carregar médico:', medicoResult.error);
        alert('Erro ao carregar dados do médico');
        if (navigation) {
          navigation.goBack();
        } else {
          navigateTo('Home');
        }
      }
    } catch (error) {
      console.error('Erro ao carregar dados do médico:', error);
      alert('Erro inesperado ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const handleSalvarPerfil = async () => {
    if (!nome.trim()) {
      alert('O nome é obrigatório');
      return;
    }
    
    if (!telefone.trim()) {
      alert('O telefone é obrigatório');
      return;
    }
    
    if (!especialidade.trim()) {
      alert('A especialidade é obrigatória');
      return;
    }
    
    if (!crm.trim()) {
      alert('O CRM é obrigatório');
      return;
    }

    try {
      setSalvando(true);
      console.log('Salvando alterações do perfil médico...');
      
      const dadosAtualizados = {
        nome: nome.trim(),
        telefone: telefone.trim(),
        especialidade: especialidade.trim(),
        crm: crm.trim(),
        ultimaAtualizacao: new Date()
      };
      
      console.log('Dados para atualizar:', dadosAtualizados);
      console.log('UID do médico:', medicoAtual?.uid);
      
      if (!medicoAtual?.uid) {
        alert('Erro: ID do médico não encontrado');
        return;
      }
      
      // Atualizar no Firebase
      await updateDoc(doc(db, "medicos", medicoAtual.uid), dadosAtualizados);
      
      console.log('Perfil atualizado com sucesso');
      
      // Atualizar estado local
      setMedicoAtual(prev => ({ ...prev, ...dadosAtualizados }));
      
      alert('Perfil atualizado com sucesso!');
      
    } catch (error) {
      console.error('Erro ao salvar perfil:', error);
      alert(`Erro ao salvar alterações: ${error.message}`);
    } finally {
      setSalvando(false);
    }
  };

  if (!fontsLoaded || loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#FFFFFF" />
        <Text style={styles.loadingText}>Carregando dados do médico...</Text>
      </View>
    );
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
        <Text style={styles.pageTitle}>Editar Perfil Médico</Text>
      </View>

      <View style={styles.mainCard}>
        {/* Seção de informações não editáveis */}
        <View style={styles.infoSection}>
          <Text style={styles.sectionTitle}>Informações da Conta</Text>
          
          <View style={styles.infoGroup}>
            <Text style={styles.infoLabel}>Email:</Text>
            <Text style={styles.infoValue}>{email}</Text>
          </View>

          <View style={styles.infoGroup}>
            <Text style={styles.infoLabel}>Data de Criação:</Text>
            <Text style={styles.infoValue}>{dataCriacao}</Text>
          </View>
        </View>

        {/* Seção de campos editáveis */}
        <View style={styles.editSection}>
          <Text style={styles.sectionTitle}>Dados Editáveis</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Nome Completo *</Text>
            <TextInput
              style={styles.input}
              value={nome}
              onChangeText={setNome}
              placeholder="Digite seu nome completo"
              editable={!salvando}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Telefone *</Text>
            <TextInput
              style={styles.input}
              value={telefone}
              onChangeText={setTelefone}
              placeholder="Digite seu telefone"
              keyboardType="phone-pad"
              editable={!salvando}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Especialidade *</Text>
            <TextInput
              style={styles.input}
              value={especialidade}
              onChangeText={setEspecialidade}
              placeholder="Digite sua especialidade médica"
              editable={!salvando}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>CRM *</Text>
            <TextInput
              style={styles.input}
              value={crm}
              onChangeText={setCrm}
              placeholder="Digite seu número de CRM"
              editable={!salvando}
            />
          </View>

          <Text style={styles.requiredNote}>* Campos obrigatórios</Text>
        </View>

        {/* Seção de foto (placeholder) */}
        <View style={styles.fotoSection}>
          <Text style={styles.inputLabel}>Foto do Perfil:</Text>
          <View style={styles.fotoContainer}>
            <View style={styles.userIcon}>
              <View style={styles.iconCircle} />
              <View style={styles.iconBody} />
            </View>
            <Text style={styles.fotoNote}>Funcionalidade em desenvolvimento</Text>
          </View>
        </View>

        <TouchableOpacity 
          style={[styles.saveButton, salvando && styles.saveButtonDisabled]}
          onPress={handleSalvarPerfil}
          disabled={salvando}
        >
          <Text style={styles.saveButtonText}>
            {salvando ? 'Salvando...' : 'Salvar Alterações'}
          </Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity 
        style={styles.backButton}
        onPress={() => navigation ? navigation.goBack() : navigateTo('Home')}
      >
        <Text style={styles.backText}>← Voltar</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1A2253',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1A2253',
  },
  loadingText: {
    fontSize: 16,
    color: '#FFFFFF',
    fontFamily: 'KronaOne-Regular',
    marginTop: 15,
    textAlign: 'center',
  },
  titleContainer: {
    padding: 20,
  },
  pageTitle: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 20,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  mainCard: {
    backgroundColor: '#FFFFFF',
    margin: 15,
    borderRadius: 10,
    padding: 25,
    flex: 1,
  },
  infoSection: {
    backgroundColor: '#F0F7FF',
    padding: 15,
    borderRadius: 8,
    marginBottom: 25,
    borderLeftWidth: 4,
    borderLeftColor: '#1A2253',
  },
  editSection: {
    marginBottom: 25,
  },
  sectionTitle: {
    fontSize: 16,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
    marginBottom: 15,
    fontWeight: 'bold',
  },
  infoGroup: {
    flexDirection: 'row',
    marginBottom: 10,
    alignItems: 'center',
  },
  infoLabel: {
    fontSize: 14,
    color: '#666',
    fontFamily: 'KronaOne-Regular',
    width: 120,
    marginRight: 10,
  },
  infoValue: {
    fontSize: 14,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
    flex: 1,
    fontWeight: 'bold',
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    color: '#1A2253',
    fontFamily: 'KronaOne-Regular',
    marginBottom: 8,
    fontWeight: 'bold',
  },
  input: {
    borderWidth: 2,
    borderColor: '#1A2253',
    borderRadius: 5,
    paddingVertical: 12,
    paddingHorizontal: 15,
    fontSize: 14,
    color: '#1A2253',
    backgroundColor: '#FFFFFF',
  },
  requiredNote: {
    fontSize: 12,
    color: '#FF6B6B',
    fontStyle: 'italic',
    marginTop: 10,
    textAlign: 'center',
  },
  fotoSection: {
    marginBottom: 25,
  },
  fotoContainer: {
    borderWidth: 2,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 20,
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
  },
  userIcon: {
    alignItems: 'center',
    marginBottom: 10,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#CCCCCC',
    marginBottom: 5,
  },
  iconBody: {
    width: 60,
    height: 40,
    borderRadius: 30,
    backgroundColor: '#CCCCCC',
  },
  fotoNote: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  saveButton: {
    backgroundColor: '#AFF2E0',
    borderWidth: 2,
    borderColor: '#1A2253',
    borderRadius: 8,
    paddingVertical: 15,
    marginTop: 20,
  },
  saveButtonText: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 16,
    color: '#1A2253',
    textAlign: 'center',
    fontWeight: 'bold',
  },
  saveButtonDisabled: {
    opacity: 0.6,
    backgroundColor: '#CCCCCC',
  },
  backButton: {
    backgroundColor: 'transparent',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    borderRadius: 10,
    paddingVertical: 15,
    marginHorizontal: 20,
    marginBottom: 20,
  },
  backText: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 16,
    color: '#FFFFFF',
    textAlign: 'center',
  },
});

export default EditarPerfilScreen;

