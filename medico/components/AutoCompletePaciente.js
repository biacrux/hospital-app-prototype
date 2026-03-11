import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { buscarPacientesDisponiveis } from '../services/PacienteService';

const AutoCompletePaciente = ({
  value,
  onChangeText,
  onSelectPaciente,
  placeholder = "Digite o nome do paciente...",
  style,
  inputStyle,
}) => {
  const [sugestoes, setSugestoes] = useState([]);
  const [showSugestoes, setShowSugestoes] = useState(false);
  const [loading, setLoading] = useState(false);
  const [termoBusca, setTermoBusca] = useState('');

  // Debounce para evitar muitas consultas
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (termoBusca.length >= 2) {
        buscarPacientes(termoBusca);
      } else {
        setSugestoes([]);
        setShowSugestoes(false);
      }
    }, 300); // 300ms de delay

    return () => clearTimeout(timeoutId);
  }, [termoBusca]);

  const buscarPacientes = async (termo) => {
    setLoading(true);
    try {
      const resultado = await buscarPacientesDisponiveis(termo, 8);
      if (resultado.success) {
        setSugestoes(resultado.pacientes);
        setShowSugestoes(resultado.pacientes.length > 0);
      } else {
        console.error('Erro na busca:', resultado.error);
        setSugestoes([]);
        setShowSugestoes(false);
      }
    } catch (error) {
      console.error('Erro ao buscar pacientes:', error);
      setSugestoes([]);
      setShowSugestoes(false);
    } finally {
      setLoading(false);
    }
  };

  const handleTextChange = (text) => {
    setTermoBusca(text);
    onChangeText(text);
    
    // Se limpar o campo, esconder sugestões
    if (!text) {
      setShowSugestoes(false);
      setSugestoes([]);
    }
  };

  const handleSelectPaciente = (paciente) => {
    console.log('Paciente selecionado:', paciente);
    
    // Atualizar o texto do input com o nome do paciente
    onChangeText(paciente.nomeCompleto);
    setTermoBusca(paciente.nomeCompleto);
    
    // Esconder sugestões
    setShowSugestoes(false);
    
    // Chamar callback para preencher formulário
    if (onSelectPaciente) {
      onSelectPaciente(paciente);
    }
  };

  const renderSugestaoItem = ({ item }) => (
    <TouchableOpacity
      style={styles.sugestaoItem}
      onPress={() => handleSelectPaciente(item)}
      activeOpacity={0.7}
    >
      <View style={styles.sugestaoContent}>
        <Text style={styles.sugestaoNome}>{item.nomeCompleto}</Text>
        <View style={styles.sugestaoDetalhes}>
          {item.email && (
            <Text style={styles.sugestaoEmail}>{item.email}</Text>
          )}
          {item.telefone && (
            <Text style={styles.sugestaoTelefone}>Tel: {item.telefone}</Text>
          )}
          <Text style={styles.sugestaoFonte}>
            Fonte: {item.fonte === 'pacientes' ? 'Cadastro Paciente' : 'Usuário Sistema'}
          </Text>
        </View>
      </View>
      <View style={styles.sugestaoIcon}>
        <Text style={styles.sugestaoIconText}>→</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, style]}>
      <View style={styles.inputContainer}>
        <TextInput
          style={[styles.input, inputStyle]}
          value={value}
          onChangeText={handleTextChange}
          placeholder={placeholder}
          placeholderTextColor="#999"
          autoCapitalize="words"
          autoCorrect={false}
        />
        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="small" color="#2E8B57" />
          </View>
        )}
      </View>
      
      {showSugestoes && sugestoes.length > 0 && (
        <View style={styles.sugestoesContainer}>
          <View style={styles.sugestoesHeader}>
            <Text style={styles.sugestoesTitle}>
              Pacientes disponíveis ({sugestoes.length})
            </Text>
            <TouchableOpacity
              onPress={() => setShowSugestoes(false)}
              style={styles.fecharButton}
            >
              <Text style={styles.fecharButtonText}>✕</Text>
            </TouchableOpacity>
          </View>
          
          <FlatList
            data={sugestoes}
            renderItem={renderSugestaoItem}
            keyExtractor={(item) => `${item.fonte}-${item.id}`}
            style={styles.sugestoesList}
            showsVerticalScrollIndicator={true}
            nestedScrollEnabled={true}
          />
          
          <View style={styles.sugestoesFooter}>
            <Text style={styles.sugestoesFooterText}>
              Dica: Selecione um paciente para preencher automaticamente o formulário
            </Text>
          </View>
        </View>
      )}

      {showSugestoes && sugestoes.length === 0 && !loading && termoBusca.length >= 2 && (
        <View style={styles.nenhumResultado}>
          <Text style={styles.nenhumResultadoText}>
            Nenhum paciente disponível encontrado com "{termoBusca}"
          </Text>
          <Text style={styles.nenhumResultadoSubtext}>
            Verifique a ortografia ou cadastre um novo paciente
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    zIndex: 1000,
  },
  
  inputContainer: {
    position: 'relative',
  },
  
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 16,
    color: '#333',
  },
  
  loadingContainer: {
    position: 'absolute',
    right: 15,
    top: 15,
  },
  
  sugestoesContainer: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderTopWidth: 0,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    maxHeight: 300,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
    zIndex: 1001,
  },
  
  sugestoesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 10,
    backgroundColor: '#F8F9FA',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  
  sugestoesTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2E8B57',
  },
  
  fecharButton: {
    padding: 5,
  },
  
  fecharButtonText: {
    fontSize: 16,
    color: '#999',
    fontWeight: 'bold',
  },
  
  sugestoesList: {
    maxHeight: 200,
  },
  
  sugestaoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  
  sugestaoContent: {
    flex: 1,
  },
  
  sugestaoNome: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  
  sugestaoDetalhes: {
    flexDirection: 'column',
  },
  
  sugestaoEmail: {
    fontSize: 13,
    color: '#666',
    marginBottom: 2,
  },
  
  sugestaoTelefone: {
    fontSize: 13,
    color: '#666',
    marginBottom: 2,
  },
  
  sugestaoFonte: {
    fontSize: 11,
    color: '#999',
    fontStyle: 'italic',
  },
  
  sugestaoIcon: {
    padding: 8,
  },
  
  sugestaoIconText: {
    fontSize: 18,
    color: '#2E8B57',
    fontWeight: 'bold',
  },
  
  sugestoesFooter: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    backgroundColor: '#F8F9FA',
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  
  sugestoesFooterText: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
    textAlign: 'center',
  },
  
  nenhumResultado: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderTopWidth: 0,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    paddingHorizontal: 15,
    paddingVertical: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
    zIndex: 1001,
  },
  
  nenhumResultadoText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 5,
  },
  
  nenhumResultadoSubtext: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    fontStyle: 'italic',
  },
});

export default AutoCompletePaciente;



