import React, { useState, useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View, Image, TouchableOpacity, Text, ScrollView, TextInput, Alert } from 'react-native';
import { auth, db } from '../../firebase';
import { doc, getDoc, updateDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { updatePassword, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';

export default function Perfil({ navigation }) {
  // Estados para os campos editáveis
  const [nome, setNome] = useState('');
  const [telefone, setTelefone] = useState('');
  const [email, setEmail] = useState('');
  const [numeroUtente, setNumeroUtente] = useState(''); // Não editável
  
  // Estados para campos não editáveis (vindos da coleção consultas)
  const [leito, setLeito] = useState('');
  const [enfermaria, setEnfermaria] = useState('');
  const [estadoAtual, setEstadoAtual] = useState('');
  
  // Estados para senha
  const [novaSenha, setNovaSenha] = useState('');
  const [senhaAtual, setSenhaAtual] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [carregandoDados, setCarregandoDados] = useState(true);
  const [ultimaAtualizacao, setUltimaAtualizacao] = useState(null);

  // Carregar dados do usuário ao abrir a tela
  useEffect(() => {
    carregarDadosUsuario();
  }, []);

  const carregarDadosUsuario = async () => {
    try {
      const user = auth.currentUser;
      
      if (user) {
        // Buscar dados do Firestore
        const docRef = doc(db, "pacientes", user.uid);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          const userData = docSnap.data();
          
          // Preencher os campos com os dados do Firebase
          setNome(userData.nome || userData.nomeCompleto || '');
          setTelefone(userData.telefone || '');
          setEmail(userData.email || user.email);
          setNumeroUtente(userData.numeroUtente || '');
          
          // Buscar dados de internamento da coleção consultas
          await buscarDadosInternamento(user.uid);
          setUltimaAtualizacao(new Date());
        } else {
          Alert.alert('Erro', 'Dados do usuário não encontrados.');
        }
      } else {
        Alert.alert('Erro', 'Usuário não autenticado.');
        navigation.navigate('Login2');
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      Alert.alert('Erro', 'Não foi possível carregar seus dados.');
    }
    
    setCarregandoDados(false);
  };

  const buscarDadosInternamento = async (pacienteUid) => {
    try {
      console.log('🏥 Buscando dados de internamento para paciente:', pacienteUid);
      
      // Buscar consulta ativa com status "internado"
      const consultaQuery = query(
        collection(db, "consultas"),
        where("pacienteUid", "==", pacienteUid),
        where("status", "==", "internado")
      );

      const querySnapshot = await getDocs(consultaQuery);
      
      if (querySnapshot.empty) {
        console.log('📋 Paciente não está internado - buscando consulta mais recente');
        
        // Se não há consulta ativa com status internado, buscar a mais recente
        const consultaRecenteQuery = query(
          collection(db, "consultas"),
          where("pacienteUid", "==", pacienteUid)
        );

        const consultaRecenteSnapshot = await getDocs(consultaRecenteQuery);
        
        if (!consultaRecenteSnapshot.empty) {
          // Ordenar por data e pegar a mais recente
          const consultas = consultaRecenteSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          }));
          
          consultas.sort((a, b) => {
            const dataA = a.dataEntrada?.toDate() || a.dataInternamento?.toDate() || new Date(0);
            const dataB = b.dataEntrada?.toDate() || b.dataInternamento?.toDate() || new Date(0);
            return dataB - dataA; // Mais recente primeiro
          });
          
          const consultaMaisRecente = consultas[0];
          
          // Preencher campos com dados da consulta mais recente
          setLeito(consultaMaisRecente.leitoAtual || 'Não atribuído');
          setEnfermaria(consultaMaisRecente.secaoAtual || 'Não atribuída');
          setEstadoAtual(getEstadoAmigavel(consultaMaisRecente.status) || 'Não definido');
          
          console.log('✅ Dados carregados da consulta mais recente:', {
            leito: consultaMaisRecente.leitoAtual,
            secao: consultaMaisRecente.secaoAtual,
            status: consultaMaisRecente.status
          });
        } else {
          // Se não há consultas, deixar campos vazios
          setLeito('Não atribuído');
          setEnfermaria('Não atribuída');
          setEstadoAtual('Sem registro médico');
          
          console.log('ℹ️ Nenhuma consulta encontrada para o paciente');
        }
        
        return;
      }

      // Pegar dados da consulta ativa (deve ser única)
      const consultaDoc = querySnapshot.docs[0];
      const consultaData = consultaDoc.data();

      console.log('✅ Paciente está internado. Dados da consulta:', consultaData);

      // Preencher campos com dados da consulta ativa
      setLeito(consultaData.leitoAtual || 'Não atribuído');
      setEnfermaria(consultaData.secaoAtual || 'Não atribuída');  
      setEstadoAtual(getEstadoAmigavel(consultaData.status) || 'Internado');

      console.log('📋 Dados de internamento carregados:', {
        leito: consultaData.leitoAtual,
        secao: consultaData.secaoAtual,
        status: consultaData.status
      });

    } catch (error) {
      console.error('❌ Erro ao buscar dados de internamento:', error);
      
      // Em caso de erro, definir valores padrão
      setLeito('Erro ao carregar');
      setEnfermaria('Erro ao carregar');
      setEstadoAtual('Erro ao carregar');
    }
  };

  const getEstadoAmigavel = (status) => {
    const estadosAmigaveis = {
      'internado': '🏥 Internado',
      'ativo': '🔄 Em consulta',
      'alta': '✅ Alta médica',
      'finalizada': '✅ Finalizada',
      'aguardando_validacao': '⏳ Aguardando validação',
      'validada': '✔️ Validada',
      'pendente': '🕒 Pendente',
      'transferido': '🔄 Transferido'
    };

    return estadosAmigaveis[status] || status || 'Status desconhecido';
  };

  const handleSalvarAlteracoes = async () => {
    // Validações
    if (!nome || !telefone || !email) {
      Alert.alert('Atenção', 'Nome, telefone e e-mail são obrigatórios!');
      return;
    }

    if (telefone.length !== 9) {
      Alert.alert('Erro', 'O telefone deve ter exatamente 9 dígitos.');
      return;
    }

    setLoading(true);

    try {
      const user = auth.currentUser;

      // Atualizar dados no Firestore
      const docRef = doc(db, "pacientes", user.uid);
      await updateDoc(docRef, {
        nome,
        telefone,
        email,
      });

      Alert.alert('Sucesso', 'Dados atualizados com sucesso!');
    } catch (error) {
      console.error('Erro ao atualizar:', error);
      Alert.alert('Erro', 'Não foi possível atualizar os dados.');
    }

    setLoading(false);
  };

  const handleAlterarSenha = async () => {
    if (!senhaAtual || !novaSenha) {
      Alert.alert('Atenção', 'Preencha a senha atual e a nova senha!');
      return;
    }

    if (novaSenha.length < 6) {
      Alert.alert('Erro', 'A nova senha deve ter pelo menos 6 caracteres.');
      return;
    }

    setLoading(true);

    try {
      const user = auth.currentUser;
      
      // Reautenticar o usuário (necessário para trocar senha)
      const credential = EmailAuthProvider.credential(user.email, senhaAtual);
      await reauthenticateWithCredential(user, credential);

      // Atualizar a senha
      await updatePassword(user, novaSenha);

      Alert.alert('Sucesso', 'Senha alterada com sucesso!');
      
      // Limpar campos de senha
      setSenhaAtual('');
      setNovaSenha('');
    } catch (error) {
      console.error('Erro ao alterar senha:', error);
      
      let mensagemErro = 'Não foi possível alterar a senha.';
      
      if (error.code === 'auth/wrong-password') {
        mensagemErro = 'Senha atual incorreta.';
      } else if (error.code === 'auth/weak-password') {
        mensagemErro = 'A nova senha é muito fraca.';
      }
      
      Alert.alert('Erro', mensagemErro);
    }

    setLoading(false);
  };

  if (carregandoDados) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: 'white', fontSize: 18 }}>Carregando...</Text>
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
        <View style={styles.quadrado}>
          <Image source={require('../imagens/imagem_perfil.png')} style={styles.imagem_perfil} />

          {/* CAMPOS EDITÁVEIS */}
          <Text style={styles.text2}>Nome</Text>
          <TextInput
            style={styles.input}
            placeholder="Digite seu nome"
            placeholderTextColor="#ccc"
            value={nome}
            onChangeText={setNome}
          />

          <Text style={styles.text2}>Telefone</Text>
          <TextInput
            style={styles.input}
            placeholder="Digite seu telefone"
            placeholderTextColor="#ccc"
            keyboardType="phone-pad"
            value={telefone}
            onChangeText={(text) => {
              const numeric = text.replace(/[^0-9]/g, '');
              if (numeric.length <= 9) setTelefone(numeric);
            }}
            maxLength={9}
          />

          <Text style={styles.text2}>E-mail</Text>
          <TextInput
            style={styles.input}
            placeholder="Digite seu e-mail"
            placeholderTextColor="#ccc"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
          />

          {/* NÚMERO DE UTENTE - NÃO EDITÁVEL */}
          <Text style={styles.text2}>Nº Utente Saúde </Text>
          <View style={[styles.input, styles.campoNaoEditavel]}>
            <Text style={styles.textoInformacao}>{numeroUtente}</Text>
          </View>

          {/* LEITO - NÃO EDITÁVEL */}
          <Text style={styles.text2}>Leito </Text>
          <View style={[styles.input, styles.campoNaoEditavel]}>
            <Text style={styles.textoInformacao}>{leito || 'Não atribuído'}</Text>
          </View>

          {/* SEÇÃO/ENFERMARIA - NÃO EDITÁVEL */}
          <Text style={styles.text2}>Seção/Enfermaria </Text>
          <View style={[styles.input, styles.campoNaoEditavel]}>
            <Text style={styles.textoInformacao}>{enfermaria || 'Não atribuída'}</Text>
          </View>

          {/* ESTADO ATUAL - NÃO EDITÁVEL */}
          <Text style={styles.text2}>Estado Atual </Text>
          <View style={[styles.input, styles.campoNaoEditavel]}>
            <Text style={styles.textoInformacao}>{estadoAtual || 'Não definido'}</Text>
          </View>

          {/* INFORMAÇÕES DE ATUALIZAÇÃO */}
          {ultimaAtualizacao && (
            <View style={styles.infoAtualizacao}>
              <Text style={styles.timestampText}>
                📅 Dados atualizados: {ultimaAtualizacao.toLocaleString('pt-BR')}
              </Text>
            </View>
          )}

          {/* BOTÃO PARA RECARREGAR DADOS DE INTERNAMENTO */}
          <TouchableOpacity
            style={styles.botaoRecarregar}
            onPress={async () => {
              const user = auth.currentUser;
              if (user) {
                setLoading(true);
                await buscarDadosInternamento(user.uid);
                setUltimaAtualizacao(new Date());
                setLoading(false);
                Alert.alert('Sucesso', 'Dados de internamento atualizados!');
              }
            }}
            disabled={loading}
          >
            <Text style={styles.botaoRecarregarText}>
              {loading ? '🔄 Atualizando...' : '🔄 Atualizar Dados Médicos'}
            </Text>
          </TouchableOpacity>

          {/* BOTÃO PARA SALVAR ALTERAÇÕES */}
          <TouchableOpacity
            style={styles.botaoSalvar}
            onPress={handleSalvarAlteracoes}
            disabled={loading}
          >
            <Text style={styles.botaoSalvarText}>
              {loading ? 'Salvando...' : 'Salvar Alterações'}
            </Text>
          </TouchableOpacity>

          {/* SEÇÃO PARA ALTERAR SENHA */}
          <View style={styles.divisor} />
          
          <Text style={[styles.text2, { marginTop: 20, fontSize: 18, fontWeight: 'bold' }]}>
            Alterar Senha
          </Text>

          <Text style={styles.text2}>Senha Atual</Text>
          <TextInput
            style={styles.input}
            placeholder="Digite sua senha atual"
            placeholderTextColor="#ccc"
            secureTextEntry={true}
            value={senhaAtual}
            onChangeText={setSenhaAtual}
          />

          <Text style={styles.text2}>Nova Senha</Text>
          <TextInput
            style={styles.input}
            placeholder="Digite sua nova senha"
            placeholderTextColor="#ccc"
            secureTextEntry={true}
            value={novaSenha}
            onChangeText={setNovaSenha}
          />

          <TouchableOpacity
            style={styles.botaoSenha}
            onPress={handleAlterarSenha}
            disabled={loading}
          >
            <Text style={styles.botaoSenhaText}>
              {loading ? 'Alterando...' : 'Alterar Senha'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.botao_voltar}
            onPress={() => navigation.navigate('Inicial')}
          >
            <Text style={styles.botao_voltar_text}>Voltar</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <StatusBar style="light" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#1A2253",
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

  imagem_perfil: {
    width: 350,
    height: 150,
    resizeMode: 'contain',
    alignSelf: 'center',
  },

  logo2: {
    width: 80,
    height: 50,
    resizeMode: 'contain'
  },

  quadrado: {
    flex: 1,
    width: '100%',
    backgroundColor: 'rgba(235, 235, 243, 0.66)',
    paddingVertical: 15,
    paddingHorizontal: 15,
  },

  text2: {
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 5,
    marginTop: 5,
  },

  input: {
    backgroundColor: '#1A2253',
    paddingVertical: 15,
    paddingHorizontal: 15,
    borderRadius: 5,
    marginBottom: 15,
    color: 'white',
    fontSize: 14,
  },

  campoNaoEditavel: {
    backgroundColor: '#2a3366', // Cor diferente para indicar não editável
    opacity: 0.7,
  },

  textoInformacao: {
    color: 'white',
    fontSize: 14,
  },

  botaoSalvar: {
    backgroundColor: '#2b6137ff',
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 10,
  },

  botaoSalvarText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },

  botaoSenha: {
    backgroundColor: '#642929ff',
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },

  botaoSenhaText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },

  divisor: {
    height: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    marginVertical: 20,
  },

  scroll: {
    flexGrow: 1,
    paddingHorizontal: 0,
    paddingBottom: 30,
  },

  footer: {
    width: '100%',
    height: 50,
    backgroundColor: '#1A2253',
    justifyContent: 'center',
    alignItems: 'center',
  },

  botao_voltar: {
    backgroundColor: 'transparent',
    paddingVertical: 20,
    paddingHorizontal: 10,
  },

  botao_voltar_text: {
    color: 'white',
    fontSize: 30,
    fontWeight: '600',
  },

  // Estilos para novos elementos
  infoAtualizacao: {
    backgroundColor: 'rgba(76, 175, 80, 0.2)',
    borderRadius: 5,
    padding: 10,
    marginBottom: 15,
    borderLeftWidth: 4,
    borderLeftColor: '#4CAF50',
  },

  timestampText: {
    color: '#4CAF50',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },

  botaoRecarregar: {
    backgroundColor: '#1976D2',
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 5,
    marginBottom: 15,
  },

  botaoRecarregarText: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },
});