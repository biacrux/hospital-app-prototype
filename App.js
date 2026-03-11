import 'react-native-gesture-handler';
import * as React from 'react';
import { useState, useEffect, useRef } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from './firebase';

// ========== PACIENTES ==========
import LoginPaciente from './pacientes/paginas_paciente/login2';
import Inicial from './pacientes/paginas_paciente/inicial';
import Cadastro from './pacientes/paginas_paciente/cadastro';
import CentroAjuda from './pacientes/paginas_paciente/centro_ajuda';
import Conforto from './pacientes/paginas_paciente/conforto';
import Historico from './pacientes/paginas_paciente/historico';
import Informacao from './pacientes/paginas_paciente/informacao';
import Login21 from './pacientes/paginas_paciente/login2.1';
import Login22 from './pacientes/paginas_paciente/login2.2';
import Login2 from './pacientes/paginas_paciente/login2';
import Logistica from './pacientes/paginas_paciente/logistica';
import Medicacao from './pacientes/paginas_paciente/medicacao';
import MensagemDireta from './pacientes/paginas_paciente/mensagem_direta';
import Navbar2 from './pacientes/paginas_paciente/navbar2';
import NotaAlta from './pacientes/paginas_paciente/nota_alta';
import Ocorrencias from './pacientes/paginas_paciente/ocorrencias';
import OcorrenciasPage from './pacientes/paginas_paciente/ocorrenciaspage';
import Pedidos from './pacientes/paginas_paciente/pedidos';
import Perfil from './pacientes/paginas_paciente/perfil';
import Relatorios from './pacientes/paginas_paciente/relatórios';
import HistoricoClinico from './pacientes/paginas_paciente/historico_clinico';

// ========== MÉDICO ==========
import LoginMedico from './medico/paginas_medico/LoginScreen';
import WelcomeMedico from './medico/paginas_medico/WelcomeScreen';
import HomeMedico from './medico/paginas_medico/HomeScreen';
import CadastroHomeMedico from './medico/paginas_medico/CadastroHomeScreen';
import DadosHistoricoMedico from './medico/paginas_medico/DadosHistoricoScreen';
import DarAltaMedico from './medico/paginas_medico/DarAltaScreen';
import EditarPerfilMedico from './medico/paginas_medico/EditarPerfilScreen';
import GerirEntradasMedico from './medico/paginas_medico/GerirEntradasScreen';
import GerirEntradasComplexaMedico from './medico/paginas_medico/GerirEntradasComplexaScreen';
import InserirDadosHistoricoMedico from './medico/paginas_medico/InserirDadosHistoricoScreen';
import PesquisarPacienteMedico from './medico/paginas_medico/PesquisarPacienteScreen';
import RequisicoesMedico from './medico/paginas_medico/RequisicoesScreen';
import ValidarInternamentoMedico from './medico/paginas_medico/ValidarInternamentoScreen';
import VerRequisicaoMedico from './medico/paginas_medico/VerRequisicaoScreen';
import MensagensMedico from './medico/paginas_medico/MensagensMedicoScreen';
import ConversaMensagemMedico from './medico/paginas_medico/ConversaMensagemScreen';
import PreEntradaMedico from './medico/paginas_medico/PreEntradaScreen';
import PacientesInternadosMedico from './medico/paginas_medico/PacientesInternadosScreen';
import PerfilPacienteMedico from './medico/paginas_medico/PerfilPacienteScreen';
import LogoutMedico from './medico/paginas_medico/LogoutScreen';
import GerirPedidosMedico from './medico/paginas_medico/GerirPedidosScreen';
import CompletarDadosPacienteMedico from './medico/paginas_medico/CompletarDadosPacienteScreen';

// ========== ADMIN ==========
import LoginAdmin from './admin/login';
import PaginaInicialAdmin from './admin/pagina_Inicial';
import MenuInitialAdmin from './admin/Menu_initial';
import ConfigurarHospitalAdmin from './admin/configurar_Hospital';
import ConfigurarContaAdmin from './admin/ConfigurarConta_Admin';
import AdicionarEnfermaria from './admin/Adicionar_Enfermaria';
import AdicionarMedico from './admin/Adicionar_Medico';
import AdicionarPaciente from './admin/Adicionar_Paciente';
import AdicionarServico from './admin/Adicionar_Servico';
import GerirCamas from './admin/Gerir_Camas';
import GerirEnfermaria from './admin/Gerir_Enfermaria';
import GerirHospital from './admin/Gerir_Hospital';
import GerirMedicos from './admin/Gerir_Medicos';
import GerirPacientes from './admin/Gerir_Pacientes';
import GerirServico from './admin/Gerir_Serviço';
import HistoricoPacienteAdmin from './admin/Historico_paciente';
import RemoverCamas from './admin/Remover_Camas';
import RemoverEnfermarias from './admin/Remover_Enfermarias';
import RemoverMedicos from './admin/Remover_Medicos';
import RemoverPacientes from './admin/Remover_Pacientes';
import RemoverServicos from './admin/Remover_Servicos';
import GerirAdministradores from './admin/GerirAdministradores';
import GerirSecoes from './admin/GerirSecoes';
import GerirLeitos from './admin/GerirLeitos';
import EstatisticasHospital from './admin/EstatisticasHospital';

// ========== TELA DE SELEÇÃO DE PERFIL ==========
import PerfilSelector from './PerfilSelector';

const Stack = createNativeStackNavigator();

// Helper function to create navigation wrapper for components that use navigateTo prop
const createNavigationWrapper = (Component) => {
  return ({ navigation, route }) => {
    const navigateTo = (screenName, params) => {
      navigation.navigate(screenName, params);
    };
    return <Component navigateTo={navigateTo} navigation={navigation} route={route} />;
  };
};

export default function App() {
  const [initializing, setInitializing] = useState(true);
  const [initialRoute, setInitialRoute] = useState("PerfilSelector");
  const navigationRef = useRef(null);

  useEffect(() => {
    const subscriber = onAuthStateChanged(auth, async (user) => {
      console.log('App - Estado de autenticação mudou:', user ? `Logado (${user.uid})` : 'Deslogado');
      
      if (user) {
        try {
          console.log('Verificando tipo de usuário...');
          
          // Verificar se é médico
          const medicoDoc = await getDoc(doc(db, "medicos", user.uid));
          if (medicoDoc.exists()) {
            console.log('Usuário é médico, definindo rota inicial como Home');
            setInitialRoute('Home');
            setInitializing(false);
            return;
          }
          
          // Verificar se é paciente
          const pacienteDoc = await getDoc(doc(db, "pacientes", user.uid));
          if (pacienteDoc.exists()) {
            console.log('Usuário é paciente, definindo rota inicial como Inicial');
            setInitialRoute('Inicial');
            setInitializing(false);
            return;
          }
          
          // Verificar se é admin
          const adminDoc = await getDoc(doc(db, "administradores", user.uid));
          if (adminDoc.exists()) {
            console.log('Usuário é admin, definindo rota inicial como MenuInitialAdmin');
            setInitialRoute('MenuInitialAdmin');
            setInitializing(false);
            return;
          }
          
          console.log('Usuário autenticado mas tipo não identificado, indo para PerfilSelector');
          setInitialRoute('PerfilSelector');
          
        } catch (error) {
          console.error('Erro ao verificar tipo de usuário:', error);
          setInitialRoute('PerfilSelector');
        }
      } else {
        console.log('Nenhum usuário logado');
        
        if (initializing) {
          // Primeira inicialização
          console.log('Definindo rota inicial como PerfilSelector');
          setInitialRoute('PerfilSelector');
        } else {
          // Logout durante a sessão - navegar ativamente
          console.log('Logout detectado durante sessão - navegando para PerfilSelector');
          if (navigationRef.current) {
            navigationRef.current.reset({
              index: 0,
              routes: [{ name: 'PerfilSelector' }],
            });
          }
        }
      }
      
      setInitializing(false);
    });

    return subscriber; // Cleanup subscription on unmount
  }, []);

  if (initializing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#AFF2E0" />
        <Text style={styles.loadingText}>Carregando Sistema Hospitalar...</Text>
        <Text style={styles.loadingSubtext}>Verificando autenticação</Text>
      </View>
    );
  }

  return (
    <NavigationContainer ref={navigationRef}>
      <Stack.Navigator screenOptions={{ headerShown: false }} initialRouteName={initialRoute}>
        {/* ========== TELA DE SELEÇÃO DE PERFIL ========== */}
        <Stack.Screen name="PerfilSelector" component={PerfilSelector} />
        
        {/* ========== TELAS DE PACIENTES ========== */}
        <Stack.Screen name="LoginPaciente" component={LoginPaciente} />
        <Stack.Screen name="Login2" component={Login2} />
        <Stack.Screen name="Inicial" component={Inicial} />
        <Stack.Screen name="Cadastro" component={Cadastro} />
        <Stack.Screen name="CentroAjuda" component={CentroAjuda} />
        <Stack.Screen name="Conforto" component={Conforto} />
        <Stack.Screen name="Historico" component={Historico} />
        <Stack.Screen name="Informacao" component={Informacao} />
        <Stack.Screen name="Login21" component={Login21} />
        <Stack.Screen name="Login22" component={Login22} />
        <Stack.Screen name="Logistica" component={Logistica} />
        <Stack.Screen name="Medicacao" component={Medicacao} />
        <Stack.Screen name="MensagemDireta" component={MensagemDireta} />
        <Stack.Screen name="Navbar2" component={Navbar2} />
        <Stack.Screen name="NotaAlta" component={NotaAlta} />
        <Stack.Screen name="Ocorrencias" component={Ocorrencias} />
        <Stack.Screen name="OcorrenciasPage" component={OcorrenciasPage} />
        <Stack.Screen name="Pedidos" component={Pedidos} />
       <Stack.Screen name="Perfil" component={Perfil} />
        <Stack.Screen name="Relatorios" component={Relatorios} />
        <Stack.Screen name="HistoricoClinico" component={HistoricoClinico} />
        {/* ========== TELAS DE MÉDICO ========== */}
        <Stack.Screen name="LoginMedico" component={createNavigationWrapper(LoginMedico)} />
        <Stack.Screen name="WelcomeMedico" component={createNavigationWrapper(WelcomeMedico)} />
        <Stack.Screen name="Home" component={createNavigationWrapper(HomeMedico)} />
        <Stack.Screen name="CadastroHome" component={createNavigationWrapper(CadastroHomeMedico)} />
        <Stack.Screen name="DadosHistorico" component={createNavigationWrapper(DadosHistoricoMedico)} />
        <Stack.Screen name="DarAlta" component={createNavigationWrapper(DarAltaMedico)} />
        <Stack.Screen name="EditarPerfil" component={createNavigationWrapper(EditarPerfilMedico)} />
        <Stack.Screen name="GerirEntradas" component={createNavigationWrapper(GerirEntradasMedico)} />
        <Stack.Screen name="GerirEntradasComplexa" component={createNavigationWrapper(GerirEntradasComplexaMedico)} />
        <Stack.Screen name="InserirDadosHistorico" component={createNavigationWrapper(InserirDadosHistoricoMedico)} />
        <Stack.Screen name="PesquisarPaciente" component={createNavigationWrapper(PesquisarPacienteMedico)} />
        <Stack.Screen name="Requisicoes" component={createNavigationWrapper(RequisicoesMedico)} />
        <Stack.Screen name="ValidarInternamento" component={createNavigationWrapper(ValidarInternamentoMedico)} />
        <Stack.Screen name="VerRequisicao" component={createNavigationWrapper(VerRequisicaoMedico)} />
        <Stack.Screen name="MensagensMedico" component={createNavigationWrapper(MensagensMedico)} />
        <Stack.Screen name="ConversaMensagem" component={createNavigationWrapper(ConversaMensagemMedico)} />
        <Stack.Screen name="PreEntrada" component={createNavigationWrapper(PreEntradaMedico)} />
        <Stack.Screen name="CompletarDadosPaciente" component={createNavigationWrapper(CompletarDadosPacienteMedico)} />
        <Stack.Screen name="PacientesInternados" component={createNavigationWrapper(PacientesInternadosMedico)} />
        <Stack.Screen name="PerfilPaciente" component={createNavigationWrapper(PerfilPacienteMedico)} />
        <Stack.Screen name="LogoutMedico" component={createNavigationWrapper(LogoutMedico)} />
        <Stack.Screen name="GerirPedidos" component={createNavigationWrapper(GerirPedidosMedico)} />

        {/* ========== TELAS DE ADMIN ========== */}
        <Stack.Screen name="LoginAdmin" component={LoginAdmin} />
        <Stack.Screen name="PaginaInicialAdmin" component={PaginaInicialAdmin} />
        <Stack.Screen name="MenuInitialAdmin" component={MenuInitialAdmin} />
        <Stack.Screen name="ConfigurarHospitalAdmin" component={ConfigurarHospitalAdmin} />
        <Stack.Screen name="ConfigurarContaAdmin" component={ConfigurarContaAdmin} />
        <Stack.Screen name="AdicionarEnfermaria" component={AdicionarEnfermaria} />
        <Stack.Screen name="AdicionarMedico" component={AdicionarMedico} />
        <Stack.Screen name="AdicionarPaciente" component={AdicionarPaciente} />
        <Stack.Screen name="AdicionarServico" component={AdicionarServico} />
        <Stack.Screen name="GerirCamas" component={GerirCamas} />
        <Stack.Screen name="GerirEnfermaria" component={GerirEnfermaria} />
        <Stack.Screen name="GerirHospital" component={GerirHospital} />
        <Stack.Screen name="GerirMedicos" component={GerirMedicos} />
        <Stack.Screen name="GerirPacientes" component={GerirPacientes} />
        <Stack.Screen name="GerirServico" component={GerirServico} />
        <Stack.Screen name="HistoricoPacienteAdmin" component={HistoricoPacienteAdmin} />
        <Stack.Screen name="RemoverCamas" component={RemoverCamas} />
        <Stack.Screen name="RemoverEnfermarias" component={RemoverEnfermarias} />
        <Stack.Screen name="RemoverMedicos" component={RemoverMedicos} />
        <Stack.Screen name="RemoverPacientes" component={RemoverPacientes} />
        <Stack.Screen name="RemoverServicos" component={RemoverServicos} />
        <Stack.Screen name="GerirAdministradores" component={GerirAdministradores} />
        <Stack.Screen name="ConfigurarHospital" component={ConfigurarHospitalAdmin} />
        <Stack.Screen name="GerirSecoes" component={GerirSecoes} />
        <Stack.Screen name="GerirLeitos" component={GerirLeitos} />
        <Stack.Screen name="EstatisticasHospital" component={EstatisticasHospital} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: '#1A2253',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  loadingText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 20,
    textAlign: 'center',
  },
  loadingSubtext: {
    color: '#AFF2E0',
    fontSize: 14,
    marginTop: 10,
    textAlign: 'center',
  },
});
