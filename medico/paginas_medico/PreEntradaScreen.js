import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Pressable,
} from 'react-native';
import { useFonts } from 'expo-font';
import Header from './Header';
import AutoCompletePaciente from '../components/AutoCompletePaciente';
import { criarPreEntrada } from '../services/PreEntradaService';
import { getCurrentMedico } from '../services/AuthService';
import { getDadosCompletosPaciente, formatarDadosParaFormulario } from '../services/PacienteService';

const PreEntradaScreen = ({ navigateTo }) => {
  // Estados do formulário
  const [nomeCompleto, setNomeCompleto] = useState('');
  const [cpf, setCpf] = useState('');
  const [email, setEmail] = useState('');
  const [dataNascimento, setDataNascimento] = useState('');
  const [telefone, setTelefone] = useState('');
  const [peso, setPeso] = useState('');
  const [pressaoArterial, setPressaoArterial] = useState('');
  const [enfermaria, setEnfermaria] = useState('');
  const [servicoNecessario, setServicoNecessario] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const [loading, setLoading] = useState(false);

  // Estados para controle do auto-complete
  const [pacienteSelecionado, setPacienteSelecionado] = useState(null);
  const [formularioPreenchidoAutomaticamente, setFormularioPreenchidoAutomaticamente] = useState(false);

  const [fontsLoaded] = useFonts({
    'KronaOne-Regular': require('../imagens/KronaOne-Regular.ttf'),
  });

  const limparFormulario = () => {
    setNomeCompleto('');
    setCpf('');
    setEmail('');
    setDataNascimento('');
    setTelefone('');
    setPeso('');
    setPressaoArterial('');
    setEnfermaria('');
    setServicoNecessario('');
    setObservacoes('');
    setPacienteSelecionado(null);
    setFormularioPreenchidoAutomaticamente(false);
  };

  // Função chamada quando um paciente é selecionado no auto-complete
  const handleSelecionarPaciente = async (paciente) => {
    try {
      console.log('Preenchendo formulário com dados do paciente:', paciente.nomeCompleto);
      
      // Buscar dados completos do paciente
      const resultado = await getDadosCompletosPaciente(paciente.uid, paciente.id);
      
      if (resultado.success) {
        const dadosFormatados = formatarDadosParaFormulario(resultado.paciente);
        
        // Preencher todos os campos do formulário
        setNomeCompleto(dadosFormatados.nomeCompleto);
        setCpf(dadosFormatados.cpf);
        setEmail(dadosFormatados.email);
        setDataNascimento(dadosFormatados.dataNascimento);
        setTelefone(dadosFormatados.telefone);
        setPeso(dadosFormatados.peso);
        setPressaoArterial(dadosFormatados.pressaoArterial);
        setObservacoes(dadosFormatados.observacoes);
        
        // Marcar que o formulário foi preenchido automaticamente
        setPacienteSelecionado(paciente);
        setFormularioPreenchidoAutomaticamente(true);
        
        // Mostrar feedback para o usuário
        alert(`Formulário preenchido automaticamente com dados de ${paciente.nomeCompleto}.\n\nRevisE os dados e complete os campos de enfermaria e serviço necessário.`);
        
      } else {
        console.error('Erro ao buscar dados completos:', resultado.error);
        alert('Erro ao carregar dados completos do paciente. Preencha manualmente.');
      }
      
    } catch (error) {
      console.error('Erro ao selecionar paciente:', error);
      alert('Erro inesperado ao carregar dados do paciente.');
    }
  };

  const validarFormulario = () => {
    // Validações mínimas para emergências - apenas nome e serviço são obrigatórios
    if (!nomeCompleto.trim()) {
      alert('Erro: Nome do paciente é obrigatório');
      return false;
    }
    
    if (!servicoNecessario.trim()) {
      alert('Erro: Serviço necessário/motivo do internamento é obrigatório');
      return false;
    }

    // Validar email apenas se fornecido
    if (email.trim() && !email.includes('@')) {
      alert('Erro: Se fornecido, email deve ser válido (conter @)');
      return false;
    }

    // Avisar sobre dados em falta, mas permitir continuar
    const dadosFaltando = [];
    if (!cpf.trim()) dadosFaltando.push('CPF');
    if (!email.trim()) dadosFaltando.push('Email');
    if (!dataNascimento.trim()) dadosFaltando.push('Data de nascimento');
    if (!telefone.trim()) dadosFaltando.push('Telefone');

    if (dadosFaltando.length > 0) {
      const continuar = confirm(
        `DADOS INCOMPLETOS (podem ser completados depois):\n\n${dadosFaltando.join(', ')}\n\nContinuar mesmo assim? (Recomendado em emergências)`
      );
      return continuar;
    }

    return true;
  };

  const handleSalvarPreEntrada = async () => {
    if (!validarFormulario()) return;

    setLoading(true);
    
    try {
      console.log('Salvando pré-entrada...');
      
      // Pegar usuário logado
      console.log('Buscando médico logado...');
      const medicoResult = await getCurrentMedico();
      
      if (!medicoResult.success || !medicoResult.user) {
        alert('Erro: Usuário não está logado ou não foi possível identificá-lo');
        setLoading(false);
        return;
      }

      console.log('Médico logado encontrado:', medicoResult.medico?.nome);
      console.log('UID do médico:', medicoResult.user.uid);

      // Dados da pré-entrada
      const dadosPreEntrada = {
        nomeCompleto: nomeCompleto.trim(),
        cpf: cpf.trim(),
        email: email.trim().toLowerCase(),
        dataNascimento: dataNascimento.trim(),
        telefone: telefone.trim(),
        peso: parseFloat(peso) || 0,
        pressaoArterial: pressaoArterial.trim(),
        enfermaria: enfermaria.trim(),
        servicoNecessario: servicoNecessario.trim(),
        observacoes: observacoes.trim(),
        medicoResponsavel: medicoResult.user.uid,
      };

      console.log('Dados da pré-entrada:', dadosPreEntrada);

      // Salvar no Firebase
      const result = await criarPreEntrada(dadosPreEntrada, medicoResult.user.uid);

      if (result.success) {
        console.log('Pré-entrada salva com sucesso!');
        
        // Mensagem flexível baseada no tipo de operação
        let mensagem = `Pré-entrada criada com sucesso!\n\n`;
        mensagem += `Paciente: ${nomeCompleto}\n`;
        mensagem += `ID: ${result.id}\n\n`;
        
        // Mostrar informações baseadas no que aconteceu
        switch (result.tipoOperacao) {
          case 'paciente_existente':
            mensagem += `✅ PACIENTE EXISTENTE\n`;
            mensagem += `${result.message}\n`;
            mensagem += `${result.observacao}\n\n`;
            break;
            
          case 'usuario_criado_emergencia':
            mensagem += `🆕 USUÁRIO CRIADO (EMERGÊNCIA)\n`;
            mensagem += `${result.message}\n\n`;
            
            if (result.credenciais) {
              mensagem += `CREDENCIAIS DE ACESSO:\n`;
              mensagem += `Email: ${result.credenciais.email}\n`;
              mensagem += `Senha: ${result.credenciais.senha}\n\n`;
              mensagem += result.emailEnviado ? 
                `Email enviado ao paciente\n\n` : 
                `Erro ao enviar email (anote as credenciais)\n\n`;
              
              // Log para console também (facilitar testes)
              console.log('*** CREDENCIAIS CRIADAS - PARA TESTES ***');
              console.log('EMAIL:', result.credenciais.email);
              console.log('SENHA:', result.credenciais.senha);
              console.log('EMAIL ENVIADO:', result.emailEnviado);
              console.log('*****************************************');
            }
            break;
            
          case 'entrada_sem_usuario':
            mensagem += `📝 ENTRADA SEM USUÁRIO\n`;
            mensagem += `${result.message}\n`;
            mensagem += `${result.observacao}\n\n`;
            break;
            
          default:
            mensagem += `${result.message}\n`;
            mensagem += `${result.observacao}\n\n`;
        }
        
        mensagem += `🎯 PRÓXIMO PASSO:\n`;
        mensagem += `Validar entrada na tela "Validar Internamento"`;
        
        alert(mensagem);
        
        // Limpar e voltar
        limparFormulario();
        navigateTo('Home');
      } else {
        console.log('Erro ao salvar:', result.error);
        alert('Erro ao salvar pré-entrada: ' + result.error);
      }
    } catch (error) {
      console.error('Erro ao salvar:', error);
      alert('Erro inesperado ao salvar pré-entrada. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  if (!fontsLoaded) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Carregando...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Header 
        userName="Médico" 
        onMenuPress={() => navigateTo('Home')} 
        onLogoPress={() => navigateTo('Home')}
        onUserPress={() => navigateTo('EditarPerfil')}
      />

      <View style={styles.formContainer}>
        <Text style={styles.title}>PRÉ-ENTRADA DE PACIENTE</Text>

        {/* DADOS PESSOAIS */}
        <Text style={styles.sectionTitle}>DADOS PESSOAIS</Text>
        
        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Nome Completo *</Text>
          {formularioPreenchidoAutomaticamente && (
            <View style={styles.preenchidoAutomaticamenteAlert}>
              <Text style={styles.preenchidoAutomaticamenteText}>
                ✓ Dados preenchidos automaticamente para: {pacienteSelecionado?.nomeCompleto}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  limparFormulario();
                  alert('Formulário limpo. Digite novamente para buscar outro paciente.');
                }}
                style={styles.limparButton}
              >
                <Text style={styles.limparButtonText}>Limpar</Text>
              </TouchableOpacity>
            </View>
          )}
          <AutoCompletePaciente
            value={nomeCompleto}
            onChangeText={setNomeCompleto}
            onSelectPaciente={handleSelecionarPaciente}
            placeholder="Digite o nome do paciente (busca automática)"
            inputStyle={styles.input}
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>CPF (opcional)</Text>
          <TextInput
            style={styles.input}
            value={cpf}
            onChangeText={setCpf}
            placeholder="000.000.000-00 (pode ser preenchido depois)"
            placeholderTextColor="#999"
            maxLength={14}
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Email (opcional)</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="paciente@email.com (pode ser preenchido depois)"
            placeholderTextColor="#999"
            keyboardType="email-address"
            autoCapitalize="none"
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Data de Nascimento (opcional)</Text>
          <TextInput
            style={styles.input}
            value={dataNascimento}
            onChangeText={setDataNascimento}
            placeholder="DD/MM/AAAA (pode ser preenchido depois)"
            placeholderTextColor="#999"
            maxLength={10}
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Telefone (opcional)</Text>
          <TextInput
            style={styles.input}
            value={telefone}
            onChangeText={setTelefone}
            placeholder="(00) 00000-0000 (pode ser preenchido depois)"
            placeholderTextColor="#999"
            maxLength={15}
          />
        </View>

        {/* DADOS MÉDICOS */}
        <Text style={styles.sectionTitle}>DADOS MÉDICOS</Text>

        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Peso (kg) (opcional)</Text>
          <TextInput
            style={styles.input}
            value={peso}
            onChangeText={setPeso}
            placeholder="Ex: 70 (pode ser preenchido depois)"
            placeholderTextColor="#999"
            keyboardType="numeric"
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Pressão Arterial (opcional)</Text>
          <TextInput
            style={styles.input}
            value={pressaoArterial}
            onChangeText={setPressaoArterial}
            placeholder="Ex: 120/80 (pode ser preenchido depois)"
            placeholderTextColor="#999"
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Enfermaria/Seção (opcional)</Text>
          <TextInput
            style={styles.input}
            value={enfermaria}
            onChangeText={setEnfermaria}
            placeholder="UTI, Cardiologia, etc. (pode ser definido depois)"
            placeholderTextColor="#999"
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Serviço Necessário *</Text>
          <TextInput
            style={styles.input}
            value={servicoNecessario}
            onChangeText={setServicoNecessario}
            placeholder="Consulta, Cirurgia, etc."
            placeholderTextColor="#999"
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Observações</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={observacoes}
            onChangeText={setObservacoes}
            placeholder="Observações médicas..."
            placeholderTextColor="#999"
            multiline={true}
            numberOfLines={4}
          />
        </View>

        {/* BOTÕES */}
        <View style={styles.buttonContainer}>
          <Pressable 
            style={({ pressed }) => [
              styles.button, 
              styles.cancelButton,
              pressed && styles.buttonPressed
            ]}
            onPress={() => navigateTo('Home')}
          >
            <Text style={styles.buttonText}>CANCELAR</Text>
          </Pressable>

          <Pressable 
            style={({ pressed }) => [
              styles.button, 
              styles.saveButton,
              pressed && styles.buttonPressed,
              loading && styles.buttonDisabled
            ]}
            onPress={handleSalvarPreEntrada}
            disabled={loading}
          >
            <Text style={styles.buttonText}>
              {loading ? 'SALVANDO...' : 'SALVAR'}
            </Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1A2253',
  },
  loadingText: {
    fontSize: 18,
    color: '#FFFFFF',
    textAlign: 'center',
    marginTop: 50,
  },
  formContainer: {
    padding: 20,
  },
  title: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 18,
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 30,
  },
  sectionTitle: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 14,
    color: '#FFFFFF',
    marginTop: 20,
    marginBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#FFFFFF',
    paddingBottom: 5,
  },
  inputContainer: {
    marginVertical: 10,
  },
  inputLabel: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 12,
    color: '#FFFFFF',
    marginBottom: 5,
  },
  input: {
    backgroundColor: '#FFFFFF',
    color: '#000000',
    fontSize: 16,
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderRadius: 5,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 30,
  },
  button: {
    flex: 1,
    paddingVertical: 15,
    marginHorizontal: 10,
    borderRadius: 5,
    alignItems: 'center',
  },
  saveButton: {
    backgroundColor: '#4CAF50',
  },
  cancelButton: {
    backgroundColor: '#F44336',
  },
  buttonPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.98 }],
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    fontFamily: 'KronaOne-Regular',
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  
  // Estilos para auto-preenchimento
  preenchidoAutomaticamenteAlert: {
    backgroundColor: '#E8F5E8',
    borderWidth: 1,
    borderColor: '#4CAF50',
    borderRadius: 5,
    padding: 10,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  
  preenchidoAutomaticamenteText: {
    fontSize: 12,
    color: '#2E7D32',
    fontWeight: '600',
    flex: 1,
  },
  
  limparButton: {
    backgroundColor: '#FF9800',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
    marginLeft: 10,
  },
  
  limparButtonText: {
    fontSize: 11,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
});

export default PreEntradaScreen;
